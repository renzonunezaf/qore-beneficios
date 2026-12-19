/**
 * Rutas de la app y entradas de la navegación principal.
 */

export const RUTAS = {
  beneficios: '/',
  comparar: '/comparar',
  resumen: '/resumen',
} as const;

/** Patrón de la ruta de detalle y función para armarla. */
export const RUTA_DETALLE = '/beneficio/:id';
export const rutaDetalle = (id: string): string => `/beneficio/${encodeURIComponent(id)}`;

/** Nombre de View Transition que une la foto de la tarjeta con la portada de la ficha. */
export const NOMBRE_TRANSICION_PORTADA = 'portada';

export type ClaveNavegacion = keyof typeof RUTAS;

/** Pestañas de la navegación, en orden. */
export const NAVEGACION: ReadonlyArray<{ clave: ClaveNavegacion; ruta: string; etiqueta: string }> = [
  { clave: 'beneficios', ruta: RUTAS.beneficios, etiqueta: 'Beneficios' },
  { clave: 'comparar', ruta: RUTAS.comparar, etiqueta: 'Comparar' },
  { clave: 'resumen', ruta: RUTAS.resumen, etiqueta: 'Resumen' },
];
