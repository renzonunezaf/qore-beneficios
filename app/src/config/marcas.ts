/**
 * Textos de las marcas personales: favoritos y "ya usado".
 */

export const TEXTOS_MARCAS = {
  favorito: 'Favorito',
  agregarFavorito: 'Agregar a favoritos',
  quitarFavorito: 'Quitar de favoritos',
  marcarUsado: 'Marcar como usado',
  desmarcarUsado: 'Desmarcar como usado',
  usadoEl: (fecha: string) => `Usado el ${fecha}`,
  /** Sobre la tarjeta de un beneficio de uso único ya usado. */
  yaUsado: 'Ya usado',
  /** Nota en la ficha para un beneficio de uso único ya usado. */
  agotadoDetalle: 'Es de uso único: ya no lo puedes volver a usar en esta vigencia',
  /** Para uso ilimitado: se puede volver a usar. */
  usadoIlimitado: 'Lo usaste; es de uso ilimitado',
  /** Uso no indicado: no se sabe si se puede repetir. */
  usadoSinDato: 'Lo usaste; la ficha no indica si se puede repetir',
  fechaUso: 'Fecha de uso',
  filtro: 'Mis marcas',
  guardadoLocal: 'Se guardan solo en este navegador.',
} as const;
