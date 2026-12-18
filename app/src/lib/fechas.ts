/**
 * Fechas y vigencia.
 *
 * La vigencia se recalcula con la fecha de hoy (zona horaria de `REGION`), porque el valor
 * `vigencia.vigente` del dataset corresponde a la fecha en que se procesó.
 * Todas las fechas del dataset son `aaaa-mm-dd`, que se comparan como texto sin problemas.
 */
import { REGION } from '@/config/app';
import type { Beneficio, FechaISO } from '@/types/beneficio';

const MS_POR_DIA = 86_400_000;

/** Fecha de hoy (`aaaa-mm-dd`) en la zona horaria indicada. */
export function hoyISO(zonaHoraria: string = REGION.zonaHoraria, ahora: Date = new Date()): FechaISO {
  // El formato en-CA produce exactamente aaaa-mm-dd.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: zonaHoraria,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(ahora);
}

const aUTC = (iso: FechaISO) => {
  const [a, m, d] = iso.split('-').map(Number);
  return Date.UTC(a ?? 0, (m ?? 1) - 1, d ?? 1);
};

/** Días enteros de `desde` a `hasta` (negativo si `hasta` es anterior). */
export function diasEntre(desde: FechaISO, hasta: FechaISO): number {
  return Math.round((aUTC(hasta) - aUTC(desde)) / MS_POR_DIA);
}

export type EstadoVigencia = 'vigente' | 'porIniciar' | 'vencido' | 'sinFecha';

/** Estado de vigencia de un beneficio respecto de `hoy`. */
export function estadoVigencia(b: Beneficio, hoy: FechaISO): EstadoVigencia {
  const { desde, hastaEfectiva } = b.vigencia;
  if (!hastaEfectiva) return 'sinFecha';
  if (hoy > hastaEfectiva) return 'vencido';
  if (desde && hoy < desde) return 'porIniciar';
  return 'vigente';
}

/**
 * ¿Está vigente hoy? Tri-estado: `null` si el dataset no trae fecha de fin.
 */
export function estaVigente(b: Beneficio, hoy: FechaISO): boolean | null {
  const estado = estadoVigencia(b, hoy);
  return estado === 'sinFecha' ? null : estado === 'vigente';
}

/** Días que faltan para el vencimiento (`null` sin fecha de fin). */
export function diasParaVencer(b: Beneficio, hoy: FechaISO): number | null {
  return b.vigencia.hastaEfectiva ? diasEntre(hoy, b.vigencia.hastaEfectiva) : null;
}

/** ¿Vence dentro del umbral indicado (y sigue vigente)? */
export function proximoAVencer(b: Beneficio, hoy: FechaISO, umbralDias: number): boolean {
  const dias = diasParaVencer(b, hoy);
  return estadoVigencia(b, hoy) === 'vigente' && dias !== null && dias <= umbralDias;
}
