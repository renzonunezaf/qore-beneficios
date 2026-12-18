/**
 * Formato de montos y fechas para mostrar en pantalla.
 */
import { REGION } from '@/config/app';
import { SIN_DATO } from '@/config/textos';
import type { FechaISO } from '@/types/beneficio';

/** Todo lo referente a las ofertas (soles y porcentajes) se muestra sin decimales. */
const soles = new Intl.NumberFormat(REGION.idioma, {
  style: 'currency',
  currency: REGION.moneda,
  maximumFractionDigits: 0,
});

const entero = new Intl.NumberFormat(REGION.idioma, { maximumFractionDigits: 0 });
const numero = new Intl.NumberFormat(REGION.idioma, { maximumFractionDigits: 2 });

/** "S/ 120" (topes, descuentos, ahorro y montos de la calculadora; se redondea). */
export const formatearSoles = (monto: number): string => soles.format(monto);

/** "50%" (se redondea). */
export const formatearPorcentaje = (valor: number): string => `${entero.format(valor)}%`;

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
