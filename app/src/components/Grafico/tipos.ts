/**
 * Datos de entrada de los gráficos (una sola serie).
 */

export interface Dato {
  clave: string;
  etiqueta: string;
  valor: number;
  /** Destino al tocar la marca (p. ej. el listado filtrado). */
  enlace?: string;
}
