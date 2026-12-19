/**
 * Coordenadas de los locales mapeados (para ordenar por cercanía), generadas una sola vez
 * al publicar en lugar de pedirlas desde cada navegador, y verificación de cada local.
 *
 *   npm run coordenadas                                  → al publicar (también en tu PC)
 *   npm run coordenadas -- --informe <archivo.tsv>        → además, informe para revisar a mano
 *   npm run coordenadas -- --podar                        → quita de lugares.json los descartados
 *
 * Escribe public/coordenadas.json ({ v, t, puntos: { place_id: [lat, lng] }, descartados:
 * { place_id: motivo }, pendientes: [place_id] }), que no va a git. `pendientes` son puntos de
 * una versión anterior aún sin verificar: se siguen usando hasta que Google responda.
 *
 * Por cada local pide a Google su ubicación, nombre, dirección y estado. El nombre y la
 * dirección se usan solo en el momento para decidir si el local es el restaurante
 * (scripts/lib/verificarLugares.mjs) y no se guardan; solo quedan sus coordenadas (Google
 * permite guardarlas hasta 30 días) o el motivo del descarte. El informe con nombres y
 * direcciones es solo para revisarlo en tu PC: no se escribe en CI.
 *
 * Si el archivo tiene menos de `diasVigencia` días se reutiliza y solo se piden los locales
 * nuevos; si es más antiguo o de otra versión, se vuelven a pedir todos. Si Google no
 * responde (por ejemplo, el tope diario), se conserva lo que haya y la publicación sigue:
 * el script nunca hace fallar el build.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizar, nombresDe, verificarLugar } from './lib/verificarLugares.mjs';

/** Sube al cambiar las reglas de verificación: obliga a pedir y verificar todo de nuevo. */
const VERSION = 3;

const raizApp = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const leerJson = (ruta) => JSON.parse(readFileSync(ruta, 'utf8'));
const config = leerJson(path.join(raizApp, 'proyecto.config.json'));
const C = config.coordenadas;
const salida = path.join(raizApp, C.archivo);
const dirEnriquecido = path.resolve(raizApp, config.enriquecido.directorio);
const rutaLugares = path.join(dirEnriquecido, 'lugares.json');
const DIA_MS = 86_400_000;

const args = process.argv.slice(2);
const rutaInforme = args.includes('--informe') ? args[args.indexOf('--informe') + 1] : null;
const podar = args.includes('--podar');

/** Clave de Google: variable de entorno (CI) o app/.env.local (tu PC). */
function clave() {
  if (process.env.VITE_GOOGLE_PLACES_API_KEY) return process.env.VITE_GOOGLE_PLACES_API_KEY;
  const env = path.join(raizApp, '.env.local');
  if (!existsSync(env)) return '';
  const linea = readFileSync(env, 'utf8').split(/\r?\n/).find((l) => l.startsWith('VITE_GOOGLE_PLACES_API_KEY='));
  return linea ? linea.slice(linea.indexOf('=') + 1).trim() : '';
}

