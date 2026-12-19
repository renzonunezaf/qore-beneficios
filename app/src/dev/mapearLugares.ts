/**
 * Mapeo de los locales de cada restaurante en Google (solo en `npm run dev`).
 *
 * Uso, en la consola del navegador con la app abierta en localhost:
 *   await qoreMapearLugares()                         → todos los restaurantes
 *   await qoreMapearLugares({ soloNuevos: true })     → solo los que aún no están mapeados
 *   await qoreMapearLugares({ claves: ['panchita'] }) → solo esos (tras ajustar sus reglas)
 *   qoreInformeMapeo()                                → informe del último mapeo (tras la recarga)
 *
 * Por cada restaurante busca en cada una de sus ciudades (las del catálogo, o las corregidas
 * en MAPEO_LUGARES.ciudadesCorregidas), restringido al área de la ciudad. Cuenta una búsqueda
 * por ciudad y nombre (cuota diaria de Google). Se queda con los resultados cuyo nombre
 * coincide con el comercio y guarda solo sus `place_id` en data/enriquecido/lugares.json
 * (plugin scripts/vite-lugares.ts). Devuelve un informe con los nombres aceptados y
 * descartados (no se guardan), para revisarlos.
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
  busquedas: number;
  conLocales: number;
  locales: number;
  sinLocales: string[];
  /** Ciudades del catálogo sin área de búsqueda configurada (no se mapean). */
  ciudadesSinArea: string[];
  /** Para revisar a mano que cada local aceptado sea el restaurante (no se guarda). */
  aceptados: Array<{ comercio: string; nombres: string[] }>;
  descartes: Array<{ comercio: string; descartados: string[] }>;
  errores: Array<{ comercio: string; error: string }>;
  guardado: unknown;
}

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));
const escapar = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function buscar(texto: string, ciudad: string): Promise<CandidatoLugar[]> {
  const area = M.ciudades[ciudad];
  if (!area) return [];
  const respuesta = await fetch(PLACES.url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': CLAVE_PLACES,
      'X-Goog-FieldMask': M.campos.join(','),
    },
    body: JSON.stringify({
      textQuery: `${texto} ${ciudad}`,
      languageCode: PLACES.idioma,
      regionCode: PLACES.region,
      pageSize: M.maxResultados,
      locationRestriction: { rectangle: area },
    }),
  });
  if (!respuesta.ok) throw new Error(`Google respondió ${respuesta.status}`);
  const datos = (await respuesta.json()) as {
    places?: Array<{ id?: string; displayName?: { text?: string }; businessStatus?: string; formattedAddress?: string }>;
  };
  return (datos.places ?? []).flatMap((p) =>
    p.id && p.displayName?.text
      ? [{ id: p.id, nombre: p.displayName.text, estado: p.businessStatus ?? null, direccion: p.formattedAddress ?? null }]
      : [],
  );
}

/** "La Cava del Asador Arequipa" → "La Cava del Asador" (el BCP suele agregar la ciudad al nombre). */
function sinCiudades(comercio: string): string {
  const quitado = Object.keys(M.ciudades).reduce(
    (t, c) => t.replace(new RegExp(`\\s*\\b${escapar(c)}\\b`, 'gi'), ''),
    comercio,
  );
  return quitado.trim() || comercio;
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

  // Restaurantes (uno por comercio) con todas sus ciudades, sin los que no son restaurantes.
  const porClave = new Map<string, { comercio: string; ciudades: Set<string> }>();
  for (const b of CARGA.dataset.beneficios) {
    const clave = claveRestaurante(b);
    if (COCINAS_INVESTIGADAS.restaurantes[clave]?.esRestaurante === false) continue;
    if (soloNuevos && placeIdsDe(b).length) continue;
    if (claves?.length && !claves.includes(clave)) continue;
    const r = porClave.get(clave) ?? { comercio: b.comercio, ciudades: new Set<string>() };
    b.ciudades.forEach((c) => r.ciudades.add(c));
    porClave.set(clave, r);
  }

  const restaurantes: Record<string, { placeIds: string[] }> = {};
  const informe: Informe = {
    buscados: 0,
    busquedas: 0,
    conLocales: 0,
    locales: 0,
    sinLocales: [],
    ciudadesSinArea: [],
    aceptados: [],
    descartes: [],
    errores: [],
    guardado: null,
  };
  const sinArea = new Set<string>();
  for (const [clave, r] of porClave) {
    informe.buscados++;
    const ciudades = [...(M.ciudadesCorregidas[clave] ?? r.ciudades)];
    ciudades.filter((c) => !M.ciudades[c]).forEach((c) => sinArea.add(c));
    try {
      // Nombre del BCP sin la ciudad, más los alias revisados a mano; en cada ciudad.
      const base = sinCiudades(r.comercio);
      const alias = [...new Set([base, ...(M.alias[clave] ?? [])])].filter((n) => n !== r.comercio);
      const candidatos: CandidatoLugar[] = [];
      for (const ciudad of ciudades.filter((c) => M.ciudades[c])) {
        for (const nombre of [base, ...(M.alias[clave] ?? [])]) {
          candidatos.push(...(await buscar(nombre, ciudad)));
          informe.busquedas++;
          await esperar(M.pausaMs);
        }
      }
      const { ids, aceptados, descartados } = elegirLugares(candidatos, r.comercio, alias, M.reglas[clave]);
      restaurantes[clave] = { placeIds: ids };
      informe.aceptados.push({ comercio: r.comercio, nombres: aceptados });
      if (ids.length) {
        informe.conLocales++;
        informe.locales += ids.length;
      } else informe.sinLocales.push(r.comercio);
      if (descartados.length) informe.descartes.push({ comercio: r.comercio, descartados });
    } catch (e) {
      informe.errores.push({ comercio: r.comercio, error: (e as Error).message });
    }
    console.info(`[mapeo] ${informe.buscados}/${porClave.size} ${r.comercio}: ${restaurantes[clave]?.placeIds.length ?? 'error'}`);
  }
  informe.ciudadesSinArea = [...sinArea];
  // Guardar lugares.json hace que Vite recargue la app: el informe se deja en la pestaña
  // para leerlo después con qoreInformeMapeo().
  sessionStorage.setItem(CLAVE_INFORME, JSON.stringify(informe));

  const respuesta = await fetch(proyecto.enriquecido.rutaGuardarLugares, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ restaurantes, parcial }),
  });
  informe.guardado = await respuesta.json();
  return informe;
}

const CLAVE_INFORME = 'qore:informe-mapeo';

/** Último informe de mapeo de esta pestaña (sobrevive a la recarga que provoca el guardado). */
const informeMapeo = (): Informe | null => JSON.parse(sessionStorage.getItem(CLAVE_INFORME) ?? 'null');

declare global {
  interface Window {
    qoreMapearLugares?: typeof mapear;
    qoreInformeMapeo?: typeof informeMapeo;
  }
}

window.qoreMapearLugares = mapear;
window.qoreInformeMapeo = informeMapeo;
