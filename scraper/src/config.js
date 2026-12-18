// =============================================================
// Configuración central del procesador de beneficios Qore (BCP).
// Todo valor ajustable vive aquí; ningún otro módulo usa literales.
// =============================================================

import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Carpeta raíz del proyecto (dos niveles arriba de este archivo: scraper/src -> raíz).
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export const CONFIG = {
  // --- Origen de datos (sitio público del BCP) ---
  urlBase: 'https://www.viabcp.com',
  rutaCatalogo: '/wcm/connect/resources/data/beneficios-tc/beneficios-qore.json?rendermode=json',

  // --- Filtros del alcance pedido ---
  categorias: ['Restaurantes'],   // solo restaurantes
  niveles: [2, 3, 4],             // un beneficio entra si aplica a al menos uno de estos niveles

  // --- Carpetas y archivos ---
  carpetaDatos: path.join(RAIZ, 'data'),
  carpetaDescarga: path.join(RAIZ, 'data', 'descarga'),   // lotes JSON que guarda el navegador
  patronLotes: /^qore-beneficios-parte-.*\.json$/i,
  carpetaHtmlCrudo: path.join(RAIZ, 'data', 'raw'),       // una ficha HTML por beneficio
  archivoEstadoFichas: '_estado-fichas.json',             // estado HTTP de cada ficha (200, 404...)
  archivoCatalogoCrudo: 'catalogo-completo.json',
  archivoJson: 'beneficios-restaurantes.json',
  archivoCsv: 'beneficios-restaurantes.csv',
};