const claveRestaurante = (comercio) => normalizar(comercio).replace(/[´’‘`]/g, "'");
const esPlaceId = (id) => typeof id === 'string' && /^[A-Za-z0-9_-]{10,}$/.test(id);

/** Lo que se sabe de cada restaurante para verificar sus locales, por place_id. */
function restaurantesPorLocal() {
  const lugares = leerJson(rutaLugares).restaurantes ?? {};
  const dataset = leerJson(path.resolve(raizApp, config.datos.directorio, config.datos.archivo));
  const contactos = leerJson(path.join(dirEnriquecido, config.enriquecido.contactos)).restaurantes ?? {};
  const revisado = leerJson(path.join(raizApp, 'src/config/mapeo-lugares.json'));
  const comercios = new Map(dataset.beneficios.map((b) => [claveRestaurante(b.comercio), b.comercio]));
  const ciudades = [...new Set(dataset.beneficios.flatMap((b) => b.ciudades))];

  const porId = new Map();
  for (const [clave, r] of Object.entries(lugares)) {
    const sedes = (contactos[clave]?.sedesLima ?? []).map((s) => s.direccion).filter(Boolean);
    const info = {
      clave,
      nombres: nombresDe(comercios.get(clave) ?? clave, ciudades, revisado.alias[clave] ?? []),
      sedes,
      // La investigación guardó hasta topeSedes sedes; algunas cadenas tienen más (revisado a mano).
      sedesCompletas: sedes.length > 0 && sedes.length < C.topeSedes && !(revisado.sedesIncompletas ?? []).includes(clave),
      regla: revisado.reglas[clave],
    };
    for (const id of r?.placeIds ?? []) {
      if (esPlaceId(id) && !porId.has(id)) porId.set(id, { ...info, descartadoRevisado: Boolean(revisado.descartadosRevisados?.[id]) });
    }
  }
  return porId;
}

/**
 * Archivo válido y vigente (o null). Si es de otra versión, sus puntos quedan pendientes de
 * verificar (se siguen usando mientras tanto).
 */
function leer(texto) {
  try {
    const g = JSON.parse(texto);
    if (typeof g?.t !== 'number' || typeof g.puntos !== 'object' || !g.puntos) return null;
    if (Date.now() - g.t > C.diasVigencia * DIA_MS) return null;
    if (g.v !== VERSION) return { t: g.t, puntos: g.puntos, descartados: {}, pendientes: Object.keys(g.puntos) };
    return { ...g, descartados: g.descartados ?? {}, pendientes: g.pendientes ?? [] };
  } catch {
    return null;
  }
}

async function desdeSitio() {
  try {
    const r = await fetch(C.urlPublicada, { signal: AbortSignal.timeout(15_000) });
    return r.ok ? leer(await r.text()) : null;
  } catch {
    return null;
  }
}

const enLima = (lat, lng) => {
  const a = C.areaLima;
  return lat >= a.sur && lat <= a.norte && lng >= a.oeste && lng <= a.este;
};

async function pedir(ids, porId, k) {
  const puntos = {};
  const descartados = {};
  const informe = [];
  let fallidos = 0;
  let siguiente = 0;
  let ultimoError = '';
  // Frenos: un error de código no debe poder agotar la cuota de Google.
  let seguidos = 0;
  let detenido = '';
  const detener = (motivo) => {
    detenido ||= motivo;
  };
  const trabajador = async () => {
    while (siguiente < ids.length && !detenido) {
      const id = ids[siguiente++];
      // Revisado a mano: no hace falta preguntar a Google.
      if (porId.get(id).descartadoRevisado) {
        descartados[id] = 'revisado a mano';
        continue;
      }
      try {
        const r = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(id)}`, {
          // La clave está restringida por sitio: se identifica como el sitio publicado.
          headers: {
            'X-Goog-Api-Key': k,
            'X-Goog-FieldMask': 'location,displayName,formattedAddress,businessStatus',
            Referer: C.referer,
          },
          signal: AbortSignal.timeout(15_000),
        });
        if (!r.ok) {
          fallidos++;
          ultimoError = `HTTP ${r.status}`;
          if (r.status === 429) detener('Google respondió 429 (tope diario)');
          else if (++seguidos >= C.fallosSeguidos) detener(`${seguidos} errores seguidos`);
          continue;
        }
        seguidos = 0;
        const j = await r.json();
        const lat = j.location?.latitude;
        const lng = j.location?.longitude;
        if (typeof lat !== 'number' || typeof lng !== 'number') {
          fallidos++;
          continue;
        }
        const restaurante = porId.get(id);
        const lugar = {
          nombre: j.displayName?.text ?? '',
          direccion: j.formattedAddress ?? null,
          estado: j.businessStatus ?? null,
          enLima: enLima(lat, lng),
        };
        const { valido, motivo } = verificarLugar(lugar, restaurante);
        if (valido) puntos[id] = [lat, lng];
        else descartados[id] = motivo;
        informe.push([restaurante.clave, valido ? 'acepta' : 'DESCARTA', motivo, lugar.nombre, lugar.direccion ?? '', id]);
      } catch (e) {
        fallidos++;
        ultimoError = String(e?.message ?? e);
        if (++seguidos >= C.fallosSeguidos) detener(`${seguidos} errores seguidos`);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(C.concurrencia, ids.length) }, trabajador));
  return { puntos, descartados, informe, fallidos, ultimoError, detenido, sinPedir: ids.length - siguiente };
}

