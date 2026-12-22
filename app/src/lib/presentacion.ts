/**
 * Textos de presentación derivados de un beneficio (sin inventar datos: si falta algo,
 * se devuelve `null` y el componente muestra "No indica").
 */
import { SIN_DATO, TIPOS_DESCUENTO } from '@/config/textos';
import type { Beneficio } from '@/types/beneficio';
import { formatearPorcentaje, formatearSoles } from './formato';

export interface TextoDescuento {
  /** Valor destacado: "50%", "S/ 54.90", "Postre Gratis". */
  principal: string;
  /** Línea secundaria: "de descuento", "precio fijo"… */
  secundario: string;
}

/**
 * Montos en soles dentro de un texto del catálogo, sin céntimos: "S/34.90" → "S/ 35",
 * "2 x S/48.50" → "2 x S/ 49". El resto del texto queda igual.
 */
export const sinCentimos = (texto: string): string =>
  texto.replace(/S\/\s?(\d+)[.,](\d{1,2})\b/g, (_, enteros: string, centimos: string) =>
    formatearSoles(Number(`${enteros}.${centimos}`)),
  );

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
        : { principal: formatearSoles(valor), secundario: 'de descuento' };
    case 'precio_fijo_soles':
      // El texto original conserva matices como "2 x S/48"; solo se quitan los céntimos.
      return { principal: sinCentimos(texto), secundario: TIPOS_DESCUENTO.precio_fijo_soles.toLowerCase() };
    case 'cortesia':
      return { principal: texto, secundario: TIPOS_DESCUENTO.cortesia.toLowerCase() };
    default:
      return { principal: texto, secundario: TIPOS_DESCUENTO.otro.toLowerCase() };
  }
}

/** "S/ 120" o `null` si no hay tope publicado. */
export function textoTope(b: Beneficio): string | null {
  return b.tope.monto === null ? null : formatearSoles(b.tope.monto);
}

/** Qué decir cuando no hay tope: no es lo mismo "no publicado" que "no se sabe". */
export function textoSinTope(b: Beneficio): string {
  if (b.confirmado) return SIN_DATO.topePorConfirmar;
  return b.fichaPublicada ? SIN_DATO.sinTope : SIN_DATO.noIndica;
}

/** Ciudades abreviadas: "Lima, Cusco +3". */
export function ciudadesCortas(b: Beneficio, maximo: number): { visibles: string[]; resto: number } {
  return { visibles: b.ciudades.slice(0, maximo), resto: Math.max(0, b.ciudades.length - maximo) };
}
