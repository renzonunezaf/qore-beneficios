/**
 * Coordenadas de los locales mapeados (place_id → lat/lng) para ordenar por cercanía.
 *
 * Se piden a Google Place Details (solo el campo `location`) y se guardan en el navegador
 * como máximo 30 días, que es lo que permiten los términos de Google para lat/lng; pasado ese
 * plazo se vuelven a pedir. Funciones puras respecto de `fetch`, la clave y el almacenamiento.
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

/** Lee las coordenadas guardadas que aún no vencieron. */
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

/** Texto a guardar (el plazo corre desde `t`: la tanda más antigua manda). */
export function serializar(puntos: MapaCoordenadas, t: number): string {
  const g: Guardado = { t, puntos: Object.fromEntries(Object.entries(puntos).map(([id, c]) => [id, [c.lat, c.lng]])) };
  return JSON.stringify(g);
}

/** Pide a Google las coordenadas de los place_id que falten (con concurrencia limitada). */
export async function pedirCoordenadas(
  ids: readonly string[],
  clave: string,
  hacerFetch: typeof fetch = fetch,
): Promise<{ puntos: MapaCoordenadas; fallidos: number }> {
  const puntos: MapaCoordenadas = {};
  let fallidos = 0;
  let siguiente = 0;
  const trabajador = async () => {
    while (siguiente < ids.length) {
      const id = ids[siguiente++]!;
      try {
        const r = await hacerFetch(`${C.url}${encodeURIComponent(id)}`, {
          headers: { 'X-Goog-Api-Key': clave, 'X-Goog-FieldMask': C.campos },
        });
        if (!r.ok) {
          fallidos++;
          continue;
        }
        const j = (await r.json()) as { location?: { latitude?: number; longitude?: number } };
        const lat = j.location?.latitude;
        const lng = j.location?.longitude;
        if (typeof lat === 'number' && typeof lng === 'number') puntos[id] = { lat, lng };
        else fallidos++;
      } catch {
        fallidos++;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(C.concurrencia, ids.length) }, trabajador));
  return { puntos, fallidos };
}
