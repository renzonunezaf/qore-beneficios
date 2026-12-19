/**
 * Mapeo de los locales de Lima en Google (solo en `npm run dev`).
 *
 * Uso, en la consola del navegador con la app abierta en localhost:
 *   await qoreMapearLugares()                 → todos los restaurantes de Lima
 *   await qoreMapearLugares({ soloNuevos: true }) → solo los que aún no están mapeados
 *   await qoreMapearLugares({ claves: ['panchita'] }) → solo esos (tras ajustar sus reglas)
 *
 * Hace una búsqueda por restaurante (cuenta para la cuota diaria de Google), se queda con
 * los resultados cuyo nombre coincide con el comercio y guarda solo sus `place_id` en
 * data/enriquecido/lugares.json (plugin scripts/vite-lugares.ts). Devuelve un informe con
 * los restaurantes sin locales y los resultados descartados, para revisarlos.
 */
import proyecto from '../../proyecto.config.json';
import { CLAVE_PLACES, MAPEO_LUGARES as M, PLACES } from '@/config/places';
import { claveRestaurante } from '@/lib/cocina';
import { COCINAS_INVESTIGADAS } from '@/lib/cocinasInvestigadas';
import { CARGA } from '@/lib/datos';
import { placeIdsDe } from '@/lib/lugaresMapeados';
import { elegirLugares, type CandidatoLugar } from '@/lib/mapeoLugares';

interface Informe {
  buscados: number;
  conLocales: number;
  locales: number;
  sinLocales: string[];
  /** Para revisar a mano que cada local aceptado sea el restaurante (no se guarda). */
  aceptados: Array<{ comercio: string; nombres: string[] }>;
  descartes: Array<{ comercio: string; descartados: string[] }>;
  errores: Array<{ comercio: string; error: string }>;
  guardado: unknown;
}

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function buscar(comercio: string): Promise<CandidatoLugar[]> {
  const respuesta = await fetch(PLACES.url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': CLAVE_PLACES,
      'X-Goog-FieldMask': M.campos.join(','),
    },
    body: JSON.stringify({
      textQuery: `${comercio} ${M.ciudad}`,
      languageCode: PLACES.idioma,
      regionCode: PLACES.region,
      pageSize: M.maxResultados,
      locationRestriction: { rectangle: M.rectangulo },
    }),
  });
  if (!respuesta.ok) throw new Error(`Google respondió ${respuesta.status}`);
  const datos = (await respuesta.json()) as {
    places?: Array<{ id?: string; displayName?: { text?: string }; businessStatus?: string }>;
  };
  return (datos.places ?? []).flatMap((p) =>
    p.id && p.displayName?.text ? [{ id: p.id, nombre: p.displayName.text, estado: p.businessStatus ?? null }] : [],
  );
}

interface OpcionesMapeo {
  /** Solo los restaurantes que aún no tienen locales mapeados. */
  soloNuevos?: boolean;
  /** Solo estas claves (p. ej. tras ajustar sus reglas). */
  claves?: string[];
}

async function mapear({ soloNuevos = false, claves }: OpcionesMapeo = {}): Promise<Informe> {
  const parcial = soloNuevos || Boolean(claves?.length);
  if (!CLAVE_PLACES) throw new Error('Falta la clave de Google (app/.env.local).');
  if (!CARGA.ok) throw new Error('El dataset no cargó.');

  // Restaurantes de Lima (uno por comercio), sin los que no son restaurantes.
  const porClave = new Map<string, (typeof CARGA.dataset.beneficios)[number]>();
  for (const b of CARGA.dataset.beneficios) {
    const clave = claveRestaurante(b);
    if (!b.ciudades.includes(M.ciudad) || COCINAS_INVESTIGADAS.restaurantes[clave]?.esRestaurante === false) continue;
    if (soloNuevos && placeIdsDe(b).length) continue;
    if (claves?.length && !claves.includes(clave)) continue;
    if (!porClave.has(clave)) porClave.set(clave, b);
  }

  const restaurantes: Record<string, { placeIds: string[] }> = {};
  const informe: Informe = {
    buscados: 0,
    conLocales: 0,
    locales: 0,
    sinLocales: [],
    aceptados: [],
    descartes: [],
    errores: [],
    guardado: null,
  };
  for (const [clave, b] of porClave) {
    informe.buscados++;
    try {
      // Se busca por el nombre del BCP y por cada alias revisado a mano.
      const alias = M.alias[clave] ?? [];
      const candidatos = [];
      for (const nombre of [b.comercio, ...alias]) candidatos.push(...(await buscar(nombre)));
      const { ids, aceptados, descartados } = elegirLugares(candidatos, b.comercio, alias, M.reglas[clave]);
      restaurantes[clave] = { placeIds: ids };
      informe.aceptados.push({ comercio: b.comercio, nombres: aceptados });
      if (ids.length) {
        informe.conLocales++;
        informe.locales += ids.length;
      } else informe.sinLocales.push(b.comercio);
      if (descartados.length) informe.descartes.push({ comercio: b.comercio, descartados });
    } catch (e) {
      informe.errores.push({ comercio: b.comercio, error: (e as Error).message });
    }
    console.info(`[mapeo] ${informe.buscados}/${porClave.size} ${b.comercio}: ${restaurantes[clave]?.placeIds.length ?? 'error'}`);
    await esperar(M.pausaMs);
  }

  const r = await fetch(proyecto.enriquecido.rutaGuardarLugares, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ restaurantes, parcial }),
  });
  informe.guardado = await r.json();
  return informe;
}

declare global {
  interface Window {
    qoreMapearLugares?: typeof mapear;
  }
}

window.qoreMapearLugares = mapear;
