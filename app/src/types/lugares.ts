/**
 * Contrato del endpoint `/api/lugares` (Worker de Cloudflare → Google Places).
 * Lo usan tanto el Worker como la app.
 */

export interface Coordenadas {
  lat: number;
  lng: number;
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
}

export type RespuestaLugares =
  | { estado: 'ok'; lugares: Lugar[] }
  /** El Worker no tiene configurada la clave de Google. */
  | { estado: 'sin-clave' }
  | { estado: 'error'; mensaje: string };
