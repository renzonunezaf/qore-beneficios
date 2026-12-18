import { describe, expect, it } from 'vitest';
import { conteoNoPorcentuales, histogramaPorcentajes, mediana, porcentajes, proximosAVencerPorFecha } from '@/lib/resumen';
import { crearBeneficio } from './fabrica';

const pct = (valor: number | null) => crearBeneficio({ descuento: { tipo: 'porcentaje', valor } });

describe('porcentajes e histograma', () => {
  const lista = [pct(15), pct(20), pct(29), pct(30), pct(50), pct(80), pct(null), crearBeneficio({ descuento: { tipo: 'precio_fijo_soles', valor: 54.9 } })];

  it('solo cuenta porcentajes publicados (ni null ni precios en soles)', () => {
    expect(porcentajes(lista)).toEqual([15, 20, 29, 30, 50, 80]);
  });

  it('agrupa en rangos [desde, hasta)', () => {
    const h = histogramaPorcentajes(lista);
    expect(h.map((r) => r.cantidad)).toEqual([1, 2, 1, 0, 1, 1]);
    expect(h.reduce((s, r) => s + r.cantidad, 0)).toBe(6);
  });
});

describe('mediana', () => {
  it('impar, par y vacía', () => {
    expect(mediana([50, 20, 30])).toBe(30);
    expect(mediana([20, 30, 40, 50])).toBe(35);
    expect(mediana([])).toBeNull();
  });
});

describe('conteoNoPorcentuales', () => {
  it('cuenta por tipo, de mayor a menor', () => {
    const lista = [
      crearBeneficio({ descuento: { tipo: 'cortesia' } }),
      crearBeneficio({ descuento: { tipo: 'precio_fijo_soles' } }),
      crearBeneficio({ descuento: { tipo: 'precio_fijo_soles' } }),
      pct(50),
    ];
    expect(conteoNoPorcentuales(lista)).toEqual([
      ['precio_fijo_soles', 2],
      ['cortesia', 1],
    ]);
  });
});

describe('proximosAVencerPorFecha', () => {
  const hoy = '2026-12-18';
  const vence = (fecha: string | null, comercio: string) =>
    crearBeneficio({ comercio, vigencia: { desde: '2026-10-01', hastaEfectiva: fecha } });

  it('agrupa por fecha, respeta el umbral y excluye vencidos y sin fecha', () => {
    const grupos = proximosAVencerPorFecha(
      [vence('2026-12-31', 'B'), vence('2026-12-31', 'A'), vence('2026-12-20', 'C'), vence('2027-02-01', 'Lejos'), vence('2026-12-10', 'Vencido'), vence(null, 'Sin fecha')],
      hoy,
      14,
    );
    expect(grupos.map((g) => [g.fecha, g.dias, g.beneficios.map((b) => b.comercio)])).toEqual([
      ['2026-12-20', 2, ['C']],
      ['2026-12-31', 13, ['A', 'B']],
    ]);
  });

  it('agrupa los comercios repetidos con su cantidad', () => {
    const [grupo] = proximosAVencerPorFecha([vence('2026-12-31', 'Ache'), vence('2026-12-31', 'Ache'), vence('2026-12-31', 'Bon')], hoy, 14);
    expect(grupo?.comercios.map((c) => [c.nombre, c.cantidad])).toEqual([
      ['Ache', 2],
      ['Bon', 1],
    ]);
  });

  it('incluye los que vencen hoy (0 días)', () => {
    expect(proximosAVencerPorFecha([vence(hoy, 'Hoy')], hoy, 14)[0]?.dias).toBe(0);
  });
});
