/**
 * Estilo de cocina: sugerencia automática por palabras clave + correcciones del usuario.
 *
 * Las correcciones se guardan por restaurante (nombre normalizado), así una corrección
 * vale para todos los beneficios del mismo comercio.
 */
import { ESTILOS_COCINA, type EstiloCocina } from '@/config/cocinas';
import type { Beneficio } from '@/types/beneficio';
import { normalizar } from './texto';

/** Correcciones del usuario: clave de restaurante → ids de estilo. */
export type CorreccionesCocina = Readonly<Record<string, readonly string[]>>;

export interface EstiloResuelto {
  ids: string[];
  /** `true` si viene de la sugerencia automática; `false` si lo asignó el usuario. */
  sugerido: boolean;
}

/** Clave estable de un restaurante para guardar correcciones. */
export const claveRestaurante = (b: Beneficio): string => normalizar(b.comercio);

const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Expresión por estilo: alguna de sus palabras como palabra completa (admite plural simple). */
const PATRONES: ReadonlyArray<[EstiloCocina, RegExp]> = ESTILOS_COCINA.map((e) => [
  e,
  new RegExp(`(?:^|[^a-z0-9])(?:${e.palabras.map((p) => escapar(normalizar(p))).join('|')})s?(?=$|[^a-z0-9])`),
]);

const cacheSugerencias = new WeakMap<Beneficio, string[]>();

/** Estilos sugeridos según el nombre y la descripción (no usa las condiciones). */
export function sugerirEstilos(b: Beneficio): string[] {
  const enCache = cacheSugerencias.get(b);
  if (enCache) return enCache;
  const texto = normalizar(`${b.comercio} ${b.descripcion ?? ''}`).replace(/[’'`]/g, '');
  const ids = PATRONES.filter(([, re]) => re.test(texto)).map(([e]) => e.id);
  cacheSugerencias.set(b, ids);
  return ids;
}

/** Estilo final: la corrección del usuario si existe; si no, la sugerencia. */
export function resolverEstilos(b: Beneficio, correcciones: CorreccionesCocina): EstiloResuelto {
  const propia = correcciones[claveRestaurante(b)];
  return propia ? { ids: [...propia], sugerido: false } : { ids: sugerirEstilos(b), sugerido: true };
}
