/**
 * Ajustes generales de la app: región, umbrales y claves de almacenamiento.
 * Cambiar aquí cualquier valor no requiere tocar la lógica.
 */

export const APP = {
  nombre: 'Beneficios Qore',
  subtitulo: 'Restaurantes · BCP',
} as const;

/** Formato regional para fechas y montos. */
export const REGION = {
  idioma: 'es-PE',
  moneda: 'PEN',
  /** Zona horaria con la que se calcula "hoy" para la vigencia. */
  zonaHoraria: 'America/Lima',
  /** Ciudad que se usa por defecto para buscar locales en Google Maps (si el beneficio aplica en ella). */
  ciudadPreferida: 'Lima',
} as const;

/** Niveles Qore que el usuario puede elegir en el selector. */
export const NIVELES_QORE = [1, 2, 3, 4, 5] as const;
export type NivelQore = (typeof NIVELES_QORE)[number];

/** Umbrales de negocio usados en filtros y resumen. */
export const UMBRALES = {
  /** Días antes del vencimiento a partir de los cuales un beneficio se considera "próximo a vencer". */
  diasProximoAVencer: 14,
  /** Rango posible del filtro de porcentaje. */
  porcentajeMinimo: 0,
  porcentajeMaximo: 100,
  porcentajePaso: 5,
  /** Cantidad máxima de beneficios a comparar lado a lado. */
  maxComparar: 3,
  minComparar: 2,
} as const;

/**
 * Renovación de beneficios: el BCP los renueva cada trimestre.
 *
 * El fin del periodo actual NO se configura: se calcula desde los datos (la fecha de fin
 * más frecuente del catálogo). El sitio público no publica la fecha de la renovación;
 * `inicioSiguienteEstimado` es un dato aportado por el usuario y debe revisarse cada trimestre.
 */
export const RENOVACION = {
  inicioSiguienteEstimado: '2027-01-03',
  /** Días antes del fin del periodo a partir de los cuales se muestra el aviso. */
  diasAviso: 21,
  urlFuente: 'https://www.viabcp.com/qore/beneficios',
} as const;

/** Claves de localStorage (con prefijo y versión para poder migrar en el futuro). */
export const ALMACENAMIENTO = {
  tema: 'qore.v1.tema',
  nivel: 'qore.v1.nivel',
  favoritos: 'qore.v1.favoritos',
  usados: 'qore.v1.usados',
  vista: 'qore.v1.vista',
  calculadora: 'qore.v1.calculadora',
  /** Beneficios elegidos para comparar. */
  comparar: 'qore.v1.comparar',
  /** Correcciones del usuario al estilo de cocina, por restaurante. */
  cocinas: 'qore.v1.cocinas',
  /** Última búsqueda del listado (sessionStorage), para volver con los mismos filtros. */
  busquedaListado: 'qore.v1.busquedaListado',
  /** Aviso de renovación cerrado (se guarda qué aviso: estado y fin del periodo). */
  avisoRenovacionCerrado: 'qore.v1.avisoRenovacionCerrado',
} as const;
