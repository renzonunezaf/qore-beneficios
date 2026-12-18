// =============================================================
// Procesamiento: catálogo -> filtro -> fichas -> normalización
// -> exportación. Trabaja sobre lo que dejó `npm run importar`.
//
// Uso (desde la carpeta scraper):  npm run procesar
// =============================================================

import fs from 'node:fs/promises';
import path from 'node:path';
import { CONFIG } from './config.js';
import { filtrarCatalogo } from './catalogo.js';
import { leerFicha } from './detalle.js';
import { construirRegistro } from './normalizar.js';
import { exportar } from './exportar.js';

async function main() {
  // 1. Catálogo completo importado.
  const rutaCatalogo = path.join(CONFIG.carpetaDatos, CONFIG.archivoCatalogoCrudo);
  const catalogo = JSON.parse(await fs.readFile(rutaCatalogo, 'utf8'));

  // Fecha de descarga: la del lote más reciente.
  const lotes = (await fs.readdir(CONFIG.carpetaDescarga)).filter((f) => CONFIG.patronLotes.test(f));
  const fechas = await Promise.all(lotes.map(async (f) => JSON.parse(await fs.readFile(path.join(CONFIG.carpetaDescarga, f), 'utf8')).descargadoEn));
  const descargadoEn = fechas.filter(Boolean).sort().pop() || new Date().toISOString();
  // Fecha (Lima, UTC-5) con la que se evalúa si cada beneficio sigue vigente.
  const fechaReferencia = new Date(new Date(descargadoEn).getTime() - 5 * 3600 * 1000).toISOString().slice(0, 10);

  // 2. Filtro: categorías y niveles configurados.
  const seleccion = filtrarCatalogo(catalogo);

  // 3. Fichas de detalle (desde data/raw).
  const fichas = await Promise.all(seleccion.map((b) => leerFicha(b.enlacebox)));

  // 4. Normalización y orden (mayor descuento primero, luego nombre).
  const registros = seleccion.map((b, i) => construirRegistro(b, fichas[i], fechaReferencia))
    .sort((a, b) => (b.descuento.valor ?? -1) - (a.descuento.valor ?? -1) || a.comercio.localeCompare(b.comercio, 'es'));

  // 5. Exportación con metadatos de trazabilidad.
  const sinFicha = registros.filter((r) => !r.fichaPublicada);
  const meta = {
    fuente: CONFIG.urlBase + '/qore/beneficios',
    catalogoUrl: CONFIG.urlBase + CONFIG.rutaCatalogo,
    descargadoEn,
    fechaReferenciaVigencia: fechaReferencia,
    procesadoEn: new Date().toISOString(),
    filtros: { categorias: CONFIG.categorias, niveles: CONFIG.niveles },
    totalCatalogo: catalogo.length,
    totalEnAlcance: registros.length,
    conFichaPublicada: registros.length - sinFicha.length,
    conAlertas: registros.filter((r) => r.alertas.length).length,
    sinFichaPublicada: sinFicha.map((r) => ({ comercio: r.comercio, url: r.urlFicha, nota: r.notaFicha })),
    notas: [
      'Los campos derivados (modalidad, tope, medio de pago, fechas excluidas) se interpretan del texto de condiciones; el texto original está en "condiciones".',
      'Booleanos tri-estado: true = el texto lo permite o lo exige; false = lo excluye o no lo menciona; null = no hay condiciones publicadas o el texto no lo indica (modalidad).',
      'El sitio público del BCP no publica direcciones de locales; "ciudades" viene del catálogo y las restricciones de local están en "restricciones.locales".',
      'Algunos enlaces del propio sitio del BCP dan 404; esos beneficios solo tienen los datos del catálogo (ver "sinFichaPublicada").',
    ],
  };
  const rutas = await exportar(registros, meta);
  console.log(`En alcance: ${registros.length}. Con ficha: ${meta.conFichaPublicada}. Sin ficha: ${sinFicha.length}.`);
  console.log(`JSON: ${rutas.json}`);
  console.log(`CSV:  ${rutas.csv}`);
}

main().catch((e) => { console.error('Error:', e); process.exit(1); });
