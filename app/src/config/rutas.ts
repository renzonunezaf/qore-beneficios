/**
 * Rutas de la app y entradas de la navegación principal.
 */

export const RUTAS = {
  beneficios: '/',
  resumen: '/resumen',
} as const;

export type ClaveNavegacion = keyof typeof RUTAS;

/** Pestañas de la navegación, en orden. */
export const NAVEGACION: ReadonlyArray<{ clave: ClaveNavegacion; ruta: string; etiqueta: string }> = [
  { clave: 'beneficios', ruta: RUTAS.beneficios, etiqueta: 'Beneficios' },
  { clave: 'resumen', ruta: RUTAS.resumen, etiqueta: 'Resumen' },
];
