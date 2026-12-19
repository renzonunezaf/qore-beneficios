/**
 * Enlaces externos para un beneficio: Google Maps y búsqueda de la carta.
 * Son búsquedas armadas con el nombre del comercio; no se inventa ningún dato.
 */
import { ENLACES } from '@/config/enlaces';

const consulta = (...partes: Array<string | null | undefined>) =>
  encodeURIComponent(partes.filter(Boolean).join(' '));

/** Google Maps buscando el restaurante en una ciudad. */
export const urlMaps = (comercio: string, ciudad: string | null): string =>
  ENLACES.mapsBusqueda + consulta(comercio, ciudad, ENLACES.pais);

/**
 * Google Maps buscando solo el restaurante: Maps ordena los locales según la
 * ubicación del usuario ("cerca de mí").
 */
export const urlMapsCercaDeMi = (comercio: string): string => ENLACES.mapsBusqueda + consulta(comercio);

/**
 * Ficha exacta de un local en Google Maps (por su `place_id` mapeado): dirección, horario,
 * reseñas y todas sus fotos (fachada, interior, comida).
 */
export const urlMapsLugar = (comercio: string, placeId: string): string =>
  `${ENLACES.mapsBusqueda}${encodeURIComponent(comercio)}${ENLACES.mapsLugar}${encodeURIComponent(placeId)}`;

/** Búsqueda de la carta en Google. */
export const urlCarta = (comercio: string, ciudad: string | null): string =>
  ENLACES.busquedaWeb + consulta(comercio, ciudad, ENLACES.palabrasCarta);
