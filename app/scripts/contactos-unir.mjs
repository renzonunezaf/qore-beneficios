/**
 * Une la investigación de carta y contactos en un solo archivo.
 *
 *   npm run contactos:unir
 *
 * Lee data/enriquecido/contactos/resultado-*.json (los posteriores prevalecen), valida cada
 * entrada con scripts/lib/validar-contactos.mjs y escribe data/enriquecido/contactos.json,
 * conservando lo ya investigado. Luego aplica los ajustes revisados a mano
 * (contactos/ajustes.json). Informa los problemas; los datos inválidos no se incluyen.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validarEntrada } from './lib/validar-contactos.mjs';

const raizApp = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(readFileSync(path.join(raizApp, 'proyecto.config.json'), 'utf8'));
const E = config.enriquecido;
const dirEnriquecido = path.resolve(raizApp, E.directorio);
const archivoContactos = path.join(dirEnriquecido, E.contactos);
const dirTrabajo = path.join(dirEnriquecido, E.trabajoContactos);

const leer = (archivo) => JSON.parse(readFileSync(archivo, 'utf8'));
const archivosDe = (patron) => readdirSync(dirTrabajo).filter((n) => patron.test(n)).sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));

/** Claves conocidas: las de los archivos de pendientes. */
const pendientes = new Map();
for (const f of archivosDe(/^pendientes-\d+\.json$/)) {
  for (const r of leer(path.join(dirTrabajo, f)).restaurantes) pendientes.set(r.clave, r);
}

const existente = existsSync(archivoContactos) ? leer(archivoContactos) : { restaurantes: {} };
const restaurantes = { ...existente.restaurantes };
const problemas = [];
let agregados = 0;

for (const f of archivosDe(/^resultado-\d+\.json$/)) {
  let datos;
  try {
    datos = leer(path.join(dirTrabajo, f));
  } catch (e) {
    problemas.push(`${f}: JSON inválido (${e.message})`);
    continue;
  }
  for (const r of datos.restaurantes ?? []) {
    const id = `${f} → ${r.comercio ?? r.clave}`;
    const pendiente = pendientes.get(r.clave);
    if (!pendiente) {
      problemas.push(`${id}: clave desconocida "${r.clave}"`);
      continue;
    }
    const { entrada, problemas: p } = validarEntrada(r, pendiente.comercio);
    p.forEach((x) => problemas.push(`${id}: ${x}`));
    if (!entrada) {
      problemas.push(`${id}: sin datos útiles, no se incluye`);
      continue;
    }
    restaurantes[r.clave] = entrada;
    agregados++;
  }
}

/*
 * Ajustes revisados a mano: { "<clave>": { campos a reemplazar (ya validados), "motivo": "..." } }.
 * Prevalecen sobre la investigación.
 */
const archivoAjustes = path.join(dirTrabajo, 'ajustes.json');
if (existsSync(archivoAjustes)) {
  for (const [clave, cambios] of Object.entries(leer(archivoAjustes))) {
    if (clave.startsWith('$')) continue;
    const { motivo, ...resto } = cambios;
    const base = restaurantes[clave] ?? { comercio: pendientes.get(clave)?.comercio ?? clave };
    const { entrada, problemas: p } = validarEntrada({ ...base, ...resto }, base.comercio);
    p.forEach((x) => problemas.push(`ajustes → ${clave}: ${x}`));
    if (entrada) restaurantes[clave] = { ...entrada, notas: [entrada.notas, motivo].filter(Boolean).join(' ') || null };
    console.log(`Ajuste aplicado: ${base.comercio}`);
  }
}

const salida = {
  generadoEn: new Date().toISOString(),
  metodo:
    'Investigación en internet por agentes de IA, solo con fuentes del propio restaurante (sitio oficial, redes, sistema de reservas o pedidos) y la ficha del BCP. Cada dato enlaza su fuente.',
  restaurantes: Object.fromEntries(Object.entries(restaurantes).sort(([a], [b]) => a.localeCompare(b))),
};
writeFileSync(archivoContactos, JSON.stringify(salida, null, 2) + '\n');

const todos = Object.values(restaurantes);
const contar = (fn) => todos.filter(fn).length;
console.log(`Agregados/actualizados: ${agregados}. Total con datos: ${todos.length} de ${pendientes.size} investigados.`);
console.log(
  [
    `con sitio web: ${contar((r) => r.sitioWeb)}`,
    `con carta: ${contar((r) => r.carta)} (oficial ${contar((r) => r.carta?.oficial)}, descargable ${contar((r) => ['pdf', 'pagina', 'imagen'].includes(r.carta?.tipo))})`,
    `con WhatsApp: ${contar((r) => r.telefonos.some((t) => t.whatsapp))}`,
    `con sedes: ${contar((r) => r.sedesLima.length)}`,
  ].join(' · '),
);
const faltantes = [...pendientes.keys()].filter((k) => !restaurantes[k]);
if (faltantes.length) console.log(`Sin datos (${faltantes.length}):`, faltantes.join(', '));
if (problemas.length) {
  console.log(`\nProblemas (${problemas.length}):`);
  problemas.forEach((p) => console.log(' -', p));
}
