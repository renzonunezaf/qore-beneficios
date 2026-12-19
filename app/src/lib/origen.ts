/**
 * Punto de partida guardado para "Más cercano": GPS o un punto elegido en el mapa.
 * Funciones puras (el almacenamiento lo maneja el hook).
 */
import { UBICACION } from '@/config/ubicacion';
import type { Coordenadas } from '@/types/lugares';

export type Origen = { modo: 'gps' } | { modo: 'manual'; coordenadas: Coordenadas };

const L = UBICACION.limites;

/** ¿El punto está dentro del área aceptada? */
export const dentroDeZona = (c: Coordenadas): boolean =>
  Number.isFinite(c.lat) && Number.isFinite(c.lng) && c.lat >= L.sur && c.lat <= L.norte && c.lng >= L.oeste && c.lng <= L.este;

/** Lee el origen guardado; lo que no tenga la forma esperada vuelve a GPS. */
export function leerOrigen(texto: string | null): Origen {
  if (!texto) return { modo: 'gps' };
  try {
    const o = JSON.parse(texto) as { modo?: unknown; lat?: unknown; lng?: unknown };
    if (o?.modo === 'manual' && typeof o.lat === 'number' && typeof o.lng === 'number') {
      const coordenadas = { lat: o.lat, lng: o.lng };
      if (dentroDeZona(coordenadas)) return { modo: 'manual', coordenadas };
    }
  } catch {
    // Se ignora y se usa el GPS.
  }
  return { modo: 'gps' };
}

/** Texto a guardar (con 6 decimales: unos 10 cm). */
export function serializarOrigen(o: Origen): string {
  if (o.modo === 'gps') return JSON.stringify({ modo: 'gps' });
  const r = (n: number) => Math.round(n * 1e6) / 1e6;
  return JSON.stringify({ modo: 'manual', lat: r(o.coordenadas.lat), lng: r(o.coordenadas.lng) });
}
