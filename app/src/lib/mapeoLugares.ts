/**
 * Mapeo de los locales de cada restaurante en Google (identificadores `place_id`).
 *
 * Los términos de Google Maps permiten guardar los `place_id` sin límite de tiempo, pero no
 * el resto del contenido (nombres, direcciones, fotos). Por eso el mapeo usa el nombre de
 * Google solo en el momento, para decidir si el resultado es el restaurante, y guarda
 * únicamente los identificadores.
 */
import { normalizar } from './texto';

/** Palabras que no identifican a un restaurante (genéricas o de ubicación). */
const GENERICAS = new Set([
  'restaurante',
  'restaurant',
  'rest',
  'the',
  'el',
  'la',
  'los',
  'las',
  'de',
  'del',
  'y',
  'and',
  'by',
  'en',
  'peru',
  'lima',
  'sac',
  'eirl',
  'srl',
  'sa',
]);

const palabras = (texto: string): string[] =>
  normalizar(texto)
    .replace(/[^a-z0-9ñ]+/g, ' ')
    .split(' ')
    .filter(Boolean);

/** Palabras que identifican el nombre (sin genéricas; si solo hay genéricas, todas). */
export function palabrasClave(texto: string): string[] {
  const todas = palabras(texto);
  const utiles = todas.filter((p) => !GENERICAS.has(p));
  return utiles.length ? utiles : todas;
}

/**
 * ¿El nombre de Google corresponde al comercio del BCP?
 * - Coinciden al menos el 60 % de las palabras clave del comercio, o
 * - el nombre de uno contiene completo al otro (sin espacios; mínimo 4 letras), p. ej.
 *   "Haus" dentro de "Salchichería Alemana Haus".
 */
export function coincideNombre(nombreGoogle: string, comercio: string, umbral = 0.6): boolean {
  const deComercio = palabrasClave(comercio);
  const deGoogle = palabrasClave(nombreGoogle);
  if (!deComercio.length || !deGoogle.length) return false;
  const juntoComercio = deComercio.join('');
  const juntoGoogle = deGoogle.join('');
  const aciertos = deComercio.filter((p) => deGoogle.includes(p) || (p.length >= 5 && juntoGoogle.includes(p))).length;
  if (aciertos / deComercio.length >= umbral) return true;
  return (juntoGoogle.length >= 4 && juntoComercio.includes(juntoGoogle)) || (juntoComercio.length >= 4 && juntoGoogle.includes(juntoComercio));
}

export interface CandidatoLugar {
  id: string;
  nombre: string;
  estado: string | null;
  /** Dirección en Google: solo para decidir en el momento (no se guarda). */
  direccion?: string | null;
}

export interface EleccionLugares {
  ids: string[];
  /** Nombres aceptados y descartados (solo para el informe en pantalla; no se guardan). */
  aceptados: string[];
  descartados: string[];
}

/** Formato de un place_id de Google. */
export const esPlaceId = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z0-9_-]{10,300}$/.test(v);

/** Regla revisada a mano para un restaurante cuyo nombre se confunde con otros negocios. */
export interface ReglaNombre {
  /** Expresión regular: si el nombre en Google coincide, se descarta. */
  excluir?: string;
  /** Expresión regular que el nombre en Google debe cumplir. */
  requerir?: string;
  /** El nombre en Google debe tener las mismas palabras clave que el comercio. */
  exacto?: boolean;
  /** Expresión regular que la dirección en Google debe cumplir (además del nombre). */
  direccion?: string;
  /**
   * Expresión regular de direcciones investigadas (calle y número): si la dirección en Google
   * coincide, el local se acepta aunque Google lo nombre distinto (p. ej. "Balboa" para Kion).
   */
  aceptarDireccion?: string;
}

const cumple = (patron: string | undefined, texto: string | null | undefined): boolean =>
  Boolean(patron && texto && new RegExp(patron, 'i').test(normalizar(texto)));

export function cumpleRegla(nombreGoogle: string, comercio: string, regla: ReglaNombre | undefined): boolean {
  if (!regla) return true;
  const n = normalizar(nombreGoogle);
  if (regla.excluir && new RegExp(regla.excluir, 'i').test(n)) return false;
  if (regla.requerir && !new RegExp(regla.requerir, 'i').test(n)) return false;
  if (regla.exacto && palabrasClave(nombreGoogle).join(' ') !== palabrasClave(comercio).join(' ')) return false;
  return true;
}

/**
 * Se quedan los resultados que son el restaurante (por su nombre o por uno de sus `alias`),
 * cumplen su regla revisada (si tiene) y no están cerrados definitivamente.
 */
export function elegirLugares(
  candidatos: readonly CandidatoLugar[],
  comercio: string,
  alias: readonly string[] = [],
  regla?: ReglaNombre,
): EleccionLugares {
  const ids: string[] = [];
  const aceptados: string[] = [];
  const descartados: string[] = [];
  const nombres = [comercio, ...alias];
  for (const c of candidatos) {
    const porDireccion = cumple(regla?.aceptarDireccion, c.direccion);
    const porNombre =
      nombres.some((n) => coincideNombre(c.nombre, n)) &&
      cumpleRegla(c.nombre, comercio, regla) &&
      (!regla?.direccion || cumple(regla.direccion, c.direccion));
    const valido = esPlaceId(c.id) && c.estado !== 'CLOSED_PERMANENTLY' && (porDireccion || porNombre);
    const etiqueta = c.direccion ? `${c.nombre} · ${c.direccion}` : c.nombre;
    if (valido && !ids.includes(c.id)) {
      ids.push(c.id);
      aceptados.push(etiqueta);
    } else if (!valido) descartados.push(etiqueta);
  }
  return { ids, aceptados, descartados };
}
