/**
 * Distancia y tiempo en ruta (a pie o en auto) desde el usuario hasta varios locales, con Google Routes
 * (Compute Route Matrix). No se guarda: depende de dónde está el usuario en ese momento.
 */
import { RUTAS } from '@/config/places';
import { reservarConsumo } from '@/lib/presupuestoGoogle';
import type { Coordenadas } from '@/types/lugares';

export type ModoRuta = 'WALK' | 'DRIVE';

export interface Ruta {
  metros: number;
  segundos: number;
  modo: ModoRuta;
}

const punto = (c: Coordenadas) => ({ waypoint: { location: { latLng: { latitude: c.lat, longitude: c.lng } } } });

/** Rutas desde `origen` a cada destino (por id). Los que no tienen ruta quedan fuera. */
export async function pedirRutas(
  origen: Coordenadas,
  destinos: ReadonlyArray<{ id: string; coordenadas: Coordenadas }>,
  clave: string,
  modo: ModoRuta,
  hacerFetch: typeof fetch = fetch,
): Promise<Record<string, Ruta>> {
  if (!destinos.length) return {};
  // Freno por navegador: cada local cuenta como un elemento de Routes.
  if (!reservarConsumo('rutas', destinos.length)) throw new Error('Tope de rutas de este navegador');
  const r = await hacerFetch(RUTAS.url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': clave, 'X-Goog-FieldMask': RUTAS.campos },
    body: JSON.stringify({
      origins: [punto(origen)],
      destinations: destinos.map((d) => punto(d.coordenadas)),
      travelMode: modo,
    }),
  });
  if (!r.ok) throw new Error(`Routes ${r.status}`);
  const elementos = (await r.json()) as Array<{
    destinationIndex?: number;
    distanceMeters?: number;
    duration?: string;
    condition?: string;
  }>;
  const salida: Record<string, Ruta> = {};
  for (const e of Array.isArray(elementos) ? elementos : []) {
    const d = e.destinationIndex !== undefined ? destinos[e.destinationIndex] : undefined;
    const segundos = Number.parseInt(e.duration ?? '', 10);
    if (!d || e.condition !== 'ROUTE_EXISTS' || typeof e.distanceMeters !== 'number' || !Number.isFinite(segundos)) continue;
    salida[d.id] = { metros: e.distanceMeters, segundos, modo };
  }
  return salida;
}
