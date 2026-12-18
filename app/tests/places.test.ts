/**
 * Pruebas de la búsqueda en Google Places desde el navegador (src/lib/places.ts).
 */
import { describe, expect, it, vi } from 'vitest';
import { buscarLugares } from '@/lib/places';

const CLAVE = 'clave-prueba';

describe('buscarLugares', () => {
  it('sin clave responde "sin-clave" sin llamar a Google', async () => {
    const fetchMock = vi.fn();
    expect(await buscarLugares('Ache', null, '', { fetch: fetchMock })).toEqual({ estado: 'sin-clave' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rechaza consultas vacías o demasiado largas', async () => {
    const fetchMock = vi.fn();
    expect((await buscarLugares('  ', null, CLAVE, { fetch: fetchMock })).estado).toBe('error');
    expect((await buscarLugares('a'.repeat(200), null, CLAVE, { fetch: fetchMock })).estado).toBe('error');
    expect(fetchMock).not.toHaveBeenCalled();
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

    const r = await buscarLugares('Ache Lima', { lat: -12.1, lng: -77 }, CLAVE, { fetch: fetchMock });
    expect(r).toEqual({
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
    expect(opciones.headers['X-Goog-Api-Key']).toBe(CLAVE);
    expect(opciones.headers['X-Goog-FieldMask']).toContain('places.regularOpeningHours.weekdayDescriptions');
    const cuerpo = JSON.parse(opciones.body);
    expect(cuerpo.textQuery).toBe('Ache Lima');
    expect(cuerpo.locationBias.circle.center).toEqual({ latitude: -12.1, longitude: -77 });
  });

  it('ignora coordenadas inválidas', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ places: [] }));
    await buscarLugares('Ache', { lat: 999, lng: -77 }, CLAVE, { fetch: fetchMock });
    expect(JSON.parse(fetchMock.mock.calls[0]![1].body).locationBias).toBeUndefined();
  });

  it('un error de Google no muestra su detalle; el tope diario se explica', async () => {
    const error403 = vi.fn().mockResolvedValue(new Response('{"error":"detalle de la cuenta"}', { status: 403 }));
    expect(await buscarLugares('Ache', null, CLAVE, { fetch: error403 })).toEqual({
      estado: 'error',
      mensaje: 'Google Places respondió 403.',
    });
    const tope = vi.fn().mockResolvedValue(new Response('{}', { status: 429 }));
    const r = await buscarLugares('Ache', null, CLAVE, { fetch: tope });
    expect(r.estado === 'error' && r.mensaje).toMatch(/tope diario/);
  });

  it('un fallo de red se informa como error', async () => {
    const caido = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    expect((await buscarLugares('Ache', null, CLAVE, { fetch: caido })).estado).toBe('error');
  });
});
