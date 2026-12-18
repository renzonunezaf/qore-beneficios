import { describe, expect, it } from 'vitest';
import { FILTROS_INICIALES, ORDEN_INICIAL } from '@/config/filtros';
import { escribirEstado, leerFiltros, leerOrden } from '@/lib/filtrosUrl';
import { ordenarBeneficios } from '@/lib/orden';
import type { Filtros } from '@/types/filtros';
import { crearBeneficio } from './fabrica';

const nombres = (l: { comercio: string }[]) => l.map((b) => b.comercio);

describe('ordenarBeneficios', () => {
  const a = crearBeneficio({ comercio: 'Ácido', descuento: { tipo: 'porcentaje', valor: 30 }, tope: { monto: 100 }, vigencia: { hastaEfectiva: '2026-12-31' } });
  const b = crearBeneficio({ comercio: 'Brasa', descuento: { tipo: 'porcentaje', valor: 50 }, tope: { monto: null }, vigencia: { hastaEfectiva: '2026-12-20' } });
  const c = crearBeneficio({ comercio: 'Cortesía', descuento: { tipo: 'cortesia', valor: null }, tope: { monto: 50 }, vigencia: { hastaEfectiva: null } });
  const lista = [c, a, b];

  it('por descuento: porcentajes primero; lo no porcentual al final', () => {
    expect(nombres(ordenarBeneficios(lista, { campo: 'descuento', direccion: 'desc' }))).toEqual(['Brasa', 'Ácido', 'Cortesía']);
    expect(nombres(ordenarBeneficios(lista, { campo: 'descuento', direccion: 'asc' }))).toEqual(['Ácido', 'Brasa', 'Cortesía']);
  });

  it('por tope: sin tope publicado va al final en ambas direcciones', () => {
    expect(nombres(ordenarBeneficios(lista, { campo: 'tope', direccion: 'desc' }))).toEqual(['Ácido', 'Cortesía', 'Brasa']);
    expect(nombres(ordenarBeneficios(lista, { campo: 'tope', direccion: 'asc' }))).toEqual(['Cortesía', 'Ácido', 'Brasa']);
  });

  it('por vencimiento: el más próximo primero; sin fecha al final', () => {
    expect(nombres(ordenarBeneficios(lista, { campo: 'vencimiento', direccion: 'asc' }))).toEqual(['Brasa', 'Ácido', 'Cortesía']);
  });

  it('por nombre ignora tildes', () => {
    expect(nombres(ordenarBeneficios(lista, { campo: 'nombre', direccion: 'asc' }))).toEqual(['Ácido', 'Brasa', 'Cortesía']);
  });

  it('por ahorro usa la función recibida; null al final', () => {
    const ahorro = (x: typeof a) => (x === a ? 40 : x === b ? 60 : null);
    expect(nombres(ordenarBeneficios(lista, { campo: 'ahorro', direccion: 'desc' }, ahorro))).toEqual(['Brasa', 'Ácido', 'Cortesía']);
  });

  it('no modifica la lista original', () => {
    const copia = [...lista];
    ordenarBeneficios(lista, { campo: 'nombre', direccion: 'asc' });
    expect(lista).toEqual(copia);
  });
});

describe('filtros en la URL', () => {
  it('los valores iniciales no escriben parámetros', () => {
    expect(escribirEstado(new URLSearchParams(), FILTROS_INICIALES, { ...ORDEN_INICIAL }).toString()).toBe('');
  });

  it('ida y vuelta conserva el estado', () => {
    const f: Filtros = {
      ...FILTROS_INICIALES,
      texto: 'pizza',
      ciudades: ['Lima', 'Cusco'],
      cocinas: ['marina', 'parrilla'],
      fecha: '2026-12-20',
      modalidades: ['delivery'],
      incluirModalidadNoIndica: true,
      tipos: ['porcentaje'],
      porcentajeMin: 30,
      porcentajeMax: 60,
      uso: 'unico',
      soloVigentes: false,
      cuentaSueldo: 'no',
      ficha: 'con',
      marca: 'favoritos',
    };
    const orden = { campo: 'tope', direccion: 'asc' } as const;
    const p = escribirEstado(new URLSearchParams(), f, orden);
    expect(leerFiltros(p)).toEqual(f);
    expect(leerOrden(p)).toEqual(orden);
  });

  it('ignora valores inválidos y corrige rangos invertidos o fuera de límites', () => {
    const p = new URLSearchParams('uso=raro&tipo=porcentaje,nada&pmin=80&pmax=20&orden=xyz');
    const f = leerFiltros(p);
    expect(f.uso).toBe('todos');
    expect(f.tipos).toEqual(['porcentaje']);
    expect([f.porcentajeMin, f.porcentajeMax]).toEqual([20, 80]);
    expect(leerOrden(p)).toEqual(ORDEN_INICIAL);
    expect(leerFiltros(new URLSearchParams('pmax=500')).porcentajeMax).toBe(100);
  });

  it('conserva parámetros ajenos', () => {
    const p = escribirEstado(new URLSearchParams('monto=200'), FILTROS_INICIALES, { ...ORDEN_INICIAL });
    expect(p.get('monto')).toBe('200');
  });
});
