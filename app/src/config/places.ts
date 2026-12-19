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
import MAPEO_REVISADO from './mapeo-lugares.json';

/**
 * Coordenadas de cada local (para ordenar por cercanía). Las genera scripts/coordenadas.mjs
 * una sola vez al publicar (public/coordenadas.json) en lugar de pedirlas desde cada
 * navegador. Google permite guardar latitud/longitud hasta 30 días: pasado ese plazo la app
 * no las usa.
 */
export const COORDENADAS_LOCALES = {
  archivo: 'coordenadas.json',
  diasCache: 30,
} as const;

export type TipoConsumo = 'busqueda' | 'rutas' | 'trafico';

/**
 * Freno por navegador (lib/presupuestoGoogle.ts), además de los topes del proyecto en Google
 * Cloud: corta un bucle de llamadas en un navegador antes de que agote la cuota de todos.
 * `busqueda` cuenta búsquedas de Places; `rutas`, elementos de Routes (un local = uno);
 * `trafico`, elementos de Routes con tráfico (las muestras, tarifa Pro).
 */
export const PRESUPUESTO_GOOGLE = {
  clave: 'qore.v1.presupuestoGoogle',
  topes: {
    busqueda: { porDia: 25, porMinuto: 6 },
    rutas: { porDia: 150, porMinuto: 4 },
    trafico: { porDia: 100, porMinuto: 6 },
  },
  mensaje: 'Este navegador llegó a su tope de consultas a Google por hoy. Mañana vuelve a funcionar.',
} as const satisfies { clave: string; topes: Record<TipoConsumo, { porDia: number; porMinuto: number }>; mensaje: string };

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
  /**
   * Tráfico aproximado: en vez de pedir las 25 rutas con tráfico (tarifa Pro, el doble), se
   * piden unas pocas de muestra, una por dirección desde el punto de partida. Google devuelve
   * en cada una el tiempo con tráfico y sin tráfico; su cociente (factor) se aplica a las
   * demás rutas en auto que van en la misma dirección.
   */
  trafico: {
    /** Muestras por consulta, cada una en un sector de 360/muestras grados. */
    muestras: 3,
    /** Se reutilizan los factores desde el mismo punto durante este tiempo. */
    vigenciaMs: 15 * 60_000,
    /** Límites del factor (protege de respuestas raras). */
    factorMinimo: 1,
    factorMaximo: 3,
  },
  camposTrafico: 'originIndex,destinationIndex,duration,staticDuration,condition',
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
   * Nombres con que Google conoce a algunos restaurantes y reglas para nombres que se
   * confunden con otros negocios (revisados a mano, en config/mapeo-lugares.json: también los
   * usa la verificación al publicar).
   */
  alias: MAPEO_REVISADO.alias as Readonly<Record<string, readonly string[]>>,
  reglas: MAPEO_REVISADO.reglas as Readonly<Record<string, ReglaNombre>>,
} as const;

/** Clave de Google inyectada al compilar (vacía si no se configuró). */
export const CLAVE_PLACES: string = import.meta.env.VITE_GOOGLE_PLACES_API_KEY ?? '';
