/**
 * Marcas personales (funciones puras): favoritos y beneficios ya usados.
 *
 * - Favoritos: lista de ids.
 * - Usados: id → fecha de uso (aaaa-mm-dd). Guardar la fecha permite mostrar "Usado el …".
 */
import type { Beneficio, FechaISO } from '@/types/beneficio';

export type Favoritos = readonly string[];
export type Usados = Readonly<Record<string, FechaISO>>;

const RE_FECHA = /^\d{4}-\d{2}-\d{2}$/;

export const esFavoritos = (v: unknown): v is Favoritos => Array.isArray(v) && v.every((x) => typeof x === 'string');

export const esUsados = (v: unknown): v is Usados =>
  typeof v === 'object' &&
  v !== null &&
  !Array.isArray(v) &&
  Object.values(v).every((f) => typeof f === 'string' && RE_FECHA.test(f));

/** Agrega o quita un id de favoritos (sin duplicar). */
export function alternarFavorito(favoritos: Favoritos, id: string): string[] {
  return favoritos.includes(id) ? favoritos.filter((x) => x !== id) : [...favoritos, id];
}

/** Marca como usado en `fecha`, o desmarca si `fecha` es `null`. */
export function marcarUsado(usados: Usados, id: string, fecha: FechaISO | null): Record<string, FechaISO> {
  const siguiente = { ...usados };
  if (fecha === null) delete siguiente[id];
  else siguiente[id] = fecha;
  return siguiente;
}

/**
 * Estado de uso de un beneficio para el usuario:
 * - `disponible`: no lo marcó como usado.
 * - `agotado`: lo usó y es de uso único (ya no lo puede volver a usar).
 * - `reutilizable`: lo usó y es de uso ilimitado.
 * - `incierto`: lo usó y la ficha no indica si el uso es único o ilimitado.
 */
export type EstadoUso = 'disponible' | 'agotado' | 'reutilizable' | 'incierto';

export function estadoUso(b: Beneficio, usados: Usados): EstadoUso {
  if (!usados[b.id]) return 'disponible';
  if (b.vigencia.uso === 'unico') return 'agotado';
  if (b.vigencia.uso === 'ilimitado') return 'reutilizable';
  return 'incierto';
}
