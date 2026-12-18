import { describe, expect, it } from 'vitest';
import { cuentaSueldoTriEstado, cumpleFiltroTriEstado, textoTriEstado } from '@/lib/triEstado';
import { crearBeneficio } from './fabrica';

describe('cumpleFiltroTriEstado', () => {
  it('"todos" acepta true, false y null', () => {
    expect([true, false, null].every((v) => cumpleFiltroTriEstado(v, 'todos'))).toBe(true);
  });

  it('"si" acepta solo true', () => {
    expect(cumpleFiltroTriEstado(true, 'si')).toBe(true);
    expect(cumpleFiltroTriEstado(false, 'si')).toBe(false);
    expect(cumpleFiltroTriEstado(null, 'si')).toBe(false);
  });

  it('"no" acepta solo false: null no cuenta como "no"', () => {
    expect(cumpleFiltroTriEstado(false, 'no')).toBe(true);
    expect(cumpleFiltroTriEstado(true, 'no')).toBe(false);
    expect(cumpleFiltroTriEstado(null, 'no')).toBe(false);
  });
});

describe('textoTriEstado', () => {
  it('muestra "No indica" para null', () => {
    expect(textoTriEstado(null)).toBe('No indica');
    expect(textoTriEstado(true)).toBe('Sí');
    expect(textoTriEstado(false)).toBe('No');
  });
});

describe('cuentaSueldoTriEstado', () => {
  it('es true si el dataset lo marca como exclusivo, con o sin ficha', () => {
    const conFicha = crearBeneficio({ exclusividad: { cuentaSueldo: true } });
    const sinFicha = crearBeneficio({ fichaPublicada: false, exclusividad: { cuentaSueldo: true } });
    expect(cuentaSueldoTriEstado(conFicha)).toBe(true);
    expect(cuentaSueldoTriEstado(sinFicha)).toBe(true);
  });

  it('es false solo cuando hay ficha publicada que no lo restringe', () => {
    expect(cuentaSueldoTriEstado(crearBeneficio({ fichaPublicada: true }))).toBe(false);
  });

  it('es null (No indica) sin ficha publicada, aunque el dataset diga false', () => {
    expect(cuentaSueldoTriEstado(crearBeneficio({ fichaPublicada: false }))).toBeNull();
  });
});
