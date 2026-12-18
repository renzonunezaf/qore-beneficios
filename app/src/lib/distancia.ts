/**
 * Distancia en línea recta entre dos coordenadas (fórmula del haversine).
 * Es una aproximación: la distancia real por calles es mayor.
 */
import { REGION } from '@/config/app';
import type { Coordenadas } from '@/types/lugares';

const RADIO_TIERRA_M = 6_371_000;
const rad = (g: number) => (g * Math.PI) / 180;

export function distanciaMetros(a: Coordenadas, b: Coordenadas): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * RADIO_TIERRA_M * Math.asin(Math.sqrt(h));
}

const km = new Intl.NumberFormat(REGION.idioma, { maximumFractionDigits: 1 });

/** "350 m" o "2,3 km". */
export function formatearDistancia(metros: number): string {
  return metros < 1000 ? `${Math.round(metros / 10) * 10} m` : `${km.format(metros / 1000)} km`;
}
