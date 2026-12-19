/**
 * Pruebas del filtro por distrito (lógica, contador y URL).
 */
import { describe, expect, it } from 'vitest';
import { FILTROS_INICIALES } from '@/config/filtros';
import { contarFiltrosActivos, cumpleDistrito } from '@/lib/filtros';
import { escribirEstado, leerFiltros } from '@/lib/filtrosUrl';
import { crearBeneficio } from './fabrica';

const b = crearBeneficio({ comercio: 'Tanta' });
const ctx = (distritos: string[]) => ({ hoy: '2026-12-19', nivel: null, distritosDe: () => distritos });

describe('cumpleDistrito', () => {
  it('sin distritos elegidos no filtra', () => {
    expect(cumpleDistrito(b, FILTROS_INICIALES, ctx([]))).toBe(true);
  });

  it('basta con un local en alguno de los distritos elegidos', () => {
    const f = { ...FILTROS_INICIALES, distritos: ['Miraflores', 'Surco'] };
    expect(cumpleDistrito(b, f, ctx(['San Isidro', 'Surco']))).toBe(true);
    expect(cumpleDistrito(b, f, ctx(['San Isidro']))).toBe(false);
  });

  it('un beneficio sin distritos conocidos no cumple si se eligió alguno', () => {
    expect(cumpleDistrito(b, { ...FILTROS_INICIALES, distritos: ['Miraflores'] }, ctx([]))).toBe(false);
  });

  it('sin función de distritos no se filtra', () => {
    expect(cumpleDistrito(b, { ...FILTROS_INICIALES, distritos: ['Miraflores'] }, { hoy: '2026-12-19', nivel: null })).toBe(true);
  });
});

describe('distritos en el contador y la URL', () => {
  it('cuenta como un filtro activo', () => {
    expect(contarFiltrosActivos({ ...FILTROS_INICIALES, distritos: ['Miraflores', 'Surco'] }, FILTROS_INICIALES)).toBe(1);
  });

  it('se escribe y se lee de la URL', () => {
    const p = escribirEstado(new URLSearchParams(), { ...FILTROS_INICIALES, distritos: ['Miraflores', 'San Isidro'] }, {
      campo: 'descuento',
      direccion: 'desc',
    });
    expect(p.get('distrito')).toBe('Miraflores,San Isidro');
    expect(leerFiltros(p).distritos).toEqual(['Miraflores', 'San Isidro']);
  });
});
