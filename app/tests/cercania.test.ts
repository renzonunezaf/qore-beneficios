/**
 * Pruebas del orden por cercanía y de las coordenadas guardadas (vencen a los 30 días).
 */
import { describe, expect, it, vi } from 'vitest';
import { leerGuardadas } from '@/lib/coordenadas';
import { dentroDeZona, leerOrigen, serializarOrigen } from '@/lib/origen';
import { ordenarBeneficios } from '@/lib/orden';
import { pedirRutas } from '@/lib/rutas';
import { destinosParaRutas } from '@/hooks/useCercania';
import { crearBeneficio } from './fabrica';

describe('coordenadas guardadas', () => {
  const t = Date.UTC(2026, 11, 1);
  const texto = JSON.stringify({ t, puntos: { a: [-12.1, -77.03] } });

  it('se leen dentro del plazo y vencen después de 30 días', () => {
    expect(leerGuardadas(texto, t + 29 * 86_400_000)).toEqual({ a: { lat: -12.1, lng: -77.03 } });
    expect(leerGuardadas(texto, t + 31 * 86_400_000)).toEqual({});
  });

  it('ignora lo que no tiene la forma esperada', () => {
    expect(leerGuardadas('no es json', t)).toEqual({});
    expect(leerGuardadas(JSON.stringify({ t, puntos: { b: ['x', 1] } }), t)).toEqual({});
  });
});

describe('pedirRutas', () => {
  it('lee distancia y tiempo por destino y descarta los sin ruta', async () => {
    const f = vi.fn(async () =>
      new Response(
        JSON.stringify([
          { originIndex: 0, destinationIndex: 0, distanceMeters: 2100, duration: '480s', condition: 'ROUTE_EXISTS' },
          { originIndex: 0, destinationIndex: 1, condition: 'ROUTE_NOT_FOUND' },
        ]),
      ),
    );
    const r = await pedirRutas(
      { lat: -12.12, lng: -77.03 },
      [
        { id: 'a', coordenadas: { lat: -12.1, lng: -77.0 } },
        { id: 'b', coordenadas: { lat: -12.2, lng: -77.1 } },
      ],
      'clave',
      'WALK',
      f as unknown as typeof fetch,
    );
    expect(r).toEqual({ a: { metros: 2100, segundos: 480, modo: 'WALK' } });
  });
});

describe('orden por cercanía', () => {
  it('ordena del más cercano al más lejano y deja al final los sin distancia', () => {
    const a = crearBeneficio({ comercio: 'A' });
    const b = crearBeneficio({ comercio: 'B' });
    const c = crearBeneficio({ comercio: 'C' });
    const dist = new Map([
      [a, 5000],
      [b, 800],
    ]);
    const r = ordenarBeneficios([a, b, c], { campo: 'cercania', direccion: 'asc' }, undefined, (x) => dist.get(x) ?? null);
    expect(r.map((x) => x.comercio)).toEqual(['B', 'A', 'C']);
  });
});

describe('punto de partida guardado', () => {
  it('vuelve al GPS si no hay nada o no tiene la forma esperada', () => {
    expect(leerOrigen(null)).toEqual({ modo: 'gps' });
    expect(leerOrigen('no es json')).toEqual({ modo: 'gps' });
    expect(leerOrigen(JSON.stringify({ modo: 'manual', lat: 'x', lng: 1 }))).toEqual({ modo: 'gps' });
  });

  it('guarda y lee un punto elegido en el mapa', () => {
    const texto = serializarOrigen({ modo: 'manual', coordenadas: { lat: -12.12110012, lng: -77.02970049 } });
    expect(leerOrigen(texto)).toEqual({ modo: 'manual', coordenadas: { lat: -12.1211, lng: -77.0297 } });
  });

  it('descarta puntos fuera del Perú', () => {
    expect(dentroDeZona({ lat: 40.4, lng: -3.7 })).toBe(false);
    expect(leerOrigen(JSON.stringify({ modo: 'manual', lat: 40.4, lng: -3.7 }))).toEqual({ modo: 'gps' });
  });
});

describe('locales a los que se pide ruta', () => {
  // Lo que se ve tras los filtros: los chifas. Las cadenas cercanas no cuentan.
  const kfc = { nombre: 'kfc' };
  const kouxin = { nombre: 'kouxin' };
  const kion = { nombre: 'kion' };
  const kion2 = { nombre: 'kion otro beneficio' };
  const masCercano = new Map([
    [kfc, { id: 'k1', metros: 1500 }],
    [kouxin, { id: 'x1', metros: 2700 }],
    [kion, { id: 'n1', metros: 3000 }],
    [kion2, { id: 'n1', metros: 3000 }],
  ]);

  it('elige entre lo que se está viendo, del más cercano al más lejano', () => {
    expect(destinosParaRutas([kion, kouxin], masCercano, 25).map((d) => d.id)).toEqual(['x1', 'n1']);
  });

  it('no repite un local compartido por dos beneficios y respeta el máximo', () => {
    expect(destinosParaRutas([kion, kion2, kouxin, kfc], masCercano, 2).map((d) => d.id)).toEqual(['k1', 'x1']);
    expect(destinosParaRutas([kion, kion2], masCercano, 25)).toHaveLength(1);
  });
});
