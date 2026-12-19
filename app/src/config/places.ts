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

/**
 * Coordenadas de cada local (para ordenar por cercanía): se piden a Place Details solo con el
 * campo `location` (SKU Essentials) usando los place_id guardados. Google permite guardar
 * latitud/longitud hasta 30 días: se guardan en el navegador con ese vencimiento.
 */
export const COORDENADAS_LOCALES = {
  url: 'https://places.googleapis.com/v1/places/',
  campos: 'location',
  /** Consultas simultáneas a Google. */
  concurrencia: 8,
  diasCache: 30,
  claveAlmacenamiento: 'qore.v1.coordenadas',
} as const;

/**
 * Distancia y tiempo en ruta (Routes API, Compute Route Matrix) desde la ubicación del usuario
 * a los locales más cercanos en línea recta. En auto y sin tráfico en vivo (SKU Essentials).
 * En Google Cloud hay un tope diario de elementos (ComputeRouteMatrix per-element per day).
 */
export const RUTAS = {
  url: 'https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix',
  campos: 'originIndex,destinationIndex,distanceMeters,duration,condition',
  /** Hasta esta distancia en línea recta se calcula la ruta a pie; más allá, en auto. */
  metrosAPie: 2_000,
  /** Locales (los más cercanos en línea recta) a los que se calcula la ruta. */
  maxDestinos: 25,
} as const;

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

interface Rectangulo {
  low: { latitude: number; longitude: number };
  high: { latitude: number; longitude: number };
}

/**
 * Mapeo de locales (src/dev/mapearLugares.ts): una búsqueda por restaurante y ciudad,
 * restringida al área de esa ciudad, pidiendo solo lo necesario para reconocer el local.
 */
export const MAPEO_LUGARES = {
  /** Ciudad de los locales investigados (sedes con dirección). */
  ciudadLocales: 'Lima',
  /**
   * Área de búsqueda de cada ciudad (sur-oeste → nor-este), con sus balnearios cercanos.
   * Una ciudad del catálogo sin área aquí no se mapea (el informe la lista).
   */
  ciudades: {
    Lima: { low: { latitude: -12.55, longitude: -77.2 }, high: { latitude: -11.7, longitude: -76.7 } },
    Arequipa: { low: { latitude: -16.55, longitude: -71.7 }, high: { latitude: -16.3, longitude: -71.4 } },
    Cusco: { low: { latitude: -13.6, longitude: -72.05 }, high: { latitude: -13.45, longitude: -71.85 } },
    Trujillo: { low: { latitude: -8.2, longitude: -79.15 }, high: { latitude: -8.0, longitude: -78.95 } },
    Piura: { low: { latitude: -5.3, longitude: -80.75 }, high: { latitude: -5.1, longitude: -80.55 } },
    Chiclayo: { low: { latitude: -6.88, longitude: -79.95 }, high: { latitude: -6.7, longitude: -79.78 } },
  } as Readonly<Record<string, Rectangulo>>,
  /**
   * Ciudad real de restaurantes que el catálogo del BCP ubica mal (clave → ciudades).
   * Revisado a mano: su nombre y su descripción indican otra ciudad.
   */
  ciudadesCorregidas: {
    'tunupa cusco 3 al 4': ['Cusco'],
    'mumis arequipa': ['Arequipa'],
    'mares arequipa': ['Arequipa'],
  } as Readonly<Record<string, readonly string[]>>,
  /** La dirección se usa solo para decidir en el momento si el local es el correcto (no se guarda). */
  campos: ['places.id', 'places.displayName', 'places.businessStatus', 'places.formattedAddress'],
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
    'canas terraza marina chiclayo': ['Cañas Restaurante Marino'],
    'jose antonio': ['Restaurante José Antonio'],
    'udon asian food': ['UDON'],
    'el tambo restaurante by hotel melia': ['Meliá Lima'],
    focaccia: ['Focaccia San Isidro'],
    'alma by casa andina': ['Casa Andina Premium', 'Alma Cocina Viva'],
  } as Readonly<Record<string, readonly string[]>>,
  /**
   * Reglas revisadas a mano para nombres que se confunden con otros negocios
   * (clave del restaurante → regla). `excluir` y `requerir` son expresiones regulares sobre
   * el nombre en Google; `exacto` exige el mismo nombre (sin palabras genéricas).
   */
  // Direcciones tomadas de los locales investigados (data/enriquecido/contactos.json y notas).
  reglas: {
    'jose antonio': { excluir: 'hotel', aceptarDireccion: 'monteagudo 200|floresta 124' },
    kion: { aceptarDireccion: 'balboa 737|la mar 901|el polo 765' },
    panchita: { direccion: '2 de mayo 298|primavera 557' },
    nina: { direccion: 'alcanfores 1332' },
    'the market': { requerir: 'intercontinental' },
    'udon asian food': { excluir: 'yuuki', aceptarDireccion: 'javier prado este 4200' },
    'dona paulina': { direccion: 'el polo 297' },
    picnic: { direccion: 'tudela y varela 191' },
    'el tambo restaurante by hotel melia': { aceptarDireccion: 'salaverry 2599' },
    // En Santo Toribio 163 (Centro Empresarial Real) hay varios negocios: nombre y dirección.
    focaccia: { requerir: '^focaccia', direccion: 'santo toribio 163' },
    // Alma funciona dentro de los Casa Andina Premium de Arequipa, Cusco y Miraflores.
    'alma by casa andina': { requerir: 'casa andina premium (arequipa|cusco|miraflores)|alma cocina viva' },
    'tinta de mar arequipa': { direccion: 'yanahuara|chullo|santa beatriz' },
    'yaku wasi restaurante cusco': { requerir: 'wasi' },
    'canas terraza marina chiclayo': { requerir: 'canas' },
  } as Readonly<Record<string, ReglaNombre>>,
} as const;

/** Clave de Google inyectada al compilar (vacía si no se configuró). */
export const CLAVE_PLACES: string = import.meta.env.VITE_GOOGLE_PLACES_API_KEY ?? '';
