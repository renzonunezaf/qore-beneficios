/**
 * Lista los restaurantes con sitio web oficial que aún no tienen fotos investigadas.
 *
 *   npm run fotos:pendientes            → un archivo
 *   npm run fotos:pendientes -- 5       → repartidos en 5 partes
 *
 * Escribe data/enriquecido/fotos/pendientes-N.json con el sitio oficial (de contactos.json),
 * las sedes de Lima y la descripción de cocina, para que los agentes busquen fotos de
 * exterior, interior y platos en el sitio del propio restaurante.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raizApp = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(readFileSync(path.join(raizApp, 'proyecto.config.json'), 'utf8'));
const E = config.enriquecido;
const dir = path.resolve(raizApp, E.directorio);
const leer = (f) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null);

const contactos = leer(path.join(dir, E.contactos))?.restaurantes ?? {};
const cocinas = leer(path.join(dir, E.cocinas))?.restaurantes ?? {};
const hechas = leer(path.join(dir, E.fotos))?.restaurantes ?? {};
const dirTrabajo = path.join(dir, E.trabajoFotos);

const pendientes = Object.entries(contactos)
  .filter(([clave, c]) => c.sitioWeb && !hechas[clave])
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([clave, c]) => ({
    clave,
    comercio: c.comercio,
    sitioWeb: c.sitioWeb.url,
    sedesLima: c.sedesLima.map((s) => [s.nombre, s.direccion].filter(Boolean).join(' — ')),
    cocina: cocinas[clave]?.descripcionBreve ?? null,
  }));

const partes = Math.max(1, Number(process.argv[2]) || 1);
mkdirSync(dirTrabajo, { recursive: true });
const tamano = Math.ceil(pendientes.length / partes);
for (let i = 0; i < partes; i++) {
  const lote = pendientes.slice(i * tamano, (i + 1) * tamano);
  const destino = path.join(dirTrabajo, `pendientes-${i + 1}.json`);
  writeFileSync(destino, JSON.stringify({ restaurantes: lote }, null, 2) + '\n');
  console.log(`${destino}: ${lote.length} restaurantes`);
}
console.log(`Pendientes: ${pendientes.length} (ya investigados: ${Object.keys(hechas).length}).`);
