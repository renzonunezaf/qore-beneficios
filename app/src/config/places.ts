/**
 * Google Places API (New): búsqueda de los locales de un restaurante.
 *
 * La app llama a Google directamente desde el navegador (no hay servidor: se publica en
 * GitHub Pages). La clave viene de la variable VITE_GOOGLE_PLACES_API_KEY (app/.env.local
 * en tu PC; secreto del repositorio al publicar) y queda visible en el sitio, por eso en
 * Google Cloud está restringida a Places API (New), a los dominios del sitio y localhost,
 * y con un tope diario de búsquedas.
 */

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
  /** Locales devueltos por búsqueda. */
  maxResultados: 5,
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
    anchoMaximo: 640,
  },
} as const;

/** Clave de Google inyectada al compilar (vacía si no se configuró). */
export const CLAVE_PLACES: string = import.meta.env.VITE_GOOGLE_PLACES_API_KEY ?? '';
