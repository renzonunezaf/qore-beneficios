/**
 * Último punto de partida conocido (el del orden "Más cercano": GPS o el elegido en el mapa).
 * Lo usan otras partes de la app (p. ej. la ventana de locales) para mostrar distancia y
 * tiempo sin volver a pedir la ubicación. Si aún no se conoce, usa el punto elegido en el
 * mapa (guardado en el navegador); con GPS, recién después de ordenar por cercanía.
 */
import { UBICACION } from '@/config/ubicacion';
import { leerOrigen } from '@/lib/origen';
import type { Coordenadas } from '@/types/lugares';

let ultimo: Coordenadas | null = null;

export function recordarPuntoDePartida(c: Coordenadas | null): void {
  if (c) ultimo = c;
}

export function puntoDePartida(): Coordenadas | null {
  if (ultimo) return ultimo;
  try {
    const o = leerOrigen(localStorage.getItem(UBICACION.claveAlmacenamiento));
    return o.modo === 'manual' ? o.coordenadas : null;
  } catch {
    return null;
  }
}
