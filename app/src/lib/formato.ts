/**
 * Formato de montos y fechas para mostrar en pantalla.
 */
import { REGION } from '@/config/app';
import { SIN_DATO } from '@/config/textos';
import type { FechaISO } from '@/types/beneficio';

const soles = new Intl.NumberFormat(REGION.idioma, {
  style: 'currency',
  currency: REGION.moneda,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const numero = new Intl.NumberFormat(REGION.idioma, { maximumFractionDigits: 2 });

/** "S/ 120.00" (montos calculados: ahorro, cuánto pagas). */
export const formatearSoles = (monto: number): string => soles.format(monto);

const solesEnteros = new Intl.NumberFormat(REGION.idioma, {
  style: 'currency',
  currency: REGION.moneda,
  maximumFractionDigits: 0,
});

/**
 * Montos del catálogo (topes, descuentos en soles): "S/ 120". Son enteros; si alguno
 * trajera céntimos se muestran con 2 decimales para no ocultar el dato.
 */
export const formatearSolesCatalogo = (monto: number): string =>
  Number.isInteger(monto) ? solesEnteros.format(monto) : soles.format(monto);

/** "50%". */
export const formatearPorcentaje = (valor: number): string => `${numero.format(valor)}%`;

const lista = new Intl.ListFormat(REGION.idioma, { type: 'conjunction' });

/** "2, 3 y 4". */
export const formatearLista = (items: ReadonlyArray<string | number>): string =>
  lista.format(items.map(String));

/** Número con separadores regionales. */
export const formatearNumero = (valor: number): string => numero.format(valor);

const fechaCorta = new Intl.DateTimeFormat(REGION.idioma, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

const fechaHora = new Intl.DateTimeFormat(REGION.idioma, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: REGION.zonaHoraria,
});

/** "31 dic 2026" a partir de "2026-12-31" (sin desfase de zona horaria). */
export function formatearFecha(iso: FechaISO | null): string {
  if (!iso) return SIN_DATO.sinFecha;
  const [a, m, d] = iso.split('-').map(Number);
  return fechaCorta.format(new Date(Date.UTC(a ?? 0, (m ?? 1) - 1, d ?? 1)));
}

/** Fecha y hora de un instante ISO completo, en la zona horaria de la app. */
export function formatearFechaHora(instante: string): string {
  const fecha = new Date(instante);
  return Number.isNaN(fecha.getTime()) ? SIN_DATO.sinFecha : fechaHora.format(fecha);
}
