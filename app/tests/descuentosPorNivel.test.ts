import { describe, expect, it } from 'vitest';
import { CARGA } from '@/lib/datos';
import { aplicarDescuentosPorNivel, leerCorrecciones, nivelesMencionados, type CorreccionPorNivel } from '@/lib/descuentosPorNivel';
import { textoSinTope } from '@/lib/presentacion';
import datosPorNivel from '@datos-por-nivel';
import datosCrudos from '@datos-beneficios';
import { crearBeneficio } from './fabrica';

const OTRO = 'Se otorga un 30% a los clientes de nivel 1 y 2 con tope 100 soles.';
const base = crearBeneficio({
  id: 'x',
  niveles: [1, 2, 3, 4, 5],
  descuento: { texto: '30% de dscto.', valor: 30 },
  descripcion: OTRO,
  condiciones: [OTRO, 'No acumulable.'],
  condicionesEspecificas: [OTRO, 'No acumulable.'],
  fichaPublicada: true,
});
const correccion: CorreccionPorNivel = {
  id: 'x',
  comercio: 'X',
  descuentoPublicado: '30% de dscto.',
  vigenteHasta: '2026-12-31',
  confirmados: [{ niveles: [4], porcentaje: 50, tope: null, fecha: '2026-12-22' }],
  publicado: { nivelesSegunFicha: [1, 2], tope: { monto: 100, alcance: 'por mesa', texto: OTRO } },
};

describe('aplicarDescuentosPorNivel', () => {
  const [confirmado, publicado] = aplicarDescuentosPorNivel([base], [correccion]);

  it('cada nivel ve un solo descuento: el suyo', () => {
    expect([confirmado!.niveles, confirmado!.descuento.valor]).toEqual([[4], 50]);
    expect([publicado!.niveles, publicado!.descuento.valor]).toEqual([[1, 2, 3, 5], 30]);
    expect(confirmado!.id).not.toBe(publicado!.id);
  });

  it('no atribuye al nivel confirmado el tope ni la letra pequeña de otros niveles', () => {
    expect(confirmado!.tope.monto).toBeNull();
    expect(textoSinTope(confirmado!)).toBe('Por confirmar');
    expect(confirmado!.condicionesEspecificas).toEqual(['No acumulable.']);
    expect(confirmado!.descripcion).toBeNull();
    expect(confirmado!.condiciones).toEqual(base.condiciones);
    expect(publicado!.tope.monto).toBe(100);
  });

  it('avisa de los niveles que la ficha no menciona', () => {
    expect(publicado!.alertas[0]).toContain('3 y 5');
  });

  it('se ignora si el catálogo cambió el descuento o la fecha de fin', () => {
    expect(aplicarDescuentosPorNivel([base], [{ ...correccion, descuentoPublicado: '50% de dscto.' }])).toEqual([base]);
    expect(aplicarDescuentosPorNivel([base], [{ ...correccion, vigenteHasta: '2027-03-31' }])).toEqual([base]);
  });

  it('no toca los demás beneficios', () => {
    const otro = crearBeneficio();
    expect(aplicarDescuentosPorNivel([otro], [correccion])).toEqual([otro]);
  });
});

describe('nivelesMencionados', () => {
  it.each([
    ['clientes bcp de nivel 1 y 2 con tope 100 soles', [1, 2]],
    ['Niveles 3, 4 y 5', [3, 4, 5]],
    ['nivel 1 al 3', [1, 2, 3]],
    ['según su Nivel en Qore', []],
    ['nivel 50', []],
  ])('%s', (texto, esperado) => expect(nivelesMencionados(texto)).toEqual(esperado));
});

describe('archivo de correcciones', () => {
  it('descarta entradas mal formadas', () => {
    expect(leerCorrecciones(null)).toEqual([]);
    expect(leerCorrecciones({ correcciones: [{ id: 'x' }, null] })).toEqual([]);
  });

  it('todas las correcciones del proyecto tienen forma válida y un beneficio con ese nombre si aún existe', () => {
    const crudas = (datosPorNivel as { correcciones: unknown[] }).correcciones;
    const leidas = leerCorrecciones(datosPorNivel);
    expect(leidas).toHaveLength(crudas.length);
    const originales = (datosCrudos as { beneficios: Array<{ id: string; comercio: string }> }).beneficios;
    for (const c of leidas) {
      const b = originales.find((o) => o.id === c.id);
      if (b) expect(b.comercio).toBe(c.comercio);
    }
  });

  it('los ids siguen siendo únicos en el dataset cargado', () => {
    if (!CARGA.ok) throw new Error('dataset inválido');
    const ids = CARGA.dataset.beneficios.map((b) => b.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
