/**
 * Copias locales de las cartas oficiales, con detección de cambios.
 *
 *   npm run cartas:descargar                  → copia las cartas que aún no tienen copia (o fallaron)
 *   npm run cartas:descargar -- --todas       → vuelve a revisar todas y guarda las que cambiaron
 *   npm run cartas:descargar -- --clave "señor limon"   → solo ese restaurante
 *
 * Lee la carta de cada restaurante en data/enriquecido/contactos.json y:
 *  - PDF o imagen: la descarga tal cual (solo PDF, JPG, PNG o WEBP, comprobado por su
 *    contenido, no por la extensión; nunca HTML ni SVG, que podrían ejecutar código).
 *  - Página web: la guarda como PDF con un navegador sin interfaz (scripts/lib/pagina-a-pdf.py).
 *  - Instagram o delivery: no se copian (requieren sesión o sus términos lo impiden).
 *
 * Huella: sha256 del archivo (PDF/imagen) o del texto visible (página). Si no cambió, solo
 * se actualiza la fecha de verificación; si cambió, se guarda una versión nueva y se
 * conservan las anteriores (no se borra nada).
 *
 * Índice: data/enriquecido/cartas/indice.json (va a git). Los archivos viven en
 * data/enriquecido/cartas/archivos/ (fuera de git por su tamaño).
 */
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raizApp = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(readFileSync(path.join(raizApp, 'proyecto.config.json'), 'utf8'));
const E = config.enriquecido;
const C = E.cartas;
const dirEnriquecido = path.resolve(raizApp, E.directorio);
const archivoContactos = path.join(dirEnriquecido, E.contactos);
const dirArchivos = path.join(dirEnriquecido, C.archivos);
const archivoIndice = path.join(dirEnriquecido, C.indice);
const scriptPagina = path.join(raizApp, 'scripts/lib/pagina-a-pdf.py');
const dirTemporal = path.join(dirEnriquecido, C.directorio, '.temporal');

const BYTES_MAXIMOS = C.tamanoMaximoMb * 1024 * 1024;
const AGENTE = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) QoreBeneficios/1.0 (copia personal de cartas)';

/** Formato por los primeros bytes del archivo (no por la extensión ni el content-type). */
function formatoPorContenido(buf) {
  if (buf.subarray(0, 5).toString('latin1') === '%PDF-') return 'pdf';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') return 'webp';
  return null;
}

/** Carpeta segura para cada restaurante: solo letras, números y guiones. */
const carpeta = (clave) =>
  clave.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'sin-nombre';

const sha256 = (datos) => createHash('sha256').update(datos).digest('hex');
const hoy = () => new Date().toISOString().slice(0, 10);

/**
 * Enlaces de "ver archivo" de Google Drive → su enlace público de descarga directa
 * (mismo archivo, sin la página del visor).
 */
function urlDescarga(url) {
  const drive = url.match(/^https:\/\/drive\.google\.com\/file\/d\/([\w-]+)/);
  return drive ? `https://drive.google.com/uc?export=download&id=${drive[1]}` : url;
}

