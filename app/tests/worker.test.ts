import { afterEach, describe, expect, it, vi } from 'vitest';
import worker from '../worker/index';
import type { RespuestaLugares } from '@/types/lugares';

const pedir = async (ruta: string, env: { GOOGLE_PLACES_API_KEY?: string } = { GOOGLE_PLACES_API_KEY: 'clave-prueba' }) => {
  const r = await worker.fetch(new Request(`http://localhost${ruta}`), env);
  return { estado: r.status, cuerpo: (await r.json()) as RespuestaLugares };
};

afterEach(() => vi.unstubAllGlobals());

describe('Worker /api/lugares', () => {
  it('sin clave responde "sin-clave" sin llamar a Google', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const r = await pedir('/api/lugares?q=Ache', {});
    expect(r).toEqual({ estado: 503, cuerpo: { estado: 'sin-clave' } });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rechaza consultas vacías o demasiado largas', async () => {
    vi.stubGlobal('fetch', vi.fn());
    expect((await pedir('/api/lugares?q=')).estado).toBe(400);
    expect((await pedir(`/api/lugares?q=${'a'.repeat(200)}`)).estado).toBe(400);
  });

  it('envía la clave en cabecera, pide solo los campos configurados y normaliza la respuesta', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json({
        places: [
          {
            id: 'abc',
            displayName: { text: 'Ache' },
            formattedAddress: 'Av. Siempre Viva 123, Lima',
            location: { latitude: -12.1, longitude: -77.03 },
            rating: 4.6,
            userRatingCount: 1200,
            currentOpeningHours: { openNow: true },
            regularOpeningHours: { weekdayDescriptions: ['lunes: 12:00–23:00'] },
            googleMapsUri: 'https://maps.google.com/?cid=1',
          },
          { displayName: { text: 'Sin id' } },
        ],
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const r = await pedir('/api/lugares?q=Ache%20Lima&lat=-12.1&lng=-77');
    expect(r.estado).toBe(200);
    expect(r.cuerpo).toEqual({
      estado: 'ok',
      lugares: [
        {
          id: 'abc',
          nombre: 'Ache',
          direccion: 'Av. Siempre Viva 123, Lima',
          ubicacion: { lat: -12.1, lng: -77.03 },
          calificacion: 4.6,
          totalCalificaciones: 1200,
          abiertoAhora: true,
          horarios: ['lunes: 12:00–23:00'],
          urlMaps: 'https://maps.google.com/?cid=1',
          sitioWeb: null,
          telefono: null,
          estadoNegocio: null,
        },
      ],
    });

    const [, opciones] = fetchMock.mock.calls[0]!;
    expect(opciones.headers['X-Goog-Api-Key']).toBe('clave-prueba');
    expect(opciones.headers['X-Goog-FieldMask']).toContain('places.regularOpeningHours.weekdayDescriptions');
    const cuerpo = JSON.parse(opciones.body);
    expect(cuerpo.textQuery).toBe('Ache Lima');
    expect(cuerpo.locationBias.circle.center).toEqual({ latitude: -12.1, longitude: -77 });
  });

  it('ignora coordenadas inválidas', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ places: [] }));
    vi.stubGlobal('fetch', fetchMock);
    await pedir('/api/lugares?q=Ache&lat=999&lng=-77');
    expect(JSON.parse(fetchMock.mock.calls[0]![1].body).locationBias).toBeUndefined();
  });

  it('un error de Google no filtra su detalle', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{"error":"API key de la cuenta X"}', { status: 403 })));
    const r = await pedir('/api/lugares?q=Ache');
    expect(r).toEqual({ estado: 502, cuerpo: { estado: 'error', mensaje: 'Google Places respondió 403.' } });
  });

  it('otras rutas: 404', async () => {
    const r = await worker.fetch(new Request('http://localhost/api/otra'), {});
    expect(r.status).toBe(404);
  });
});
