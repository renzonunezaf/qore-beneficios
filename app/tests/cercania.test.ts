/**
 * Pruebas del orden por cercanía y de las coordenadas guardadas (vencen a los 30 días).
 */
import { describe, expect, it, vi } from 'vitest';
import { leerGuardadas, pedirCoordenadas, serializar } from '@/lib/coordenadas';
import { ordenarBeneficios } from '@/lib/orden';
import { pedirRutas } from '@/lib/rutas';
import { crearBeneficio } from './fabrica';

describe('coordenadas guardadas', () => {
  const t = Date.UTC(2026, 11, 1);
  const texto = serializar({ a: { lat: -12.1, lng: -77.03 } }, t);

  it('se leen dentro del plazo y vencen después de 30 días', () => {
    expect(leerGuardadas(texto, t + 29 * 86_400_000)).toEqual({ a: { lat: -12.1, lng: -77.03 } });
    expect(leerGuardadas(texto, t + 31 * 86_400_000)).toEqual({});
  });

  it('ignora lo que no tiene la forma esperada', () => {
    expect(leerGuardadas('no es json', t)).toEqual({});
    expect(leerGuardadas(JSON.stringify({ t, puntos: { b: ['x', 1] } }), t)).toEqual({});
  });
});

describe('pedirCoordenadas', () => {
  it('pide solo el campo location y cuenta los fallidos', async () => {
    const f = vi.fn(async (url: string) =>
      url.endsWith('ok')
        ? new Response(JSON.stringify({ location: { latitude: -12, longitude: -77 } }))
        : new Response('', { status: 429 }),
    );
    const r = await pedirCoordenadas(['ok', 'malo'], 'clave', f as unknown as typeof fetch);
    expect(r.puntos).toEqual({ ok: { lat: -12, lng: -77 } });
    expect(r.fallidos).toBe(1);
    expect((f.mock.calls[0] as unknown as [string, RequestInit])[1].headers).toMatchObject({ 'X-Goog-FieldMask': 'location' });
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