/** Descarga directa (PDF o imagen). Devuelve { buf, formato } o { html: true } si es una página. */
async function descargarArchivo(url) {
  const r = await fetch(urlDescarga(url), {
    redirect: 'follow',
    headers: { 'User-Agent': AGENTE, Accept: 'application/pdf,image/*;q=0.9,*/*;q=0.5' },
    signal: AbortSignal.timeout(C.tiempoMaximoSegundos * 1000),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const largo = Number(r.headers.get('content-length') ?? 0);
  if (largo > BYTES_MAXIMOS) throw new Error(`pesa más de ${C.tamanoMaximoMb} MB`);
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length > BYTES_MAXIMOS) throw new Error(`pesa más de ${C.tamanoMaximoMb} MB`);
  const formato = formatoPorContenido(buf);
  if (formato) return { buf, formato };
  if ((r.headers.get('content-type') ?? '').includes('text/html')) return { html: true };
  throw new Error(`formato no admitido (${r.headers.get('content-type') ?? 'desconocido'})`);
}

/** Página web → PDF con Playwright (Python). Devuelve { archivoTemporal, huella }. */
function paginaAPdf(url, destinoTemporal) {
  return new Promise((resolver, rechazar) => {
    const proceso = spawn(C.python, [scriptPagina, url, destinoTemporal, C.navegador], { windowsHide: true });
    let salida = '';
    proceso.stdout.on('data', (d) => (salida += d));
    proceso.stderr.on('data', () => {});
    const limite = setTimeout(() => proceso.kill(), (C.tiempoMaximoSegundos + 30) * 1000);
    proceso.on('error', (e) => {
      clearTimeout(limite);
      rechazar(e);
    });
    proceso.on('close', () => {
      clearTimeout(limite);
      try {
        const r = JSON.parse(salida.trim().split('\n').pop());
        if (!r.ok) return rechazar(new Error(r.error));
        if (r.caracteres < 40 && !r.imagenes)
          return rechazar(new Error('la página no tiene contenido legible (¿requiere sesión o bloquea robots?)'));
        resolver({ huella: r.huellaTexto });
      } catch {
        rechazar(new Error('no se pudo guardar la página'));
      }
    });
  });
}

/** Procesa un restaurante y devuelve su entrada de índice actualizada. */
async function procesar(clave, carta, previa) {
  const base = {
    url: carta.url,
    tipo: carta.tipo,
    versiones: previa?.versiones ?? [],
    verificadaEn: new Date().toISOString(),
    cambioDetectadoEn: previa?.cambioDetectadoEn ?? null,
    estado: 'ok',
    error: null,
  };
  if (!C.tiposDescargables.includes(carta.tipo)) return { ...base, estado: 'no-descargable' };

  const dir = path.join(dirArchivos, carpeta(clave));
  mkdirSync(dir, { recursive: true });
  mkdirSync(dirTemporal, { recursive: true });
  // Nombre fijo por restaurante: se sobrescribe en cada revisión (no se acumulan temporales).
  const temporal = path.join(dirTemporal, `${carpeta(clave)}.pdf`);

  let formato;
  let huella;
  let buf = null;
  const directo = carta.tipo === 'pagina' ? { html: true } : await descargarArchivo(carta.url);
  if (directo.html) {
    ({ huella } = await paginaAPdf(carta.url, temporal));
    formato = 'pdf';
  } else {
    ({ buf, formato } = directo);
    huella = sha256(buf);
  }

  const ultima = base.versiones.at(-1);
  if (ultima?.huella === huella && existsSync(path.join(dirArchivos, ultima.archivo))) {
    return base; // Sin cambios: solo se actualiza la fecha de verificación.
  }

  const relativo = `${carpeta(clave)}/${hoy()}-${huella.slice(0, 8)}.${formato}`;
  const destino = path.join(dirArchivos, relativo);
  if (buf) writeFileSync(destino, buf);
  else copyFileSync(temporal, destino);
  const bytes = statSync(destino).size;
  if (bytes > BYTES_MAXIMOS) throw new Error(`la copia pesa más de ${C.tamanoMaximoMb} MB`);
  return {
    ...base,
    versiones: [...base.versiones, { archivo: relativo, formato, bytes, huella, descargadaEn: new Date().toISOString() }],
    cambioDetectadoEn: ultima ? new Date().toISOString() : base.cambioDetectadoEn,
  };
}

// ---------------------------------------------------------------------------------------

const args = process.argv.slice(2);
const todas = args.includes('--todas');
const soloClave = args.includes('--clave') ? args[args.indexOf('--clave') + 1] : null;

if (!existsSync(archivoContactos)) {
  console.log('Aún no hay data/enriquecido/contactos.json: ejecuta primero npm run contactos:unir.');
  process.exit(1);
}
const { restaurantes } = JSON.parse(readFileSync(archivoContactos, 'utf8'));
const indice = existsSync(archivoIndice) ? JSON.parse(readFileSync(archivoIndice, 'utf8')) : { cartas: {} };

const tareas = Object.entries(restaurantes)
  .filter(([, r]) => r.carta)
  .filter(([clave]) => !soloClave || clave === soloClave)
  .filter(([clave, r]) => {
    if (todas || soloClave) return true;
    const previa = indice.cartas[clave];
    // Sin copia, con error o con una URL de carta distinta a la copiada.
    return !previa || previa.estado === 'error' || previa.url !== r.carta.url;
  });

if (soloClave && !tareas.length) {
  console.log(`No hay carta registrada para "${soloClave}".`);
  process.exit(1);
}
console.log(`Cartas a revisar: ${tareas.length}${todas ? ' (todas)' : ''}.`);

const resumen = { nuevas: 0, cambiadas: 0, iguales: 0, noDescargables: 0, errores: [] };
const guardarIndice = () => {
  indice.actualizadoEn = new Date().toISOString();
  indice.cartas = Object.fromEntries(Object.entries(indice.cartas).sort(([a], [b]) => a.localeCompare(b)));
  mkdirSync(path.dirname(archivoIndice), { recursive: true });
  writeFileSync(archivoIndice, JSON.stringify(indice, null, 2) + '\n');
};

let siguiente = 0;
async function trabajador() {
  while (siguiente < tareas.length) {
    const [clave, r] = tareas[siguiente++];
    const previa = indice.cartas[clave];
    try {
      const entrada = await procesar(clave, r.carta, previa);
      const antes = previa?.versiones?.length ?? 0;
      const despues = entrada.versiones.length;
      if (entrada.estado === 'no-descargable') resumen.noDescargables++;
      else if (despues > antes) antes ? resumen.cambiadas++ : resumen.nuevas++;
      else resumen.iguales++;
      const marca = entrada.estado === 'no-descargable' ? '·' : despues > antes ? (antes ? '↻' : '✓') : '=';
      console.log(`${marca} ${r.comercio} (${r.carta.tipo})`);
      indice.cartas[clave] = entrada;
    } catch (e) {
      resumen.errores.push(`${r.comercio}: ${e.message}`);
      console.log(`✗ ${r.comercio}: ${e.message}`);
      indice.cartas[clave] = {
        ...(previa ?? { versiones: [], cambioDetectadoEn: null }),
        url: r.carta.url,
        tipo: r.carta.tipo,
        verificadaEn: new Date().toISOString(),
        estado: 'error',
        error: e.message,
      };
    }
    guardarIndice();
  }
}
await Promise.all(Array.from({ length: C.concurrencia }, trabajador));
guardarIndice();

console.log(
  `\nNuevas: ${resumen.nuevas} · cambiadas: ${resumen.cambiadas} · sin cambios: ${resumen.iguales} · solo enlace: ${resumen.noDescargables} · errores: ${resumen.errores.length}`,
);
