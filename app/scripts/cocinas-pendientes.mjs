/**
 * Lista los restaurantes que aún no tienen estilo de cocina investigado.
 *
 *   npm run cocinas:pendientes            → todos los pendientes en un archivo
 *   npm run cocinas:pendientes -- 4       → repartidos en 4 partes (para investigar en paralelo)
 *
 * Lee el dataset del BCP y data/enriquecido/cocinas.json (si existe) y escribe
 * data/enriquecido/cocinas/pendientes-N.json con el contexto de cada restaurante y la
 * lista de estilos válidos (tomada de src/config/cocinas.ts).
 *
 * La clave de cada restaurante es su nombre normalizado (sin tildes, minúsculas, espacios
 * simples): la misma que usa la app (lib/cocina.ts → claveRestaurante).
 */
import { mkdirSync, readFileSync, existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raizApp = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(readFileSync(path.join(raizApp, 'proyecto.config.json'), 'utf8'));
const dirDatos = path.resolve(raizApp, config.datos.directorio);
const archivoDatos = path.join(dirDatos, config.datos.archivo);
const archivoCocinas = path.resolve(raizApp, config.enriquecido.directorio, config.enriquecido.cocinas);
const dirTrabajo = path.resolve(raizApp, config.enriquecido.directorio, config.enriquecido.trabajoCocinas);

/** Igual que claveRestaurante en src/lib/cocina.ts (sin tildes, minúsculas, apóstrofos unificados). */
const normalizar = (t) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[´’‘`]/g, "'");

/** Estilos válidos leídos de la configuración de la app (id, etiqueta y descripción). */
function leerEstilos() {
  const fuente = readFileSync(path.join(raizApp, 'src/config/cocinas.ts'), 'utf8');
  const re = /id: '([^']+)',\s*etiqueta: '([^']+)',\s*descripcion:\s*'([^']+)'/g;
  return [...fuente.matchAll(re)].map(([, id, etiqueta, descripcion]) => ({ id, etiqueta, descripcion }));
}

const { beneficios } = JSON.parse(readFileSync(archivoDatos, 'utf8'));
const investigadas = existsSync(archivoCocinas) ? JSON.parse(readFileSync(archivoCocinas, 'utf8')).restaurantes : {};

const porClave = new Map();
for (const b of beneficios) {
  const clave = normalizar(b.comercio);
  if (investigadas[clave]) continue;
  const r = porClave.get(clave) ?? { clave, comercio: b.comercio, ciudades: new Set(), descripciones: new Set(), fichas: new Set() };
  b.ciudades.forEach((c) => r.ciudades.add(c));
  if (b.descripcion) r.descripciones.add(b.descripcion);
  r.fichas.add(b.urlFicha);
  porClave.set(clave, r);
}

const pendientes = [...porClave.values()]
  .sort((a, b) => a.clave.localeCompare(b.clave))
  .map((r) => ({
    clave: r.clave,
    comercio: r.comercio,
    ciudades: [...r.ciudades],
    descripcionBcp: [...r.descripciones][0] ?? null,
    fichasBcp: [...r.fichas],
  }));

const partes = Math.max(1, Number(process.argv[2]) || 1);
mkdirSync(dirTrabajo, { recursive: true });
const estilos = leerEstilos();
const tamano = Math.ceil(pendientes.length / partes);
for (let i = 0; i < partes; i++) {
  const lote = pendientes.slice(i * tamano, (i + 1) * tamano);
  const destino = path.join(dirTrabajo, `pendientes-${i + 1}.json`);
  writeFileSync(destino, JSON.stringify({ estilos, restaurantes: lote }, null, 2) + '\n');
  console.log(`${destino}: ${lote.length} restaurantes`);
}
console.log(`Pendientes: ${pendientes.length} (ya investigados: ${Object.keys(investigadas).length}). Estilos: ${estilos.length}.`);
