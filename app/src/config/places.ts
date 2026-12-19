/**
 * Google Places API (New): búsqueda de los locales de un restaurante.
 *
 * La app llama a Google directamente desde el navegador (no hay servidor: se publica en
 * GitHub Pages). La clave viene de la variable VITE_GOOGLE_PLACES_API_KEY (app/.env.local
 * en tu PC; secreto del repositorio al publicar) y queda visible en el sitio, por eso en
 * Google Cloud está restringida a Places API (New), a los dominios del sitio y localhost,
 * y con un tope diario de búsquedas.
 */

import type { ReglaNombre } from '@/lib/mapeoLugares';

export const PLACES = {
  url: 'https://places.googleapis.com/v1/places:searchText',
  /**
   * Campos pedidos a Google. Cada campo influye en el costo (SKU) de la consulta:
   * horarios, calificación, teléfono y sitio web son campos "Enterprise".
   */
  campos: [
    'places.id',
    'places.displayName',
    'places.formattedAddress',
    'places.location',
    'places.rating',
    'places.userRatingCount',
    'places.currentOpeningHours.openNow',
    'places.regularOpeningHours.weekdayDescriptions',
    'places.googleMapsUri',
    'places.websiteUri',
    'places.nationalPhoneNumber',
    'places.businessStatus',
    // Referencias a las fotos (no las imágenes): no encarece la búsqueda, que ya es Enterprise.
    'places.photos',
  ],
  idioma: 'es',
  region: 'PE',
  /** Locales devueltos por búsqueda (si el restaurante tiene más locales mapeados, se piden todos). */
  maxResultados: 5,
  /** Máximo que acepta Google por búsqueda. */
  maxResultadosPosibles: 20,
  /** Radio (metros) para priorizar locales cercanos cuando el usuario comparte su ubicación. */
  radioCercania: 20_000,
  /** Largo máximo del texto de búsqueda. */
  largoConsulta: 120,
  /** Tiempo máximo de espera a Google, en milisegundos. */
  tiempoEspera: 8_000,
  /**
   * Fotos de cada local: se cargan solo al tocar "Ver fotos". Cada foto mostrada es una
   * consulta paga (Place Photos); en Google Cloud hay un tope diario (GetPhotoMediaRequest).
   */
  fotos: {
    url: 'https://places.googleapis.com/v1/',
    porLocal: 3,
    /**
     * Una sola medida para la miniatura y el visor (así ampliar no es otra consulta).
     * El costo es por foto, no por tamaño: 1200 px se ve nítido a pantalla completa.
     */
    anchoMaximo: 1200,
  },
} as const;

/**
 * Mapeo de locales (src/dev/mapearLugares.ts): una búsqueda por restaurante, restringida a
 * Lima Metropolitana y Callao, pidiendo solo lo necesario para reconocer el local.
 */
export const MAPEO_LUGARES = {
  ciudad: 'Lima',
  /** Rectángulo de Lima Metropolitana y Callao (sur-oeste → nor-este). */
  rectangulo: { low: { latitude: -12.55, longitude: -77.2 }, high: { latitude: -11.7, longitude: -76.7 } },
  campos: ['places.id', 'places.displayName', 'places.businessStatus'],
  maxResultados: 20,
  /** Pausa entre búsquedas (milisegundos), para no saturar la cuota por minuto. */
  pausaMs: 250,
  /**
   * Nombres con que Google conoce a algunos restaurantes (clave del restaurante → nombres).
   * Se buscan y se aceptan además del nombre del BCP. Revisado a mano: agregar aquí los
   * casos que el informe del mapeo deja "sin locales" aunque Google sí los tenga.
   */
  alias: {
    'la bistecca pasta grill': ['La Bistecca'],
    'la73 de barranco': ['La 73'],
    'la picada ceviche': ['La Picada Cebicheria'],
  } as Readonly<Record<string, readonly string[]>>,
  /**
   * Reglas revisadas a mano para nombres que se confunden con otros negocios
   * (clave del restaurante → regla). `excluir` y `requerir` son expresiones regulares sobre
   * el nombre en Google; `exacto` exige el mismo nombre (sin palabras genéricas).
   */
  reglas: {
    'jose antonio': { excluir: 'hotel' },
    kion: { excluir: 'balboa' },
    panchita: { excluir: 'caldo|anticucher|\\btia\\b' },
    nina: { exacto: true },
    'the market': { requerir: 'intercontinental' },
    'udon asian food': { excluir: 'yuuki' },
    'dona paulina': { exacto: true },
    picnic: { excluir: 'parque' },
  } as Readonly<Record<string, ReglaNombre>>,
} as const;

/** Clave de Google inyectada al compilar (vacía si no se configuró). */
export const CLAVE_PLACES: string = import.meta.env.VITE_GOOGLE_PLACES_API_KEY ?? '';
