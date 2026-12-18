// =============================================================
// Importación: toma los lotes JSON que guardó el navegador en
// data/descarga y los ordena en:
//   - data/catalogo-completo.json   (catálogo tal como lo publica el BCP)
//   - data/raw/<ficha>.html         (sección de detalle de cada ficha)
//   - data/raw/_estado-fichas.json  (estado HTTP de cada ficha)
// Si una ficha aparece en varios lotes, prevalece la versión válida más reciente.
//
// Uso (desde la carpeta scraper):  npm run importar
// =============================================================

import fs from 'node:fs/promises';
import path from 'node:path';
import { CONFIG } from './config.js';
import { nombreArchivoCrudo } from './detalle.js';

async function main() {
  const archivos = (await fs.readdir(CONFIG.carpetaDescarga)).filter((f) => CONFIG.patronLotes.test(f)).sort();
  if (!archivos.length) throw new Error(`No hay lotes en ${CONFIG.carpetaDescarga}`);

  let catalogo = null;
  const fichas = new Map(); // ruta -> { status, ok, html, fecha }

  for (const archivo of archivos) {
    const lote = JSON.parse(await fs.readFile(path.join(CONFIG.carpetaDescarga, archivo), 'utf8'));
    if (Array.isArray(lote.catalogo)) catalogo = lote.catalogo;
    for (const f of lote.fichas || []) {
      const previa = fichas.get(f.ruta);
      const nueva = { status: f.status, ok: Boolean(f.ok), html: f.html || null, fecha: lote.descargadoEn };
      // Una ficha válida nunca se reemplaza por una fallida; entre iguales gana la más reciente.
      if (!previa || (nueva.ok && !previa.ok) || (nueva.ok === previa.ok && nueva.fecha >= previa.fecha)) fichas.set(f.ruta, nueva);
    }
  }
  if (!catalogo) throw new Error('Ningún lote trae el catálogo.');

  await fs.mkdir(CONFIG.carpetaHtmlCrudo, { recursive: true });
  await fs.writeFile(path.join(CONFIG.carpetaDatos, CONFIG.archivoCatalogoCrudo), JSON.stringify(catalogo, null, 2), 'utf8');

  const estado = {};
  for (const [ruta, f] of fichas) {
    estado[ruta] = { status: f.status, ok: f.ok, descargadoEn: f.fecha };
    if (f.ok && f.html) await fs.writeFile(path.join(CONFIG.carpetaHtmlCrudo, nombreArchivoCrudo(ruta)), f.html, 'utf8');
  }
  await fs.writeFile(path.join(CONFIG.carpetaHtmlCrudo, CONFIG.archivoEstadoFichas), JSON.stringify(estado, null, 2), 'utf8');

  const ok = [...fichas.values()].filter((f) => f.ok).length;
  console.log(`Lotes: ${archivos.length}. Catálogo: ${catalogo.length}. Fichas: ${fichas.size} (válidas ${ok}, fallidas ${fichas.size - ok}).`);
}

main().catch((e) => { console.error('Error:', e.message); process.exit(1); });
