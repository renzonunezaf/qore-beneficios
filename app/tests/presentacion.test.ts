/**
 * Pruebas del formato de montos y porcentajes de las ofertas: siempre sin decimales.
 */
import { describe, expect, it } from 'vitest';
import { formatearPorcentaje, formatearSoles } from '@/lib/formato';
import { sinCentimos, textoDescuento, textoTope } from '@/lib/presentacion';
import { crearBeneficio } from './fabrica';

/** Intl usa espacios especiales entre "S/" y el número: se normalizan para comparar. */
const plano = (t: string | null) => t?.replace(/\s/g, ' ') ?? null;

describe('montos y porcentajes sin decimales', () => {
  it('el tope se muestra sin decimales', () => {
    expect(plano(textoTope(crearBeneficio({ tope: { monto: 120, alcance: null, texto: null } })))).toBe('S/ 120');
    expect(plano(textoTope(crearBeneficio({ tope: { monto: 1500, alcance: null, texto: null } })))).toBe('S/ 1,500');
  });

  it('sin tope publicado devuelve null', () => {
    expect(textoTope(crearBeneficio({ tope: { monto: null, alcance: null, texto: null } }))).toBeNull();
  });

  it('el descuento en soles va sin decimales', () => {
    const b = crearBeneficio({ descuento: { texto: 'S/20 de dscto.', tipo: 'soles_de_descuento', valor: 20, textoFicha: null } });
    expect(plano(textoDescuento(b).principal)).toBe('S/ 20');
  });

  it('los montos con céntimos se redondean', () => {
    expect(plano(formatearSoles(37.5))).toBe('S/ 38');
    expect(plano(formatearSoles(37.4))).toBe('S/ 37');
  });

  it('los precios fijos del catálogo pierden los céntimos y conservan el resto del texto', () => {
    expect(plano(sinCentimos('S/34.90'))).toBe('S/ 35');
    expect(plano(sinCentimos('2 x S/48.50'))).toBe('2 x S/ 49');
    expect(sinCentimos('2 x S/48')).toBe('2 x S/48');
    const b = crearBeneficio({ descuento: { texto: 'S/54.90', tipo: 'precio_fijo_soles', valor: 54.9, textoFicha: null } });
    expect(plano(textoDescuento(b).principal)).toBe('S/ 55');
  });

  it('los porcentajes se redondean', () => {
    expect(formatearPorcentaje(50)).toBe('50%');
    expect(formatearPorcentaje(37.5)).toBe('38%');
  });
});
