/**
 * Configuración del Worker: endpoint de Google Places (API "New") y límites.
 */

export const PLACES = {
  url: 'https://places.googleapis.com/v1/places:searchText',
  /**
   * Campos pedidos a Google. Cada campo influye en el costo (SKU) de la consulta:
   * horarios y calificación son campos "Enterprise".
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
  ],
  idioma: 'es',
  region: 'PE',
  /** Locales devueltos por búsqueda. */
  maxResultados: 5,
  /** Radio (metros) para priorizar locales cercanos cuando el usuario comparte su ubicación. */
  radioCercania: 20_000,
} as const;

export const LIMITES = {
  /** Largo máximo del texto de búsqueda (evita usar el Worker como proxy genérico). */
  largoConsulta: 120,
  /** Tiempo máximo de espera a Google, en milisegundos. */
  tiempoEspera: 8_000,
} as const;
