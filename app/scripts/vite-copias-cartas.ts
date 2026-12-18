/**
 * Plugin de Vite para las copias locales de las cartas.
 *
 * 1. Sirve los archivos de data/enriquecido/cartas/archivos en `ruta` (desarrollo y
 *    `vite preview`). Solo PDF, JPG, PNG y WEBP; nunca HTML ni SVG. La ruta pedida se
 *    resuelve dentro de la carpeta de copias (no se puede salir de ella).
 * 2. Solo en desarrollo: POST `${ruta}/actualizar` con `{ "clave": "..." }` ejecuta
 *    `scripts/cartas-descargar.mjs --clave <clave>` para el botón "Actualizar copia" de la
 *    ficha. Exige el mismo origen (evita que otra página lo dispare) y un JSON válido;
 *    corre de a una actualización por vez.
 *
 * Las copias no se incluyen en el build: dónde publicarlas se decide al desplegar.
 */
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, statSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import type { Connect, Plugin } from 'vite';

interface Opciones {
  raizApp: string;
  /** Carpeta de las copias. */
  directorio: string;
  /** Ruta pública, p. ej. /copias-cartas */
  ruta: string;
}

const TIPOS: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

const responder = (res: ServerResponse, estado: number, cuerpo: unknown) => {
  res.statusCode = estado;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(cuerpo));
};

function leerCuerpo(req: IncomingMessage, maximo = 2_000): Promise<string> {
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

export function copiasCartas({ raizApp, directorio, ruta }: Opciones): Plugin {
  const base = path.resolve(directorio);
  let ocupado = false;

  /** GET /copias-cartas/<carpeta>/<archivo>.<ext> */
  const servir: Connect.NextHandleFunction = (req, res, siguiente) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return siguiente();
    const url = new URL(req.url ?? '/', 'http://local');
    if (!url.pathname.startsWith(`${ruta}/`)) return siguiente();
    let relativo: string;
    try {
      relativo = decodeURIComponent(url.pathname.slice(ruta.length + 1));
    } catch {
      return responder(res, 400, { error: 'ruta inválida' });
    }
    const archivo = path.resolve(base, relativo);
    const tipo = TIPOS[path.extname(archivo).toLowerCase()];
    if (!archivo.startsWith(base + path.sep) || !tipo || !existsSync(archivo) || !statSync(archivo).isFile()) {
      return responder(res, 404, { error: 'copia no encontrada' });
    }
    res.setHeader('Content-Type', tipo);
    res.setHeader('Content-Length', statSync(archivo).size);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', 'inline');
    res.setHeader('Cache-Control', 'no-cache');
    if (req.method === 'HEAD') return res.end();
    createReadStream(archivo).pipe(res);
  };

  /** POST /copias-cartas/actualizar  { clave } */
  const actualizar: Connect.NextHandleFunction = async (req, res, siguiente) => {
    if (req.method !== 'POST' || req.url !== `${ruta}/actualizar`) return siguiente();
    const origen = req.headers.origin;
    if (!origen || new URL(origen).host !== req.headers.host) return responder(res, 403, { error: 'origen no permitido' });
    if (!(req.headers['content-type'] ?? '').startsWith('application/json')) return responder(res, 415, { error: 'se espera JSON' });
    if (ocupado) return responder(res, 409, { error: 'ya hay una actualización en curso' });
    let clave: unknown;
    try {
      clave = (JSON.parse(await leerCuerpo(req)) as { clave?: unknown }).clave;
    } catch {
      return responder(res, 400, { error: 'JSON inválido' });
    }
    if (typeof clave !== 'string' || !clave.trim() || clave.length > 120) return responder(res, 400, { error: 'clave inválida' });

    ocupado = true;
    // Argumentos como lista (sin shell): la clave no se interpreta como comando.
    const proceso = spawn(process.execPath, [path.join(raizApp, 'scripts/cartas-descargar.mjs'), '--clave', clave], {
      cwd: raizApp,
      windowsHide: true,
    });
    let salida = '';
    proceso.stdout.on('data', (d: Buffer) => (salida += d));
    proceso.stderr.on('data', (d: Buffer) => (salida += d));
    proceso.on('close', (codigo) => {
      ocupado = false;
      const lineas = salida.trim().split(/\r?\n/).filter(Boolean);
      responder(res, codigo === 0 ? 200 : 500, { ok: codigo === 0, resumen: lineas.at(-1) ?? '', detalle: lineas.slice(-6) });
    });
  };

  return {
    name: 'qore-copias-cartas',
    configureServer(servidor) {
      servidor.middlewares.use(actualizar);
      servidor.middlewares.use(servir);
    },
    configurePreviewServer(servidor) {
      servidor.middlewares.use(servir);
    },
  };
}
