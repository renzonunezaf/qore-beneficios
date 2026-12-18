import { describe, expect, it } from 'vitest';
import { distanciaMetros, formatearDistancia } from '@/lib/distancia';

describe('distanciaMetros', () => {
  it('es cero para el mismo punto', () => {
    expect(distanciaMetros({ lat: -12.1, lng: -77 }, { lat: -12.1, lng: -77 })).toBe(0);
  });

  it('aproxima bien una distancia conocida (Miraflores ↔ Barranco ≈ 3,4 km)', () => {
    const miraflores = { lat: -12.1211, lng: -77.0297 };
    const barranco = { lat: -12.1499, lng: -77.0216 };
    expect(distanciaMetros(miraflores, barranco)).toBeGreaterThan(3_100);
    expect(distanciaMetros(miraflores, barranco)).toBeLessThan(3_500);
  });
});

describe('formatearDistancia', () => {
  it('usa metros bajo 1 km y kilómetros con un decimal encima', () => {
    expect(formatearDistancia(347)).toBe('350 m');
    expect(formatearDistancia(2_345)).toMatch(/^2[.,]3 km$/);
  });
});
