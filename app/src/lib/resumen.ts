/**
 * Estadísticas de la pantalla Resumen (funciones puras).
 */
import { RANGOS_PORCENTAJE } from '@/config/resumen';
import type { Beneficio, FechaISO, TipoDescuento } from '@/types/beneficio';
import { diasEntre, estadoVigencia } from './fechas';

export interface Rango {
  etiqueta: string;
  desde: number;
  hasta: number;
  cantidad: number;
}

/** Porcentajes publicados (solo descuentos porcentuales con valor). */
export const porcentajes = (lista: readonly Beneficio[]): number[] =>
  lista.flatMap((b) => (b.descuento.tipo === 'porcentaje' && b.descuento.valor !== null ? [b.descuento.valor] : []));

/** Histograma de porcentajes en los rangos configurados ([desde, hasta)). */
export function histogramaPorcentajes(lista: readonly Beneficio[], rangos = RANGOS_PORCENTAJE): Rango[] {
  const valores = porcentajes(lista);
  return rangos.map((r) => ({ ...r, cantidad: valores.filter((v) => v >= r.desde && v < r.hasta).length }));
}

/** Mediana (`null` si no hay valores). */
export function mediana(valores: readonly number[]): number | null {
  if (!valores.length) return null;
  const orden = [...valores].sort((a, b) => a - b);
  const medio = Math.floor(orden.length / 2);
  return orden.length % 2 ? orden[medio]! : (orden[medio - 1]! + orden[medio]!) / 2;
}

/** Cantidad por tipo de descuento no porcentual. */
export function conteoNoPorcentuales(lista: readonly Beneficio[]): Array<[TipoDescuento, number]> {
  const mapa = new Map<TipoDescuento, number>();
  for (const b of lista) {
    if (b.descuento.tipo !== 'porcentaje') mapa.set(b.descuento.tipo, (mapa.get(b.descuento.tipo) ?? 0) + 1);
  }
  return [...mapa.entries()].sort((a, b) => b[1] - a[1]);
}

export interface GrupoVencimiento {
  fecha: FechaISO;
  dias: number;
  beneficios: Beneficio[];
  /** Comercios únicos de la fecha (un comercio puede tener varios beneficios). */
  comercios: Array<{ nombre: string; cantidad: number; primero: Beneficio }>;
}

/** Agrupa por nombre de comercio conservando el orden. */
function agruparComercios(beneficios: readonly Beneficio[]): GrupoVencimiento['comercios'] {
  const mapa = new Map<string, { nombre: string; cantidad: number; primero: Beneficio }>();
  for (const b of beneficios) {
    const actual = mapa.get(b.comercio);
    if (actual) actual.cantidad += 1;
    else mapa.set(b.comercio, { nombre: b.comercio, cantidad: 1, primero: b });
  }
  return [...mapa.values()];
}

/**
 * Beneficios vigentes que vencen dentro de `umbralDias`, agrupados por fecha de vencimiento
 * (la más próxima primero) y, dentro de cada fecha, por nombre.
 */
export function proximosAVencerPorFecha(lista: readonly Beneficio[], hoy: FechaISO, umbralDias: number): GrupoVencimiento[] {
  const grupos = new Map<FechaISO, Beneficio[]>();
  for (const b of lista) {
    const fin = b.vigencia.hastaEfectiva;
    if (!fin || estadoVigencia(b, hoy) !== 'vigente' || diasEntre(hoy, fin) > umbralDias) continue;
    grupos.set(fin, [...(grupos.get(fin) ?? []), b]);
  }
  return [...grupos.entries()]
    .sort(([a], [z]) => a.localeCompare(z))
    .map(([fecha, beneficios]) => {
      const ordenados = [...beneficios].sort((a, z) => a.comercio.localeCompare(z.comercio));
      return { fecha, dias: diasEntre(hoy, fecha), beneficios: ordenados, comercios: agruparComercios(ordenados) };
    });
}