const porId = restaurantesPorLocal();
const ids = [...porId.keys()];
let actual = existsSync(salida) ? leer(readFileSync(salida, 'utf8')) : null;
if (!actual && !process.env.CI && !rutaInforme) actual = await desdeSitio();
const base = actual ?? { t: Date.now(), puntos: {}, descartados: {}, pendientes: [] };
// Solo los locales que siguen mapeados.
const sigue = ([id]) => porId.has(id);
const puntos = Object.fromEntries(Object.entries(base.puntos).filter(sigue));
const descartados = Object.fromEntries(Object.entries(base.descartados).filter(sigue));
const pendientes = new Set(base.pendientes.filter((id) => porId.has(id)));
// Con --informe se vuelven a pedir todos, para poder revisarlos.
const faltan = rutaInforme ? ids : ids.filter((id) => (!puntos[id] || pendientes.has(id)) && !descartados[id]);

if (faltan.length) {
  const k = clave();
  if (!k) {
    console.log(`Coordenadas: faltan ${faltan.length} y no hay clave de Google (VITE_GOOGLE_PLACES_API_KEY).`);
  } else {
    // Freno: como máximo maxConsultas por ejecución (el resto, en la siguiente).
    const r = await pedir(faltan.slice(0, C.maxConsultas), porId, k);
    for (const id of Object.keys(r.puntos)) {
      delete descartados[id];
      pendientes.delete(id);
    }
    for (const id of Object.keys(r.descartados)) {
      delete puntos[id];
      pendientes.delete(id);
    }
    Object.assign(puntos, r.puntos);
    Object.assign(descartados, r.descartados);
    if (r.detenido) console.log(`Coordenadas: detenido (${r.detenido}); ${r.sinPedir} sin pedir.`);
    if (faltan.length > C.maxConsultas) console.log(`Coordenadas: ${faltan.length - C.maxConsultas} quedan para la siguiente ejecución (máximo ${C.maxConsultas}).`);
    console.log(
      `Coordenadas: ${r.informe.length} locales pedidos a Google (${Object.keys(r.descartados).length} descartados por no ser el restaurante), ${r.fallidos} sin respuesta${r.ultimoError ? ` (${r.ultimoError})` : ''}.`,
    );
    if (rutaInforme && !process.env.CI) {
      const filas = r.informe.sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]));
      writeFileSync(rutaInforme, ['restaurante\tveredicto\tmotivo\tnombre en Google\tdirección en Google\tplace_id', ...filas.map((f) => f.join('\t'))].join('\n'));
      console.log(`Informe para revisar: ${rutaInforme}`);
    }
  }
}

// El plazo corre desde la tanda más antigua: si se reutilizó un archivo, conserva su fecha.
const t = actual && Object.keys(puntos).length ? base.t : Date.now();
writeFileSync(salida, JSON.stringify({ v: VERSION, t, puntos, descartados, pendientes: [...pendientes] }));
const motivos = Object.values(descartados).reduce((m, x) => ({ ...m, [x]: (m[x] ?? 0) + 1 }), {});
console.log(
  `Coordenadas: ${Object.keys(puntos).length} de ${ids.length} locales en ${path.relative(raizApp, salida)} (desde ${new Date(t).toISOString().slice(0, 10)}); sin verificar: ${pendientes.size}; descartados: ${Object.keys(descartados).length} ${JSON.stringify(motivos)}.`,
);

if (podar && Object.keys(descartados).length) {
  const lugares = leerJson(rutaLugares);
  let quitados = 0;
  for (const r of Object.values(lugares.restaurantes ?? {})) {
    const antes = r.placeIds?.length ?? 0;
    r.placeIds = (r.placeIds ?? []).filter((id) => !descartados[id]);
    quitados += antes - r.placeIds.length;
  }
  writeFileSync(rutaLugares, `${JSON.stringify(lugares, null, 2)}\n`);
  console.log(`lugares.json: quitados ${quitados} locales descartados.`);
}
