import { describe, expect, it } from 'vitest';
import { ahorroParaOrden, calcularAhorro, esCalculable } from '@/lib/ahorro';
import { ordenarBeneficios } from '@/lib/orden';
import { crearBeneficio } from './fabrica';

const pct = (valor: number | null, tope: number | null = null) =>
  crearBeneficio({ descuento: { tipo: 'porcentaje', valor, texto: `${valor}% de dscto.` }, tope: { monto: tope } });

describe('porcentaje con tope', () => {
  const b = pct(50, 100); // 50% con tope de S/100

  it('bajo el tope: aplica el porcentaje completo', () => {
    expect(calcularAhorro(b, 150)).toMatchObject({
      tipo: 'calculado',
      ahorro: 75,
      pagas: 75,
      topeAlcanzado: false,
      porcentajeEfectivo: 50,
    });
  });

  it('sobre el tope: el ahorro se limita al tope', () => {
    expect(calcularAhorro(b, 300)).toMatchObject({ ahorro: 100, pagas: 200, topeAlcanzado: true, porcentajeEfectivo: 33 });
  });

  it('justo en el tope: no se considera "alcanzado"', () => {
    expect(calcularAhorro(b, 200)).toMatchObject({ ahorro: 100, topeAlcanzado: false });
  });

  it('tope en cero: no hay ahorro', () => {
    expect(calcularAhorro(pct(50, 0), 100)).toMatchObject({ ahorro: 0, pagas: 100, topeAlcanzado: true });
  });
});

describe('porcentaje sin tope', () => {
  it('aplica el porcentaje sin límite y lo indica', () => {
    expect(calcularAhorro(pct(30), 1000)).toMatchObject({ ahorro: 300, pagas: 700, tope: null, topeAlcanzado: false });
  });

  it('redondea a soles enteros y lo que pagas completa la cuenta', () => {
    expect(calcularAhorro(pct(15), 100)).toMatchObject({ ahorro: 15, pagas: 85 });
    expect(calcularAhorro(pct(30), 125)).toMatchObject({ ahorro: 38, pagas: 87 });
    expect(calcularAhorro(pct(33), 10)).toMatchObject({ ahorro: 3, pagas: 7 });
  });
});

describe('tipos no porcentuales', () => {
  it.each([
    ['precio_fijo_soles', 54.9, 'S/54.90'],
    ['soles_de_descuento', 45.9, 'S/ 45.90 de dscto.'],
    ['cortesia', null, 'Postre Gratis'],
    ['otro', null, 'Texto raro'],
  ] as const)('%s: no se calcula y conserva el texto original', (tipo, valor, texto) => {
    const b = crearBeneficio({ descuento: { tipo, valor, texto } });
    expect(calcularAhorro(b, 200)).toEqual({ tipo: 'noCalculable', motivo: 'tipoNoPorcentual', texto });
    expect(esCalculable(b)).toBe(false);
  });
});

describe('campos en null y montos inválidos', () => {
  it('porcentaje null: no calculable', () => {
    expect(calcularAhorro(pct(null), 200)).toMatchObject({ tipo: 'noCalculable', motivo: 'sinPorcentaje' });
    expect(esCalculable(pct(null))).toBe(false);
  });

  it('sin monto, monto cero, negativo o no numérico: sin cálculo', () => {
    for (const monto of [null, 0, -50, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(calcularAhorro(pct(50, 100), monto)).toEqual({ tipo: 'sinMonto' });
    }
  });

  it('ficha no publicada (tope null): calcula sin tope, como dato del catálogo', () => {
    const b = crearBeneficio({ fichaPublicada: false, descuento: { tipo: 'porcentaje', valor: 50 }, tope: { monto: null } });
    expect(calcularAhorro(b, 100)).toMatchObject({ ahorro: 50, tope: null });
  });
});

describe('personas', () => {
  it('divide ahorro y pago por persona', () => {
    expect(calcularAhorro(pct(50, 100), 300, 3)).toMatchObject({ porPersona: { ahorro: 33, pagas: 67 } });
  });

  it('ignora cantidades inválidas', () => {
    for (const p of [null, 0, -2, 1.5]) {
      expect(calcularAhorro(pct(50), 100, p)).toMatchObject({ porPersona: null });
    }
  });
});

describe('orden por ahorro', () => {
  it('ordena por ahorro real (con tope) y deja lo no calculable al final', () => {
    const conTopeBajo = crearBeneficio({ comercio: 'A', descuento: { tipo: 'porcentaje', valor: 80 }, tope: { monto: 50 } });
    const sinTope = crearBeneficio({ comercio: 'B', descuento: { tipo: 'porcentaje', valor: 30 }, tope: { monto: null } });
    const cortesia = crearBeneficio({ comercio: 'C', descuento: { tipo: 'cortesia', valor: null } });
    const monto = 300; // A: min(240, 50) = 50 · B: 90
    const orden = ordenarBeneficios([cortesia, conTopeBajo, sinTope], { campo: 'ahorro', direccion: 'desc' }, (b) =>
      ahorroParaOrden(b, monto),
    );
    expect(orden.map((b) => b.comercio)).toEqual(['B', 'A', 'C']);
  });
});
