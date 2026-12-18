import { describe, expect, it } from 'vitest';
import { FILTROS_INICIALES } from '@/config/filtros';
import { contarFiltrosActivos, cumpleFiltros } from '@/lib/filtros';
import { alternarFavorito, esFavoritos, esUsados, estadoUso, marcarUsado } from '@/lib/marcas';
import { crearBeneficio } from './fabrica';

describe('favoritos', () => {
  it('alterna sin duplicar ni mutar', () => {
    const inicial = ['a'];
    expect(alternarFavorito(inicial, 'b')).toEqual(['a', 'b']);
    expect(alternarFavorito(['a', 'b'], 'a')).toEqual(['b']);
    expect(inicial).toEqual(['a']);
  });

  it('valida lo leído del navegador', () => {
    expect(esFavoritos(['a', 'b'])).toBe(true);
    expect(esFavoritos(['a', 1])).toBe(false);
    expect(esFavoritos({ a: true })).toBe(false);
  });
});

describe('usados', () => {
  it('marca con fecha y desmarca con null, sin mutar', () => {
    const inicial = { a: '2026-12-01' };
    expect(marcarUsado(inicial, 'b', '2026-12-18')).toEqual({ a: '2026-12-01', b: '2026-12-18' });
    expect(marcarUsado(inicial, 'a', null)).toEqual({});
    expect(inicial).toEqual({ a: '2026-12-01' });
  });

  it('valida lo leído del navegador (fechas aaaa-mm-dd)', () => {
    expect(esUsados({ a: '2026-12-18' })).toBe(true);
    expect(esUsados({ a: 'ayer' })).toBe(false);
    expect(esUsados(['a'])).toBe(false);
    expect(esUsados(null)).toBe(false);
  });
});

describe('estadoUso', () => {
  const usados = { x: '2026-12-10' };
  const con = (uso: 'unico' | 'ilimitado' | null) => crearBeneficio({ id: 'x', vigencia: { uso } });

  it('sin marca: disponible', () => {
    expect(estadoUso(crearBeneficio({ id: 'y' }), usados)).toBe('disponible');
  });

  it('uso único usado: agotado; ilimitado: reutilizable; sin dato: incierto (no se asume)', () => {
    expect(estadoUso(con('unico'), usados)).toBe('agotado');
    expect(estadoUso(con('ilimitado'), usados)).toBe('reutilizable');
    expect(estadoUso(con(null), usados)).toBe('incierto');
  });
});

describe('filtro "Mis marcas" con los datos guardados', () => {
  const fav = crearBeneficio();
  const usado = crearBeneficio();
  const ctx = { hoy: '2026-12-18', nivel: null, favoritos: new Set([fav.id]), usados: new Set([usado.id]) };

  it('sin usar excluye solo los usados', () => {
    const f = { ...FILTROS_INICIALES, marca: 'noUsados' as const };
    expect(cumpleFiltros(fav, f, ctx)).toBe(true);
    expect(cumpleFiltros(usado, f, ctx)).toBe(false);
  });

  it('cuenta como filtro activo', () => {
    expect(contarFiltrosActivos({ ...FILTROS_INICIALES, marca: 'favoritos' }, FILTROS_INICIALES)).toBe(1);
  });
});
