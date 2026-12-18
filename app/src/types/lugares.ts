/**
 * Locales de Google Places en el formato de la app (ver lib/places.ts).
 */

export interface Coordenadas {
  lat: number;
  lng: number;
}

/** Foto de un local en Google Maps (referencia; la imagen se pide aparte). */
export interface FotoLugar {
  /** Nombre del recurso en Places ("places/…/photos/…"). */
  recurso: string;
  ancho: number | null;
  alto: number | null;
  /** Autores que Google exige mostrar junto a la foto. */
  autores: Array<{ nombre: string; url: string | null }>;
}

/** Un local encontrado en Google Maps. Los campos que Google no trae quedan en `null`. */
export interface Lugar {
  id: string;
  nombre: string;
  direccion: string | null;
  ubicacion: Coordenadas | null;
  /** Calificación de 1 a 5. */
  calificacion: number | null;
  totalCalificaciones: number | null;
  /** Si está abierto en este momento según Google. */
  abiertoAhora: boolean | null;
  /** Horario semanal tal como lo redacta Google ("lunes: 12:00–22:00"). */
  horarios: string[];
  urlMaps: string | null;
  sitioWeb: string | null;
  telefono: string | null;
  /** "OPERATIONAL", "CLOSED_TEMPORARILY", "CLOSED_PERMANENTLY". */
  estadoNegocio: string | null;
  /** Fotos disponibles (vacío si no hay). */
  fotos: FotoLugar[];
}

export type RespuestaLugares =
  | { estado: 'ok'; lugares: Lugar[] }
  /** La app se compiló sin clave de Google (VITE_GOOGLE_PLACES_API_KEY). */
  | { estado: 'sin-clave' }
  | { estado: 'error'; mensaje: string };
