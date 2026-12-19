/**
 * Plugin de Vite (solo `npm run dev`): POST `ruta` guarda el mapeo de locales en Google.
 *
 * El mapeo lo hace la app en el navegador (src/dev/mapearLugares.ts), porque la clave de
 * Google solo acepta consultas desde localhost y el sitio publicado. Este plugin recibe el
 * resultado y lo escribe en data/enriquecido/lugares.json.
 *
 * Exige el mismo origen y JSON, y guarda solo `place_id` válidos (nada más de Google).
 * Con `{ "parcial": true }` agrega o reemplaza restaurantes sin borrar los demás.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Connect, Plugin } from 'vite';

interface Opciones {
  archivo: string;
  ruta: string;
}

const PLACE_ID = /^[A-Za-z0-9_-]{10,300}$/;

const responder = (res: ServerResponse, estado: number, cuerpo: unknown) => {
  res.statusCode = estado;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(cuerpo));
};

function leerCuerpo(req: IncomingMessage, maximo = 2_000_000): Promise<string> {
  return new Promise((resolver, rechazar) => {
    let datos = '';
    req.on('data', (parte: Buffer) => {
      datos += parte;
      if (datos.length > maximo) rechazar(new Error('cuerpo demasiado grande'));
    });
    req.on('end', () => resolver(datos));
    req.on('error', rechazar);
  });
}

type Mapeo = Record<string, { placeIds: string[] }>;

/** Se queda solo con claves de texto y listas de place_id válidos. */
function limpiar(v: unknown): Mapeo {
  const salida: Mapeo = {};
  if (typeof v !== 'object' || v === null) return salida;
  for (const [clave, r] of Object.entries(v as Record<string, unknown>)) {
    const ids = (r as { placeIds?: unknown })?.placeIds;
    if (clave.length > 120 || !Array.isArray(ids)) continue;
    salida[clave] = { placeIds: [...new Set(ids.filter((x): x is string => typeof x === 'string' && PLACE_ID.test(x)))] };
  }
  return salida;
}

export function guardarLugares({ archivo, ruta }: Opciones): Plugin {
  const guardar: Connect.NextHandleFunction = async (req, res, siguiente) => {
    if (req.method !== 'POST' || req.url !== ruta) return siguiente();
    const origen = req.headers.origin;
    if (!origen || new URL(origen).host !== req.headers.host) return responder(res, 403, { error: 'origen no permitido' });
    if (!(req.headers['content-type'] ?? '').startsWith('application/json')) return responder(res, 415, { error: 'se espera JSON' });
    let cuerpo: { restaurantes?: unknown; parcial?: unknown };
    try {
      cuerpo = JSON.parse(await leerCuerpo(req));
    } catch {
      return responder(res, 400, { error: 'JSON inválido' });
    }
    const nuevos = limpiar(cuerpo.restaurantes);
    const previos = cuerpo.parcial === true && existsSync(archivo) ? limpiar(JSON.parse(readFileSync(archivo, 'utf8')).restaurantes) : {};
    const restaurantes = Object.fromEntries(
      Object.entries({ ...previos, ...nuevos }).sort(([a], [b]) => a.localeCompare(b)),
    );
    const datos = {
      $comentario: 'Locales de cada restaurante en Google Maps: solo place_id (Google permite guardarlos sin límite; el resto de su contenido no).',
      generadoEn: new Date().toISOString(),
      restaurantes,
    };
    writeFileSync(archivo, JSON.stringify(datos, null, 2) + '\n');
    responder(res, 200, { ok: true, restaurantes: Object.keys(restaurantes).length });
  };

  return {
    name: 'qore-guardar-lugares',
    apply: 'serve',
    configureServer(servidor) {
      servidor.middlewares.use(guardar);
    },
  };
}
