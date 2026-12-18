// =============================================================
// Detalle: analiza la ficha pública de cada beneficio (sección HTML
// guardada en data/raw) y extrae sus textos tal como los publica
// el BCP: comercio, descuento, vigencia, consideraciones y
// recomendaciones/condiciones.
// =============================================================

import fs from 'node:fs/promises';
import path from 'node:path';
import { parse } from 'node-html-parser';
import { CONFIG } from './config.js';

// Selectores CSS de la ficha del BCP (centralizados para mantenerlos en un solo lugar).
const SEL = {
  ficha: '.bcp-beneficio-ficha-producto-qore',
  comercio: '.bcp-comercio',
  porcentaje: '.bcp-porcentaje',
  vigencia: '.bcp-descripcion-vigencia',
  consideraciones: '.bcp-consideraciones .bcp-descripcion-detalle',
  recomendaciones: '.bcp-recomendaciones .bcp-descripcion-detalle',
  exclusivo: '.bcp-exclusivo',
  bloquesTexto: 'p, li, h3, h4',
};

/** Limpia espacios repetidos y espacios no separables. */
export const limpiar = (t = '') => String(t).replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();

/** Nombre de archivo seguro para el HTML de una ficha. */
export const nombreArchivoCrudo = (ruta) => ruta.replace(/^\/+/, '').replace(/[^\w.-]+/g, '_') + '.html';

/**
 * Extrae los bloques de texto (párrafos y viñetas) de un contenedor.
 * Si no hay bloques, devuelve el texto completo como un solo bloque.
 */
function bloquesDe(nodo) {
  if (!nodo) return [];
  const bloques = nodo.querySelectorAll(SEL.bloquesTexto).map((n) => limpiar(n.text)).filter(Boolean);
  return bloques.length ? bloques : [limpiar(nodo.text)].filter(Boolean);
}

/**
 * Analiza el HTML de una ficha.
 * @param {string} html sección de la ficha
 * @param {string} url URL pública de la ficha (para trazabilidad)
 */
export function analizarFicha(html, url) {
  const raiz = parse(html);
  const ficha = raiz.querySelector(SEL.ficha) || raiz;
  const comercio = limpiar(ficha.querySelector(SEL.comercio)?.text);
  if (!comercio) return { url, ok: false, error: 'La página no contiene la ficha del beneficio.' };
  return {
    url,
    ok: true,
    comercio,
    descuentoTexto: limpiar(ficha.querySelector(SEL.porcentaje)?.text),
    vigenciaTexto: limpiar(ficha.querySelector(SEL.vigencia)?.text),
    etiquetaExclusivo: limpiar(ficha.querySelector(SEL.exclusivo)?.text) || null,
    consideraciones: bloquesDe(ficha.querySelector(SEL.consideraciones)),
    recomendaciones: bloquesDe(ficha.querySelector(SEL.recomendaciones)),
  };
}

/** Carga (una sola vez) el estado HTTP de las fichas descargadas. */
let estadoCache;
async function estadoFichas() {
  if (!estadoCache) {
    try { estadoCache = JSON.parse(await fs.readFile(path.join(CONFIG.carpetaHtmlCrudo, CONFIG.archivoEstadoFichas), 'utf8')); }
    catch { estadoCache = {}; }
  }
  return estadoCache;
}

/**
 * Lee de data/raw la ficha ya descargada y la analiza.
 * @param {string} rutaFicha ruta relativa, p. ej. "/qore/beneficios/352-gastrobar"
 */
export async function leerFicha(rutaFicha) {
  const url = CONFIG.urlBase + rutaFicha;
  const estado = (await estadoFichas())[rutaFicha];
  if (estado && !estado.ok) {
    const motivo = estado.status === 404
      ? 'El BCP no publica esta ficha: su enlace da "Página no encontrada" (404) incluso desde el propio sitio.'
      : `La ficha no se pudo descargar (estado HTTP ${estado.status}).`;
    return { url, ok: false, status: estado.status, error: motivo };
  }
  try {
    const html = await fs.readFile(path.join(CONFIG.carpetaHtmlCrudo, nombreArchivoCrudo(rutaFicha)), 'utf8');
    return analizarFicha(html, url);
  } catch {
    return { url, ok: false, error: 'La ficha no fue descargada (falta en data/raw).' };
  }
}
