/**
 * Fotos de cada local publicadas en Cloud Storage (bucket público de solo lectura del
 * proyecto personal de Google Cloud). Las URL se arman: <base>/<carpeta>/<N>/<nnn>.webp y la
 * miniatura en <N>/m/<nnn>.webp.
 */
export const FOTOS_POR_LOCAL = {
  base: 'https://storage.googleapis.com/qore-beneficios-fotos',
  /** Miniaturas visibles en la fila de cada local antes de "Ver todas". */
  enFila: 6,
} as const;
