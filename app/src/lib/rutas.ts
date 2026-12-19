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

/** Tiempo con y sin tráfico de una muestra. */
export interface MuestraTrafico {
  segundos: number;
  segundosSinTrafico: number;
}

/**
 * Muestras con tráfico en vivo (en auto, tarifa Pro): Google devuelve el tiempo con tráfico
 * (`duration`) y sin tráfico (`staticDuration`). Ver lib/trafico.ts.
 */
export async function pedirMuestrasTrafico(
  origen: Coordenadas,
  destinos: ReadonlyArray<{ id: string; coordenadas: Coordenadas }>,
  clave: string,
  hacerFetch: typeof fetch = fetch,
): Promise<Record<string, MuestraTrafico>> {
  if (!destinos.length) return {};
  // Freno por navegador propio: las muestras usan la tarifa Pro.
  if (!reservarConsumo('trafico', destinos.length)) throw new Error('Tope de tráfico de este navegador');
  const r = await hacerFetch(RUTAS.url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': clave, 'X-Goog-FieldMask': RUTAS.camposTrafico },
    body: JSON.stringify({
      origins: [punto(origen)],
      destinations: destinos.map((d) => punto(d.coordenadas)),
      travelMode: 'DRIVE',
      routingPreference: 'TRAFFIC_AWARE',
    }),
  });
  if (!r.ok) throw new Error(`Routes ${r.status}`);
  const elementos = (await r.json()) as Array<{ destinationIndex?: number; duration?: string; staticDuration?: string; condition?: string }>;
  const salida: Record<string, MuestraTrafico> = {};
  for (const e of Array.isArray(elementos) ? elementos : []) {
    const d = e.destinationIndex !== undefined ? destinos[e.destinationIndex] : undefined;
    const segundos = Number.parseInt(e.duration ?? '', 10);
    const segundosSinTrafico = Number.parseInt(e.staticDuration ?? '', 10);
    if (!d || e.condition !== 'ROUTE_EXISTS' || !Number.isFinite(segundos) || !Number.isFinite(segundosSinTrafico)) continue;
    salida[d.id] = { segundos, segundosSinTrafico };
  }
  return salida;
}

/** Distancia y tiempo hasta una dirección (null si Google no encontró ruta). */
export interface TiempoDireccion {
  metros: number;
  segundos: number;
}

/**
 * Distancia y tiempo desde `origen` hasta direcciones escritas (Google las ubica). En auto se
 * pide con tráfico en vivo (tarifa Pro, freno `trafico`); a pie, sin tráfico (freno `rutas`).
 * Sirve para locales investigados aunque no estén mapeados en Google.
 */
export async function pedirTiemposADirecciones(
  origen: Coordenadas,
  direcciones: readonly string[],
  clave: string,
  modo: ModoRuta,
  hacerFetch: typeof fetch = fetch,
): Promise<Array<TiempoDireccion | null>> {
  const salida: Array<TiempoDireccion | null> = direcciones.map(() => null);
  if (!direcciones.length) return salida;
  const enAuto = modo === 'DRIVE';
  if (!reservarConsumo(enAuto ? 'trafico' : 'rutas', direcciones.length)) throw new Error('Tope de este navegador');
  const r = await hacerFetch(RUTAS.url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': clave,
      'X-Goog-FieldMask': 'originIndex,destinationIndex,distanceMeters,duration,condition',
    },
    body: JSON.stringify({
      origins: [punto(origen)],
      destinations: direcciones.map((d) => ({ waypoint: { address: d } })),
      travelMode: modo,
      ...(enAuto ? { routingPreference: 'TRAFFIC_AWARE' } : {}),
      languageCode: 'es',
      regionCode: 'PE',
    }),
  });
  if (!r.ok) throw new Error(`Routes ${r.status}`);
  const elementos = (await r.json()) as Array<{ destinationIndex?: number; distanceMeters?: number; duration?: string; condition?: string }>;
  for (const e of Array.isArray(elementos) ? elementos : []) {
    const segundos = Number.parseInt(e.duration ?? '', 10);
    if (e.destinationIndex === undefined || e.condition !== 'ROUTE_EXISTS' || typeof e.distanceMeters !== 'number' || !Number.isFinite(segundos)) continue;
    salida[e.destinationIndex] = { metros: e.distanceMeters, segundos };
  }
  return salida;
}
