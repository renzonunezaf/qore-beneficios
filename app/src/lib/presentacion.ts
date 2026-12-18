/**
 * Textos de presentación derivados de un beneficio (sin inventar datos: si falta algo,
 * se devuelve `null` y el componente muestra "No indica").
 */
import { TIPOS_DESCUENTO } from '@/config/textos';
import type { Beneficio } from '@/types/beneficio';
import { formatearPorcentaje, formatearSolesCatalogo } from './formato';

export interface TextoDescuento {
  /** Valor destacado: "50%", "S/ 54.90", "Postre Gratis". */
  principal: string;
  /** Línea secundaria: "de descuento", "precio fijo"… */
  secundario: string;
}

export function textoDescuento(b: Beneficio): TextoDescuento {
  const { tipo, valor, texto } = b.descuento;
  switch (tipo) {
    case 'porcentaje':
      return valor === null
        ? { principal: texto, secundario: TIPOS_DESCUENTO.porcentaje }
        : { principal: formatearPorcentaje(valor), secundario: 'de descuento' };
    case 'soles_de_descuento':
      return valor === null
        ? { principal: texto, secundario: 'de descuento' }
        : { principal: formatearSolesCatalogo(valor), secundario: 'de descuento' };
    case 'precio_fijo_soles':
      // El texto original conserva matices como "2 x S/48".
      return { principal: texto, secundario: TIPOS_DESCUENTO.precio_fijo_soles.toLowerCase() };
    case 'cortesia':
      return { principal: texto, secundario: TIPOS_DESCUENTO.cortesia.toLowerCase() };
    default:
      return { principal: texto, secundario: TIPOS_DESCUENTO.otro.toLowerCase() };
  }
}

/** "S/ 120" o `null` si no hay tope publicado. */
export function textoTope(b: Beneficio): string | null {
  return b.tope.monto === null ? null : formatearSolesCatalogo(b.tope.monto);
}

/** Ciudades abreviadas: "Lima, Cusco +3". */
export function ciudadesCortas(b: Beneficio, maximo: number): { visibles: string[]; resto: number } {
  return { visibles: b.ciudades.slice(0, maximo), resto: Math.max(0, b.ciudades.length - maximo) };
}
