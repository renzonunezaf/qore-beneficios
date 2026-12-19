/**
 * Búsqueda de locales en Google Places API (New) desde el navegador.
 *
 * Función pura respecto de sus entradas (la clave y `fetch` se reciben como parámetros)
 * para poder probarla. No guarda nada: los términos de Google limitan el almacenamiento.
 */
import { PLACES, PRESUPUESTO_GOOGLE } from '@/config/places';
import { reservarConsumo } from '@/lib/presupuestoGoogle';
import type { Coordenadas, FotoLugar, Lugar, RespuestaLugares } from '@/types/lugares';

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
  photos?: Array<{
    name?: string;
    widthPx?: number;
    heightPx?: number;
    authorAttributions?: Array<{ displayName?: string; uri?: string }>;
  }>;
}

/** Fotos de Google en el formato de la app (solo las que traen su recurso). */
function normalizarFotos(fotos: LugarGoogle['photos']): FotoLugar[] {
  return (fotos ?? []).flatMap((f) =>
    f.name && /^places\/[^/]+\/photos\/[^/]+$/.test(f.name)
      ? [
          {
            recurso: f.name,
            ancho: f.widthPx ?? null,
            alto: f.heightPx ?? null,
            autores: (f.authorAttributions ?? []).flatMap((a) =>
              a.displayName ? [{ nombre: a.displayName, url: a.uri && /^https:\/\//.test(a.uri) ? a.uri : null }] : [],
            ),
          },
        ]
      : [],
  );
}

/**
 * URL de la imagen de una foto (Place Photos). Cada carga es una consulta paga: se usa solo
 * cuando el usuario pide ver las fotos de un local.
 */
export function urlFoto(foto: FotoLugar, clave: string, ancho: number = PLACES.fotos.anchoMaximo): string {
  const p = new URLSearchParams({ maxWidthPx: String(ancho), key: clave });
  return `${PLACES.fotos.url}${foto.recurso}/media?${p}`;
}

/** Convierte un lugar de Google al formato de la app (sin rellenar lo que falte). */
export function normalizarLugar(g: LugarGoogle): Lugar | null {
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
    fotos: normalizarFotos(g.photos),
  };
}

const coordenadaValida = (c: Coordenadas | null): c is Coordenadas =>
  !!c && Number.isFinite(c.lat) && Number.isFinite(c.lng) && Math.abs(c.lat) <= 90 && Math.abs(c.lng) <= 180;

/**
 * Busca los locales de un restaurante.
 * @param consulta texto ("Ache Lima Perú")
 * @param cerca ubicación aproximada del usuario para priorizar los locales cercanos
 * @param clave clave de Google (vacía → "sin-clave", sin llamar a Google)
 */
export async function buscarLugares(
  consulta: string,
  cerca: Coordenadas | null,
  clave: string,
  opciones: { fetch?: typeof fetch; signal?: AbortSignal; maxResultados?: number } = {},
): Promise<RespuestaLugares> {
  if (!clave) return { estado: 'sin-clave' };
  const texto = consulta.trim();
  if (!texto || texto.length > PLACES.largoConsulta) return { estado: 'error', mensaje: 'Consulta vacía o demasiado larga.' };

  const cuerpo: Record<string, unknown> = {
    textQuery: texto,
    languageCode: PLACES.idioma,
    regionCode: PLACES.region,
    // El costo es por búsqueda, no por resultado: con locales mapeados se piden todos.
    pageSize: Math.min(Math.max(opciones.maxResultados ?? PLACES.maxResultados, 1), PLACES.maxResultadosPosibles),
  };
  if (coordenadaValida(cerca)) {
    cuerpo.locationBias = { circle: { center: { latitude: cerca.lat, longitude: cerca.lng }, radius: PLACES.radioCercania } };
  }

  // Freno por navegador (además del tope diario del proyecto en Google Cloud).
  if (!reservarConsumo('busqueda')) return { estado: 'error', mensaje: PRESUPUESTO_GOOGLE.mensaje };

  const tiempo = AbortSignal.timeout(PLACES.tiempoEspera);
  const signal = opciones.signal ? AbortSignal.any([opciones.signal, tiempo]) : tiempo;
  try {
    const respuesta = await (opciones.fetch ?? fetch)(PLACES.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': clave,
        'X-Goog-FieldMask': PLACES.campos.join(','),
      },
      body: JSON.stringify(cuerpo),
      signal,
    });
    if (!respuesta.ok) {
      // 429: se alcanzó el tope diario configurado en Google Cloud.
      return {
        estado: 'error',
        mensaje:
          respuesta.status === 429
            ? 'Se alcanzó el tope diario de búsquedas en Google. Mañana vuelve a funcionar; mientras tanto, usa los enlaces.'
            : `Google Places respondió ${respuesta.status}.`,
      };
    }
    const datos = (await respuesta.json()) as { places?: LugarGoogle[] };
    return { estado: 'ok', lugares: (datos.places ?? []).map(normalizarLugar).filter((l): l is Lugar => l !== null) };
  } catch (e) {
    if (opciones.signal?.aborted) throw e;
    return { estado: 'error', mensaje: 'No se pudo consultar Google Places.' };
  }
}
