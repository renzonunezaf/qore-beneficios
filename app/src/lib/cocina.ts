/**
 * Estilo de cocina de un restaurante. Prioridad:
 *   1. Corrección del usuario (navegador).
 *   2. Clasificación investigada en internet (data/enriquecido/cocinas.json).
 *   3. Sugerencia por palabras clave del nombre y la descripción.
 *
 * Las correcciones y la investigación se guardan por restaurante (nombre normalizado),
 * así valen para todos los beneficios del mismo comercio.
 */
import { ESTILOS_COCINA, type EstiloCocina } from '@/config/cocinas';
import type { Beneficio } from '@/types/beneficio';
import type { CocinaInvestigada } from '@/types/cocinas';
import { normalizar } from './texto';

/** Correcciones del usuario: clave de restaurante → ids de estilo. */
export type CorreccionesCocina = Readonly<Record<string, readonly string[]>>;

/** Estilos investigados: clave de restaurante → resultado de la investigación. */
export type Investigadas = Readonly<Record<string, CocinaInvestigada>>;

export type OrigenEstilo = 'usuario' | 'investigado' | 'sugerido';

export interface EstiloResuelto {
  ids: string[];
  origen: OrigenEstilo;
  /** Detalle de la investigación (si existe para este restaurante, aunque el usuario lo haya corregido). */
  investigacion: CocinaInvestigada | null;
}

/**
 * Clave estable de un restaurante para guardar correcciones e investigación.
 * Unifica las variantes de apóstrofo (d' / d´ / d’), que el BCP escribe de distintas formas.
 */
export const claveRestaurante = (b: Beneficio): string => normalizar(b.comercio).replace(/[´’‘`]/g, "'");

const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const VALIDOS = new Set(ESTILOS_COCINA.map((e) => e.id));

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

/** Estilo final según la prioridad usuario → investigado → sugerido. */
export function resolverEstilos(
  b: Beneficio,
  correcciones: CorreccionesCocina,
  investigadas: Investigadas = {},
): EstiloResuelto {
  const clave = claveRestaurante(b);
  const investigacion = investigadas[clave] ?? null;
  const propia = correcciones[clave];
  if (propia) return { ids: [...propia], origen: 'usuario', investigacion };
  // No es un restaurante: no se le asigna estilo (ni siquiera por palabras clave).
  if (investigacion?.esRestaurante === false) return { ids: [], origen: 'investigado', investigacion };
  const validos = investigacion?.estilos.filter((id) => VALIDOS.has(id)) ?? [];
  if (validos.length) return { ids: validos, origen: 'investigado', investigacion };
  return { ids: sugerirEstilos(b), origen: 'sugerido', investigacion };
}
