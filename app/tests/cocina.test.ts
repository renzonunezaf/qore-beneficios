import { describe, expect, it } from 'vitest';
import { FILTROS_INICIALES } from '@/config/filtros';
import { SIN_ESTILO } from '@/config/cocinas';
import { claveRestaurante, resolverEstilos, sugerirEstilos } from '@/lib/cocina';
import { cumpleFiltros } from '@/lib/filtros';
import { crearBeneficio } from './fabrica';

describe('sugerirEstilos', () => {
  it('reconoce palabras del nombre y la descripción, sin tildes', () => {
    expect(sugerirEstilos(crearBeneficio({ comercio: 'Cevichería Marina' }))).toContain('marina');
    expect(
      sugerirEstilos(crearBeneficio({ comercio: 'Ache', descripcion: 'Sabores japoneses/nikkei.' })),
    ).toContain('nikkei');
    expect(
      sugerirEstilos(crearBeneficio({ comercio: 'Norkys', descripcion: 'Cadena de pollerías y comida criolla.' })),
    ).toEqual(expect.arrayContaining(['polleria', 'criolla']));
  });

  it('exige palabra completa (no partes de otras palabras)', () => {
    // "mar" no debe salir de "Marcela" ni "bar" de "Barranco".
    const b = crearBeneficio({ comercio: 'Marcela de Barranco', descripcion: null });
    expect(sugerirEstilos(b)).toEqual([]);
  });

  it('no usa las condiciones (mencionan bebidas, postres, etc. de forma genérica)', () => {
    const b = crearBeneficio({ comercio: 'Kuna', descripcion: null, condiciones: ['No válido para postres ni bar.'] });
    expect(sugerirEstilos(b)).toEqual([]);
  });
});

describe('resolverEstilos', () => {
  const b = crearBeneficio({ comercio: 'Pizzería Roma' });
  it('sin corrección devuelve la sugerencia marcada como tal', () => {
    expect(resolverEstilos(b, {})).toEqual({ ids: ['italiana'], sugerido: true });
  });
  it('la corrección del usuario manda (aunque sea una lista vacía)', () => {
    expect(resolverEstilos(b, { [claveRestaurante(b)]: ['bar'] })).toEqual({ ids: ['bar'], sugerido: false });
    expect(resolverEstilos(b, { [claveRestaurante(b)]: [] })).toEqual({ ids: [], sugerido: false });
  });
  it('la clave del restaurante ignora tildes y mayúsculas', () => {
    expect(claveRestaurante(crearBeneficio({ comercio: 'Pizzería ROMA' }))).toBe(claveRestaurante(b));
  });
});

describe('filtro por estilo de cocina', () => {
  const ctx = { hoy: '2026-12-18', nivel: null, estilosDe: (x: ReturnType<typeof crearBeneficio>) => sugerirEstilos(x) };
  const pizza = crearBeneficio({ comercio: 'Pizzería Roma' });
  const nada = crearBeneficio({ comercio: 'Kuna', descripcion: null });

  it('filtra por estilo', () => {
    expect(cumpleFiltros(pizza, { ...FILTROS_INICIALES, cocinas: ['italiana'] }, ctx)).toBe(true);
    expect(cumpleFiltros(pizza, { ...FILTROS_INICIALES, cocinas: ['marina'] }, ctx)).toBe(false);
  });
  it('"sin clasificar" muestra los que no tienen estilo', () => {
    expect(cumpleFiltros(nada, { ...FILTROS_INICIALES, cocinas: [SIN_ESTILO.id] }, ctx)).toBe(true);
    expect(cumpleFiltros(pizza, { ...FILTROS_INICIALES, cocinas: [SIN_ESTILO.id] }, ctx)).toBe(false);
  });
});
