/**
 * Coordenadas de los locales mapeados (place_id → lat/lng) para ordenar por cercanía.
 *
 * Vienen de public/coordenadas.json, que genera scripts/coordenadas.mjs al publicar. Google
 * permite guardar lat/lng como máximo 30 días: pasado ese plazo no se usan.
 */
import { COORDENADAS_LOCALES as C } from '@/config/places';
import type { Coordenadas } from '@/types/lugares';

export type MapaCoordenadas = Record<string, Coordenadas>;

interface Guardado {
  /** Momento en que se pidieron (ms). */
  t: number;
  puntos: Record<string, [number, number]>;
}

const DIA_MS = 86_400_000;

/** Lee el archivo de coordenadas si aún no venció. */
export function leerGuardadas(texto: string | null, ahora: number, dias: number = C.diasCache): MapaCoordenadas {
  if (!texto) return {};
  try {
    const g = JSON.parse(texto) as Guardado;
    if (typeof g?.t !== 'number' || ahora - g.t > dias * DIA_MS || typeof g.puntos !== 'object' || !g.puntos) return {};
    const salida: MapaCoordenadas = {};
    for (const [id, p] of Object.entries(g.puntos)) {
      if (Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])) salida[id] = { lat: p[0], lng: p[1] };
    }
    return salida;
  } catch {
    return {};
  }
}
