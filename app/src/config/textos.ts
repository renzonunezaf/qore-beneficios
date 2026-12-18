/**
 * Textos visibles de la interfaz. Centralizarlos evita cadenas sueltas en los componentes
 * y facilita ajustar la redacción.
 */
import type { TipoDescuento, TipoUso } from '@/types/beneficio';

/** Textos para datos ausentes. Nunca se rellena con supuestos. */
export const SIN_DATO = {
  noIndica: 'No indica',
  fichaNoPublicada: 'Ficha no publicada por el BCP',
  sinTope: 'Sin tope publicado',
  sinFecha: 'Sin fecha',
} as const;

/** Etiquetas de un valor tri-estado. */
export const TRI_ESTADO = {
  si: 'Sí',
  no: 'No',
  nulo: SIN_DATO.noIndica,
} as const;

export const TIPOS_DESCUENTO: Record<TipoDescuento, string> = {
  porcentaje: 'Porcentaje',
  precio_fijo_soles: 'Precio fijo',
  soles_de_descuento: 'Soles de descuento',
  cortesia: 'Cortesía',
  otro: 'Otro',
};

export const TIPOS_USO: Record<TipoUso, string> = {
  unico: 'Uso único',
  ilimitado: 'Uso ilimitado',
};

export const MODALIDADES = {
  salon: 'Salón',
  paraLlevar: 'Para llevar',
  delivery: 'Delivery',
} as const;

export const RESTRICCIONES = {
  fechasExcluidas: 'Feriados y fechas excluidas',
  diasYHorarios: 'Días y horarios',
  locales: 'Locales',
  alcanceConsumo: 'Qué consumo cubre',
  reserva: 'Reserva',
  frecuencia: 'Frecuencia',
  limitePorMesa: 'Límite por mesa',
  comensales: 'Comensales',
} as const;

export const MEDIO_PAGO = {
  debitoBcp: 'Débito BCP',
  creditoBcp: 'Crédito BCP',
  soloTarjetasQore: 'Solo tarjetas Qore',
  puntosQore: 'Puntos Qore',
} as const;

export const REQUISITOS = {
  dniFisico: 'DNI físico',
  titularPresente: 'Titular presente',
  noAcumulable: 'No acumulable',
} as const;

export const TEMA = {
  claro: 'Claro',
  oscuro: 'Oscuro',
  sistema: 'Sistema',
  cambiar: 'Cambiar tema',
} as const;
