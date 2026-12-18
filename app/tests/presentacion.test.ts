/**
 * Pruebas del formato de montos: topes y descuentos del catálogo sin decimales;
 * montos calculados (ahorro) con céntimos.
 */
import { describe, expect, it } from 'vitest';
import { formatearSoles, formatearSolesCatalogo } from '@/lib/formato';
import { textoDescuento, textoTope } from '@/lib/presentacion';
import { crearBeneficio } from './fabrica';

/** Intl usa espacios especiales entre "S/" y el número: se normalizan para comparar. */
const plano = (t: string | null) => t?.replace(/\s/g, ' ') ?? null;

describe('montos', () => {
  it('el tope se muestra sin decimales', () => {
    expect(plano(textoTope(crearBeneficio({ tope: { monto: 120, alcance: null, texto: null } })))).toBe('S/ 120');
    expect(plano(textoTope(crearBeneficio({ tope: { monto: 1500, alcance: null, texto: null } })))).toBe('S/ 1,500');
  });

  it('sin tope publicado devuelve null', () => {
    expect(textoTope(crearBeneficio({ tope: { monto: null, alcance: null, texto: null } }))).toBeNull();
  });

  it('un monto del catálogo con céntimos no se oculta', () => {
    expect(plano(formatearSolesCatalogo(37.5))).toBe('S/ 37.50');
  });

  it('el descuento en soles también va sin decimales', () => {
    const b = crearBeneficio({ descuento: { texto: 'S/20 de dscto.', tipo: 'soles_de_descuento', valor: 20, textoFicha: null } });
    expect(plano(textoDescuento(b).principal)).toBe('S/ 20');
  });

  it('los montos calculados conservan los céntimos', () => {
    expect(plano(formatearSoles(37.5))).toBe('S/ 37.50');
  });
});
