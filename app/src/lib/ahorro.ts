/**
 * Calculadora de ahorro (funciones puras).
 *
 * Solo se calcula para descuentos porcentuales con porcentaje publicado:
 *   ahorro = monto × porcentaje, limitado por el tope si existe.
 * Precio fijo, soles de descuento y cortesías NO se calculan: no se sabe sobre qué
 * consumo aplican ni el precio regular, así que se devuelven como "no calculable"
 * con su texto original.
 */
import { LIMITES_CALCULADORA } from '@/config/calculadora';
import type { Beneficio } from '@/types/beneficio';

export type ResultadoAhorro =
  | {
      tipo: 'calculado';
      /** Soles ahorrados (ya limitado por el tope). */
      ahorro: number;
      /** Lo que se paga: monto − ahorro. */
      pagas: number;
      porcentaje: number;
      /** Tope publicado (`null` si la ficha no publica tope). */
      tope: number | null;
      /** El ahorro sin tope habría sido mayor que el tope. */
      topeAlcanzado: boolean;
      /** Porcentaje real sobre la cuenta (menor que el nominal si se alcanzó el tope). */
      porcentajeEfectivo: number;
      /** Montos por persona (`null` si no se indicó cantidad de personas). */
      porPersona: { ahorro: number; pagas: number } | null;
    }
  | { tipo: 'noCalculable'; motivo: 'tipoNoPorcentual' | 'sinPorcentaje'; texto: string }
  | { tipo: 'sinMonto' };

const redondear = (n: number) => {
  const f = 10 ** LIMITES_CALCULADORA.decimales;
  return Math.round(n * f) / f;
};

/** ¿El monto es utilizable para calcular? */
export const montoValido = (monto: number | null): monto is number =>
  monto !== null && Number.isFinite(monto) && monto > 0;

/**
 * @param monto total estimado de la cuenta en soles
 * @param personas cantidad de personas (opcional) para dividir el resultado
 */
export function calcularAhorro(b: Beneficio, monto: number | null, personas: number | null = null): ResultadoAhorro {
  if (!montoValido(monto)) return { tipo: 'sinMonto' };

  const { tipo, valor, texto } = b.descuento;
  if (tipo !== 'porcentaje') return { tipo: 'noCalculable', motivo: 'tipoNoPorcentual', texto };
  if (valor === null) return { tipo: 'noCalculable', motivo: 'sinPorcentaje', texto };

  const bruto = (monto * valor) / 100;
  const tope = b.tope.monto;
  const ahorro = redondear(tope !== null ? Math.min(bruto, tope) : bruto);
  const pagas = redondear(monto - ahorro);
  const n = personas !== null && Number.isInteger(personas) && personas > 0 ? personas : null;

  return {
    tipo: 'calculado',
    ahorro,
    pagas,
    porcentaje: valor,
    tope,
    topeAlcanzado: tope !== null && bruto > tope,
    porcentajeEfectivo: redondear((ahorro / monto) * 100),
    porPersona: n ? { ahorro: redondear(ahorro / n), pagas: redondear(pagas / n) } : null,
  };
}

/** Ahorro numérico para ordenar (`null` si no es calculable). */
export function ahorroParaOrden(b: Beneficio, monto: number | null): number | null {
  const r = calcularAhorro(b, monto);
  return r.tipo === 'calculado' ? r.ahorro : null;
}

/** ¿El beneficio admite cálculo de ahorro? (independiente del monto). */
export const esCalculable = (b: Beneficio): boolean =>
  b.descuento.tipo === 'porcentaje' && b.descuento.valor !== null;
