import { describe, expect, it } from 'vitest';
import { diasEntre, diasParaVencer, estadoVigencia, estaVigente, hoyISO, proximoAVencer } from '@/lib/fechas';
import { crearBeneficio } from './fabrica';

describe('hoyISO', () => {
  it('usa la zona horaria indicada (Lima es UTC-5)', () => {
    // 2027-01-01 03:00 UTC sigue siendo 31/12 en Lima.
    const instante = new Date('2027-01-01T03:00:00Z');
    expect(hoyISO('America/Lima', instante)).toBe('2026-12-31');
    expect(hoyISO('UTC', instante)).toBe('2027-01-01');
  });
});

describe('diasEntre', () => {
  it('cuenta días enteros, incluso cruzando años', () => {
    expect(diasEntre('2026-12-18', '2026-12-31')).toBe(13);
    expect(diasEntre('2026-12-31', '2027-01-01')).toBe(1);
    expect(diasEntre('2026-12-31', '2026-12-18')).toBe(-13);
  });
});

describe('estadoVigencia', () => {
  const b = crearBeneficio({ vigencia: { desde: '2026-10-01', hastaEfectiva: '2026-12-31' } });

  it('vigente dentro del rango (incluye el último día)', () => {
    expect(estadoVigencia(b, '2026-12-18')).toBe('vigente');
    expect(estadoVigencia(b, '2026-12-31')).toBe('vigente');
  });

  it('vencido después del fin y por iniciar antes del inicio', () => {
    expect(estadoVigencia(b, '2027-01-01')).toBe('vencido');
    expect(estadoVigencia(b, '2026-09-30')).toBe('porIniciar');
  });

  it('sin fecha de fin: estado "sinFecha" y vigencia null (no false)', () => {
    const sinFecha = crearBeneficio({ vigencia: { hastaEfectiva: null } });
    expect(estadoVigencia(sinFecha, '2026-12-18')).toBe('sinFecha');
    expect(estaVigente(sinFecha, '2026-12-18')).toBeNull();
    expect(diasParaVencer(sinFecha, '2026-12-18')).toBeNull();
  });

  it('recalcula con la fecha de hoy, sin usar vigencia.vigente del dataset', () => {
    const marcadoVigente = crearBeneficio({ vigencia: { hastaEfectiva: '2026-09-30', vigente: true } });
    expect(estaVigente(marcadoVigente, '2026-12-18')).toBe(false);
  });
});

describe('proximoAVencer', () => {
  const b = crearBeneficio({ vigencia: { hastaEfectiva: '2026-12-31' } });

  it('respeta el umbral de días', () => {
    expect(proximoAVencer(b, '2026-12-18', 14)).toBe(true);
    expect(proximoAVencer(b, '2026-12-01', 14)).toBe(false);
  });

  it('un beneficio vencido no es "próximo a vencer"', () => {
    expect(proximoAVencer(b, '2027-01-02', 14)).toBe(false);
  });
});
