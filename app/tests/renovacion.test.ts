import { describe, expect, it } from 'vitest';
import { estadoRenovacion, finDelPeriodo } from '@/lib/renovacion';
import { crearBeneficio } from './fabrica';

const con = (fin: string | null) => crearBeneficio({ vigencia: { hastaEfectiva: fin } });

describe('finDelPeriodo', () => {
  it('usa la fecha de fin más frecuente (no la mínima ni la máxima)', () => {
    expect(finDelPeriodo([con('2026-12-31'), con('2026-12-31'), con('2026-09-30'), con('2027-03-31')])).toBe('2026-12-31');
  });

  it('ignora beneficios sin fecha y devuelve null si no hay ninguna', () => {
    expect(finDelPeriodo([con(null), con('2026-12-31')])).toBe('2026-12-31');
    expect(finDelPeriodo([con(null)])).toBeNull();
  });
});

describe('estadoRenovacion', () => {
  const lista = [con('2026-12-31'), con('2026-12-31')];

  it('normal cuando faltan más días que el umbral', () => {
    expect(estadoRenovacion(lista, '2026-11-01', 21)).toEqual({ estado: 'normal', fin: '2026-12-31', dias: 60 });
  });

  it('próxima desde 21 días antes (incluido) hasta el último día', () => {
    expect(estadoRenovacion(lista, '2026-12-10', 21).estado).toBe('proxima');
    expect(estadoRenovacion(lista, '2026-12-09', 21).estado).toBe('normal');
    expect(estadoRenovacion(lista, '2026-12-31', 21)).toEqual({ estado: 'proxima', fin: '2026-12-31', dias: 0 });
  });

  it('vencida después del fin del periodo', () => {
    expect(estadoRenovacion(lista, '2027-01-02', 21)).toEqual({ estado: 'vencida', fin: '2026-12-31', dias: -2 });
  });

  it('sin fechas: sinDatos', () => {
    expect(estadoRenovacion([con(null)], '2026-12-18', 21)).toEqual({ estado: 'sinDatos' });
  });
});
