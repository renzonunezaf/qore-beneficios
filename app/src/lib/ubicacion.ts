/**
 * Ubicación de un beneficio para el listado: los distritos donde quedan sus locales de Lima
 * (según los locales investigados) y las demás ciudades del catálogo.
 *
 * El distrito se busca en la dirección de cada local, empezando por el final ("Av. X 123,
 * San Isidro") porque ahí suele ir el distrito; si la dirección no lo trae, en el nombre de la
 * sede ("San Isidro - Conquistadores"). Si no se reconoce, ese local no aporta distrito: no
 * se adivina.
 */
import { REGION } from '@/config/app';
import { DISTRITOS } from '@/config/distritos';
import { investigadoDe } from '@/lib/contactoInvestigado';
import type { Beneficio } from '@/types/beneficio';
import type { ContactoInvestigado, SedeInvestigada } from '@/types/contactos';

const normalizar = (t: string) =>
  t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

const escapar = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Patrones de búsqueda, del más largo al más corto ("san juan de miraflores" antes que "miraflores"). */
const PATRONES = DISTRITOS.flatMap((d) => d.buscar.map((b) => ({ nombre: d.nombre, b })))
  .sort((a, z) => z.b.length - a.b.length)
  .map(({ nombre, b }) => ({ nombre, re: new RegExp(`(^|[^a-z0-9])${escapar(b)}([^a-z0-9]|$)`) }));

/** Distrito mencionado en un texto (el primero que coincide, del patrón más largo al más corto). */
export function distritoEnTexto(texto: string): string | null {
  const t = normalizar(texto);
  return PATRONES.find((p) => p.re.test(t))?.nombre ?? null;
}

/** Distrito de una sede: dirección (del último tramo al primero) y luego nombre de la sede. */
export function distritoDeSede(sede: SedeInvestigada): string | null {
  const tramos = (sede.direccion ?? '').split(',').reverse();
  for (const tramo of tramos) {
    const d = distritoEnTexto(tramo);
    if (d) return d;
  }
  return sede.nombre ? distritoEnTexto(sede.nombre) : null;
}

/** Distritos únicos de los locales, en el orden en que aparecen. */
export function distritosDe(contacto: ContactoInvestigado | null): string[] {
  const vistos = new Set<string>();
  for (const s of contacto?.sedesLima ?? []) {
    const d = distritoDeSede(s);
    if (d) vistos.add(d);
  }
  return [...vistos];
}

/**
 * Calle o lugar de una sede, sin el número: "Av. Conquistadores 299, San Isidro" →
 * "Av. Conquistadores". Si no hay dirección, el nombre de la sede sin el distrito
 * ("San Isidro - Conquistadores" → "Conquistadores").
 */
