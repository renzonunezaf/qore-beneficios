/**
 * Lista los restaurantes (de las ciudades configuradas) sin carta/contactos investigados.
 *
 *   npm run contactos:pendientes            → un archivo
 *   npm run contactos:pendientes -- 5       → repartidos en 5 partes
 *
 * Escribe data/enriquecido/contactos/pendientes-N.json con el contexto de cada restaurante:
 * nombre, ciudades, contacto publicado por el BCP y lo que ya se sabe de la investigación de
 * cocina (descripción y fuentes), que ayuda a encontrar el sitio oficial.
 * Omite los comercios que la investigación marcó como "no es restaurante".
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raizApp = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(readFileSync(path.join(raizApp, 'proyecto.config.json'), 'utf8'));
const E = config.enriquecido;
const dirEnriquecido = path.resolve(raizApp, E.directorio);
const archivoDatos = path.resolve(raizApp, config.datos.directorio, config.datos.archivo);
const archivoCocinas = path.join(dirEnriquecido, E.cocinas);
const archivoContactos = path.join(dirEnriquecido, E.contactos);
const dirTrabajo = path.join(dirEnriquecido, E.trabajoContactos);

/** Igual que claveRestaurante en src/lib/cocina.ts. */
const clave = (t) =>
  t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim().replace(/[´’‘`]/g, "'");

const { beneficios } = JSON.parse(readFileSync(archivoDatos, 'utf8'));
const cocinas = existsSync(archivoCocinas) ? JSON.parse(readFileSync(archivoCocinas, 'utf8')).restaurantes : {};
const hechos = existsSync(archivoContactos) ? JSON.parse(readFileSync(archivoContactos, 'utf8')).restaurantes : {};

const porClave = new Map();
for (const b of beneficios) {
  if (!b.ciudades.some((c) => E.ciudadesContactos.includes(c))) continue;
  const k = clave(b.comercio);
  if (hechos[k] || cocinas[k]?.esRestaurante === false) continue;
  const r = porClave.get(k) ?? { clave: k, comercio: b.comercio, ciudades: new Set(), contactoBcp: new Set(), fichasBcp: new Set() };
  b.ciudades.forEach((c) => r.ciudades.add(c));
  b.contacto.forEach((c) => r.contactoBcp.add(c));
  r.fichasBcp.add(b.urlFicha);
  porClave.set(k, r);
}

const pendientes = [...porClave.values()]
  .sort((a, b) => a.clave.localeCompare(b.clave))
  .map((r) => ({
    clave: r.clave,
    comercio: r.comercio,
    ciudades: [...r.ciudades],
    contactoBcp: [...r.contactoBcp],
    fichasBcp: [...r.fichasBcp],
    cocina: cocinas[r.clave]
      ? { descripcionBreve: cocinas[r.clave].descripcionBreve, fuentes: cocinas[r.clave].fuentes, notas: cocinas[r.clave].notas }
      : null,
  }));

const partes = Math.max(1, Number(process.argv[2]) || 1);
mkdirSync(dirTrabajo, { recursive: true });
const tamano = Math.ceil(pendientes.length / partes);
for (let i = 0; i < partes; i++) {
  const lote = pendientes.slice(i * tamano, (i + 1) * tamano);
  const destino = path.join(dirTrabajo, `pendientes-${i + 1}.json`);
  writeFileSync(destino, JSON.stringify({ ciudades: E.ciudadesContactos, restaurantes: lote }, null, 2) + '\n');
  console.log(`${destino}: ${lote.length} restaurantes`);
}
console.log(`Pendientes: ${pendientes.length} (ya investigados: ${Object.keys(hechos).length}).`);
