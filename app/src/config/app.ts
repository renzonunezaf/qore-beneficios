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

/** Claves de localStorage (con prefijo y versión para poder migrar en el futuro). */
export const ALMACENAMIENTO = {
  tema: 'qore.v1.tema',
  nivel: 'qore.v1.nivel',
  favoritos: 'qore.v1.favoritos',
  usados: 'qore.v1.usados',
  vista: 'qore.v1.vista',
  calculadora: 'qore.v1.calculadora',
} as const;
