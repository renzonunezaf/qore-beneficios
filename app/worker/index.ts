/**
 * Worker de Cloudflare.
 *
 * - Sirve la app (archivos estáticos) — lo hace Cloudflare automáticamente.
 * - `GET /api/lugares?q=<texto>&lat=&lng=`: busca el restaurante en Google Places y devuelve
 *   dirección, horario, calificación, etc. La clave de Google vive solo aquí, como secreto
 *   (`GOOGLE_PLACES_API_KEY`), nunca en el navegador.
 *
 * No se guarda en caché el contenido de Google: sus términos limitan el almacenamiento.
 */
import type { Lugar, RespuestaLugares } from '../src/types/lugares';
import { LIMITES, PLACES } from './config';

interface Env {
  GOOGLE_PLACES_API_KEY?: string;
}

/** Forma (parcial) de la respuesta de Places API (New). */
interface LugarGoogle {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
  rating?: number;
  userRatingCount?: number;
  currentOpeningHours?: { openNow?: boolean };
  regularOpeningHours?: { weekdayDescriptions?: string[] };
  googleMapsUri?: string;
  websiteUri?: string;
  nationalPhoneNumber?: string;
  businessStatus?: string;
}

const json = (cuerpo: RespuestaLugares, estado = 200) =>
  new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

/** Convierte un lugar de Google al formato de la app (sin rellenar lo que falte). */
function normalizar(g: LugarGoogle): Lugar | null {
  if (!g.id || !g.displayName?.text) return null;
  const { latitude, longitude } = g.location ?? {};
  return {
    id: g.id,
    nombre: g.displayName.text,
    direccion: g.formattedAddress ?? null,
    ubicacion: typeof latitude === 'number' && typeof longitude === 'number' ? { lat: latitude, lng: longitude } : null,
    calificacion: g.rating ?? null,
    totalCalificaciones: g.userRatingCount ?? null,
    abiertoAhora: g.currentOpeningHours?.openNow ?? null,
    horarios: g.regularOpeningHours?.weekdayDescriptions ?? [],
    urlMaps: g.googleMapsUri ?? null,
    sitioWeb: g.websiteUri ?? null,
    telefono: g.nationalPhoneNumber ?? null,
    estadoNegocio: g.businessStatus ?? null,
  };
}

/** Coordenada válida o `null`. */
function coordenada(valor: string | null, limite: number): number | null {
  if (valor === null) return null;
  const n = Number(valor);
  return Number.isFinite(n) && Math.abs(n) <= limite ? n : null;
}

async function buscarLugares(url: URL, env: Env): Promise<Response> {
  if (!env.GOOGLE_PLACES_API_KEY) return json({ estado: 'sin-clave' }, 503);

  const consulta = (url.searchParams.get('q') ?? '').trim();
  if (!consulta || consulta.length > LIMITES.largoConsulta) {
    return json({ estado: 'error', mensaje: 'Consulta vacía o demasiado larga.' }, 400);
  }

  const lat = coordenada(url.searchParams.get('lat'), 90);
  const lng = coordenada(url.searchParams.get('lng'), 180);
  const cuerpo: Record<string, unknown> = {
    textQuery: consulta,
    languageCode: PLACES.idioma,
    regionCode: PLACES.region,
    pageSize: PLACES.maxResultados,
  };
  if (lat !== null && lng !== null) {
    cuerpo.locationBias = { circle: { center: { latitude: lat, longitude: lng }, radius: PLACES.radioCercania } };
  }

  try {
    const respuesta = await fetch(PLACES.url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'X-Goog-Api-Key': env.GOOGLE_PLACES_API_KEY,
        'X-Goog-FieldMask': PLACES.campos.join(','),
      },
      body: JSON.stringify(cuerpo),
      signal: AbortSignal.timeout(LIMITES.tiempoEspera),
    });
    if (!respuesta.ok) {
      // No se reenvía el detalle de Google (puede incluir datos de la cuenta).
      return json({ estado: 'error', mensaje: `Google Places respondió ${respuesta.status}.` }, 502);
    }
    const datos = (await respuesta.json()) as { places?: LugarGoogle[] };
    const lugares = (datos.places ?? []).map(normalizar).filter((l): l is Lugar => l !== null);
    return json({ estado: 'ok', lugares });
  } catch {
    return json({ estado: 'error', mensaje: 'No se pudo consultar Google Places.' }, 504);
  }
}

// Se tipa con Request/Response estándar (sin ExportedHandler) para poder probarlo también en Node.
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === 'GET' && url.pathname === '/api/lugares') return buscarLugares(url, env);
    return new Response('No encontrado', { status: 404 });
  },
};
