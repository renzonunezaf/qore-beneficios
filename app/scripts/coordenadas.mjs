/**
 * Coordenadas de los locales mapeados (para ordenar por cercanía), generadas una sola vez
 * al publicar en lugar de pedirlas desde cada navegador.
 *
 *   npm run coordenadas
 *
 * Escribe public/coordenadas.json ({ t, puntos: { place_id: [lat, lng] } }), que no va a git.
 * Google permite guardar latitud/longitud hasta 30 días: si el archivo tiene menos de
 * `diasVigencia` días se reutiliza y solo se piden los place_id que falten; si es más antiguo
 * se vuelven a pedir todos. En tu PC, antes de consultar a Google, intenta copiar el archivo
 * del sitio publicado si está vigente.
 *
 * Si Google no responde (por ejemplo, el tope diario), se conserva lo que haya y la
 * publicación sigue: el script nunca hace fallar el build.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raizApp = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(readFileSync(path.join(raizApp, 'proyecto.config.json'), 'utf8'));
const C = config.coordenadas;
const salida = path.join(raizApp, C.archivo);
const DIA_MS = 86_400_000;

/** Clave de Google: variable de entorno (CI) o app/.env.local (tu PC). */
function clave() {
  if (process.env.VITE_GOOGLE_PLACES_API_KEY) return process.env.VITE_GOOGLE_PLACES_API_KEY;
  const env = path.join(raizApp, '.env.local');
  if (!existsSync(env)) return '';
  const linea = readFileSync(env, 'utf8').split(/\r?\n/).find((l) => l.startsWith('VITE_GOOGLE_PLACES_API_KEY='));
  return linea ? linea.slice(linea.indexOf('=') + 1).trim() : '';
}

/** Todos los place_id de data/enriquecido/lugares.json. */
function placeIds() {
  const lugares = JSON.parse(readFileSync(path.resolve(raizApp, config.enriquecido.directorio, 'lugares.json'), 'utf8'));
  const ids = Object.values(lugares.restaurantes ?? {}).flatMap((r) => (Array.isArray(r?.placeIds) ? r.placeIds : []));
  return [...new Set(ids.filter((id) => typeof id === 'string' && /^[A-Za-z0-9_-]{10,}$/.test(id)))];
}

/** Archivo válido y vigente (o null). */
function leer(texto) {
  try {
    const g = JSON.parse(texto);
    if (typeof g?.t !== 'number' || typeof g.puntos !== 'object' || !g.puntos) return null;
    if (Date.now() - g.t > C.diasVigencia * DIA_MS) return null;
    return g;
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

async function pedir(ids, k) {
  const puntos = {};
  let fallidos = 0;
  let siguiente = 0;
  let ultimoError = '';
  const trabajador = async () => {
    while (siguiente < ids.length) {
      const id = ids[siguiente++];
      try {
        const r = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(id)}`, {
          // La clave está restringida por sitio: se identifica como el sitio publicado.
          headers: { 'X-Goog-Api-Key': k, 'X-Goog-FieldMask': 'location', Referer: C.referer },
          signal: AbortSignal.timeout(15_000),
        });
        if (!r.ok) {
          fallidos++;
          ultimoError = `HTTP ${r.status}`;
          continue;
        }
        const j = await r.json();
        const lat = j.location?.latitude;
        const lng = j.location?.longitude;
        if (typeof lat === 'number' && typeof lng === 'number') puntos[id] = [lat, lng];
        else fallidos++;
      } catch (e) {
        fallidos++;
        ultimoError = String(e?.message ?? e);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(C.concurrencia, ids.length) }, trabajador));
  return { puntos, fallidos, ultimoError };
}

const ids = placeIds();
let actual = existsSync(salida) ? leer(readFileSync(salida, 'utf8')) : null;
if (!actual && !process.env.CI) actual = await desdeSitio();
const base = actual ?? { t: Date.now(), puntos: {} };
// Solo los locales que siguen mapeados.
const puntos = Object.fromEntries(Object.entries(base.puntos).filter(([id]) => ids.includes(id)));
const faltan = ids.filter((id) => !puntos[id]);

if (faltan.length) {
  const k = clave();
  if (!k) {
    console.log(`Coordenadas: faltan ${faltan.length} y no hay clave de Google (VITE_GOOGLE_PLACES_API_KEY).`);
  } else {
    const r = await pedir(faltan, k);
    Object.assign(puntos, r.puntos);
    console.log(`Coordenadas: ${Object.keys(r.puntos).length} pedidas a Google, ${r.fallidos} sin respuesta${r.ultimoError ? ` (${r.ultimoError})` : ''}.`);
  }
}

// El plazo corre desde la tanda más antigua: si se reutilizó un archivo, conserva su fecha.
const t = actual && Object.keys(puntos).length ? base.t : Date.now();
writeFileSync(salida, JSON.stringify({ t, puntos }));
console.log(`Coordenadas: ${Object.keys(puntos).length} de ${ids.length} locales en ${path.relative(raizApp, salida)} (desde ${new Date(t).toISOString().slice(0, 10)}).`);
