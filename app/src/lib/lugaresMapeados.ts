/**
 * Locales mapeados en Google (data/enriquecido/lugares.json): solo los `place_id` de cada
 * restaurante, que Google permite guardar. Lo que no tenga la forma esperada se descarta.
 */
import crudo from '@datos-lugares';
import { claveRestaurante } from '@/lib/cocina';
import { esPlaceId } from '@/lib/mapeoLugares';
import type { Beneficio } from '@/types/beneficio';

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export function validarLugares(v: unknown): Record<string, string[]> {
  if (!esObjeto(v) || !esObjeto(v.restaurantes)) return {};
  const salida: Record<string, string[]> = {};
  for (const [clave, r] of Object.entries(v.restaurantes)) {
    if (!esObjeto(r) || !Array.isArray(r.placeIds)) continue;
    const ids = [...new Set(r.placeIds.filter(esPlaceId))];
    if (ids.length) salida[clave] = ids;
  }
  return salida;
}

const LUGARES = validarLugares(crudo);

/** `place_id` de los locales de un beneficio (vacío si no está mapeado). */
export const placeIdsDe = (b: Beneficio, lugares = LUGARES): string[] => lugares[claveRestaurante(b)] ?? [];