export function viaDeSede(sede: SedeInvestigada, distrito: string | null): string | null {
  const primerTramo = sede.direccion?.split(',')[0]?.trim();
  if (primerTramo) {
    const sinNumero = primerTramo.replace(/\s+(n[°º.]?|nro\.?|#)?\s*\d[\d\s\-–/]*[a-z]?$/i, '').trim();
    if (sinNumero && (!distrito || normalizar(sinNumero) !== normalizar(distrito))) return sinNumero;
  }
  if (sede.nombre) {
    const sinDistrito = distrito
      ? sede.nombre.replace(new RegExp(escapar(distrito), 'i'), '').replace(/^[\s\-–·|,]+|[\s\-–·|,]+$/g, '')
      : sede.nombre;
    if (sinDistrito.trim()) return sinDistrito.trim();
  }
  return null;
}

export interface LocalUbicado {
  /** "Miraflores", o "Miraflores (Av. Larco)" si hay más de un local en el distrito. */
  etiqueta: string;
  distrito: string | null;
  sede: SedeInvestigada;
}

/**
 * Locales de Lima con una etiqueta corta para elegir: el distrito; si un distrito tiene varios
 * locales, se agrega la calle. Sin distrito reconocido, el nombre o la calle de la sede.
 * Ordenados por distrito, como se leen en un mapa mental de Lima.
 */
export function localesDe(contacto: ContactoInvestigado | null): LocalUbicado[] {
  const sedes = contacto?.sedesLima ?? [];
  const conDistrito = sedes.map((sede) => ({ sede, distrito: distritoDeSede(sede) }));
  const porDistrito = new Map<string, number>();
  for (const { distrito } of conDistrito) if (distrito) porDistrito.set(distrito, (porDistrito.get(distrito) ?? 0) + 1);

  const locales = conDistrito.map(({ sede, distrito }) => {
    const via = viaDeSede(sede, distrito);
    const etiqueta = distrito
      ? (porDistrito.get(distrito) ?? 0) > 1 && via
        ? `${distrito} (${via})`
        : distrito
      : (sede.nombre ?? via ?? sede.direccion ?? '');
    return { etiqueta, distrito, sede };
  });

  // Misma calle en el mismo distrito: se usa la dirección con su número ("Av. Prescott 415").
  const cuenta = new Map<string, number>();
  for (const l of locales) cuenta.set(l.etiqueta, (cuenta.get(l.etiqueta) ?? 0) + 1);
  for (const l of locales) {
    const conNumero = l.sede.direccion?.split(',')[0]?.trim();
    if ((cuenta.get(l.etiqueta) ?? 0) > 1 && l.distrito && conNumero) l.etiqueta = `${l.distrito} (${conNumero})`;
  }

  // Si aún se repiten (sin dirección), se numeran para distinguirlas.
  const vistas = new Map<string, number>();
  for (const l of locales) {
    const n = (vistas.get(l.etiqueta) ?? 0) + 1;
    vistas.set(l.etiqueta, n);
    if (n > 1) l.etiqueta = `${l.etiqueta} · ${n}`;
  }
  return locales
    .filter((l) => l.etiqueta)
    .sort((a, z) => (a.distrito ?? '\uffff').localeCompare(z.distrito ?? '\uffff', 'es') || a.etiqueta.localeCompare(z.etiqueta, 'es'));
}

export interface Ubicacion {
  /** Distritos de Lima donde hay locales (vacío si no se conocen). */
  distritos: string[];
  /** Ciudades del catálogo que no se reemplazaron por distritos. */
  ciudades: string[];
}

/**
 * Ubicación para mostrar: si hay distritos de Lima, reemplazan a "Lima"; las demás ciudades
 * se mantienen. Sin distritos conocidos, quedan las ciudades del catálogo tal cual.
 */
export function ubicacionDe(b: Beneficio, contacto = investigadoDe(b).contacto): Ubicacion {
  const ciudadLocal = REGION.ciudadPreferida;
  const distritos = b.ciudades.includes(ciudadLocal) ? distritosDe(contacto) : [];
  return {
    distritos,
    ciudades: distritos.length ? b.ciudades.filter((c) => c !== ciudadLocal) : [...b.ciudades],
  };
}

const DISTRITOS_CACHE = new WeakMap<Beneficio, string[]>();

/** Distritos de Lima de un beneficio (para filtrar); se calculan una sola vez por beneficio. */
export function distritosDeBeneficio(b: Beneficio): string[] {
  let d = DISTRITOS_CACHE.get(b);
  if (!d) {
    d = ubicacionDe(b).distritos;
    DISTRITOS_CACHE.set(b, d);
  }
  return d;
}

/** Texto corto: "San Isidro, Miraflores +3 · Cusco" y el texto completo para el título. */
export function textoUbicacion(u: Ubicacion, maxDistritos: number): { corto: string; completo: string } {
  const visibles = u.distritos.slice(0, maxDistritos);
  const resto = u.distritos.length - visibles.length;
  const distritos = visibles.length ? `${visibles.join(', ')}${resto > 0 ? ` +${resto}` : ''}` : '';
  const ciudades = u.ciudades.length ? `${u.ciudades.slice(0, 2).join(', ')}${u.ciudades.length > 2 ? ` +${u.ciudades.length - 2}` : ''}` : '';
  return {
    corto: [distritos, ciudades].filter(Boolean).join(' · '),
    completo: [u.distritos.join(', '), u.ciudades.join(', ')].filter(Boolean).join(' · '),
  };
}
