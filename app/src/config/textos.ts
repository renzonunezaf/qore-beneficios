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
  topePorConfirmar: 'Por confirmar',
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

/** Descuentos confirmados en la app del BCP para un nivel (lib/descuentosPorNivel.ts). */
export const TEXTOS_POR_NIVEL = {
  insignia: (niveles: string) => `Nivel ${niveles} confirmado`,
  insigniaAyuda: (fecha: string) => `Visto en la app del BCP el ${fecha}.`,
  alertaConfirmado: (publicado: string) =>
    `Este descuento se vio en la app del BCP; su web pública solo muestra "${publicado}" para este restaurante.`,
  alertaTope: 'El tope para este nivel no está confirmado: revísalo en la app del BCP antes de ir.',
  alertaDudosos: (segunFicha: string, dudosos: string) =>
    `La ficha del BCP da este descuento a los niveles ${segunFicha}, pero su catálogo también lo lista para ${dudosos}. Con esos niveles, confírmalo en la app del BCP.`,
} as const;

/** Aviso de renovación trimestral del catálogo. */
export const TEXTOS_RENOVACION = {
  cerrar: 'Cerrar aviso',
  proxima: {
    titulo: (dias: number, fin: string) =>
      dias === 0 ? `Los beneficios actuales vencen hoy (${fin})` : `Los beneficios actuales vencen en ${dias} ${dias === 1 ? 'día' : 'días'} (${fin})`,
    texto: (inicio: string) =>
      `Aprovecha los de uso único que te queden. El siguiente catálogo empezaría alrededor del ${inicio} (estimado; el BCP no publica la fecha).`,
  },
  vencida: {
    titulo: (fin: string) => `El periodo de estos beneficios terminó el ${fin}`,
    texto: 'Descarga los nuevos lotes desde el sitio del BCP y ejecuta npm run actualizar-datos.',
  },
  enlace: 'Ver el catálogo en el BCP',
  periodo: 'Fin del periodo actual',
  inicioSiguiente: 'Siguiente periodo (estimado)',
} as const;

/** Visor de fotos ampliadas (components/VisorFotos). */
export const TEXTOS_VISOR = {
  cerrar: 'Cerrar',
  anterior: 'Foto anterior',
  siguiente: 'Foto siguiente',
  posicion: (i: number, n: number) => `${i} de ${n}`,
  miniaturas: 'Todas las fotos',
  irA: (i: number, n: number) => `Ver la foto ${i} de ${n}`,
} as const;

export const TEMA = {
  claro: 'Claro',
  oscuro: 'Oscuro',
  sistema: 'Sistema',
  cambiar: 'Cambiar tema',
} as const;
