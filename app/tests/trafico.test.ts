import { describe, expect, it } from 'vitest';
import { diferenciaRumbo, elegirMuestras, factorDe, factorPara, rumbo } from '@/lib/trafico';

const desde = { lat: -12.15, lng: -77.0 };
// Un poco al norte, al este y al sur-oeste del punto de partida.
const norte = { lat: -12.1, lng: -77.0 };
const este = { lat: -12.15, lng: -76.95 };
const surOeste = { lat: -12.2, lng: -77.05 };

describe('tráfico aproximado por dirección', () => {
  it('calcula el rumbo y la diferencia entre rumbos', () => {
    expect(rumbo(desde, norte)).toBeCloseTo(0, 0);
    expect(rumbo(desde, este)).toBeCloseTo(90, 0);
    expect(diferenciaRumbo(350, 10)).toBe(20);
    expect(diferenciaRumbo(90, 270)).toBe(180);
  });

  it('elige una muestra por sector, la de distancia mediana', () => {
    const destinos = [
      { id: 'n1', coordenadas: norte, metros: 5000 },
      { id: 'n2', coordenadas: { lat: -12.12, lng: -77.0 }, metros: 3000 },
      { id: 'n3', coordenadas: { lat: -12.05, lng: -77.0 }, metros: 11000 },
      { id: 'e1', coordenadas: este, metros: 5400 },
      { id: 'so', coordenadas: surOeste, metros: 7700 },
    ];
    const ids = elegirMuestras(desde, destinos, 3).map((d) => d.id);
    // Sectores: 0-120 (norte y este juntos), 120-240 (sur-oeste), 240-360 (vacío).
    expect(ids).toEqual(['n1', 'so']);
    expect(elegirMuestras(desde, [], 3)).toEqual([]);
  });

  it('el factor es con tráfico / sin tráfico, dentro de sus límites', () => {
    expect(factorDe(22 * 60, 18 * 60)).toBeCloseTo(1.222, 3);
    expect(factorDe(10 * 60, 12 * 60)).toBe(1);
    expect(factorDe(100 * 60, 10 * 60)).toBe(3);
    expect(factorDe(0, 600)).toBeNull();
  });

  it('cada destino usa el factor de la muestra más parecida en dirección', () => {
    const factores = [
      { rumbo: 0, factor: 1.5 },
      { rumbo: 180, factor: 1.1 },
    ];
    expect(factorPara(desde, norte, factores)).toBe(1.5);
    expect(factorPara(desde, surOeste, factores)).toBe(1.1);
    expect(factorPara(desde, norte, [])).toBe(1);
  });
});
