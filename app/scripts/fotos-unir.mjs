/**
 * Une las fotos del local investigadas en data/enriquecido/fotos.json.
 *
 *   npm run fotos:unir                 → valida y une resultado-*.json, comprobando cada enlace
 *   npm run fotos:unir -- --sin-red    → sin comprobar los enlaces (más rápido)
 *
 * Valida origen (sitio oficial o su servicio de imágenes; nunca Google, redes, delivery),
 * tipo (exterior, interior, plato) y que cada URL responda con una imagen. Las fotos no se
 * copian: la app las muestra enlazadas.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { responde, validarEntradaFotos } from './lib/validar-fotos.mjs';

const raizApp = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(readFileSync(path.join(raizApp, 'proyecto.config.json'), 'utf8'));
const E = config.enriquecido;
const dir = path.resolve(raizApp, E.directorio);
const archivo = path.join(dir, E.fotos);
const dirTrabajo = path.join(dir, E.trabajoFotos);
const conRed = !process.argv.includes('--sin-red');

const leer = (f) => JSON.parse(readFileSync(f, 'utf8'));
const archivos = (re) => readdirSync(dirTrabajo).filter((n) => re.test(n)).sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));

const pendientes = new Map();
for (const f of archivos(/^pendientes-\d+\.json$/)) for (const r of leer(path.join(dirTrabajo, f)).restaurantes) pendientes.set(r.clave, r);

const restaurantes = existsSync(archivo) ? { ...leer(archivo).restaurantes } : {};
const problemas = [];
let sinVerificar = 0;

for (const f of archivos(/^resultado-\d+\.json$/)) {
  let datos;
  try {
    datos = leer(path.join(dirTrabajo, f));
  } catch (e) {
    problemas.push(`${f}: JSON inválido (${e.message})`);
    continue;
  }
  for (const r of datos.restaurantes ?? []) {
    const p = pendientes.get(r.clave);
    if (!p) {
      problemas.push(`${f} → ${r.comercio}: clave desconocida "${r.clave}"`);
      continue;
    }
    const { entrada, problemas: q } = validarEntradaFotos(r, p.comercio, p.sitioWeb);
    q.forEach((x) => problemas.push(`${p.comercio}: ${x}`));
    if (conRed) {
      const verificadas = [];
      for (const foto of entrada.fotos) {
        const v = await responde(foto.url);
        if (v.ok) verificadas.push(foto);
        else problemas.push(`${p.comercio}: enlace que no responde como imagen (${v.motivo}): ${foto.url}`);
        if (v.sinVerificar) sinVerificar++;
      }
      entrada.fotos = verificadas;
    }
    restaurantes[r.clave] = entrada;
    process.stdout.write('.');
  }
}

writeFileSync(
  archivo,
  JSON.stringify(
    {
      generadoEn: new Date().toISOString(),
      metodo:
        'Fotos del sitio web oficial de cada restaurante, encontradas y clasificadas (exterior, interior, plato) por agentes de IA. Se muestran enlazadas, no se copian.',
      restaurantes: Object.fromEntries(Object.entries(restaurantes).sort(([a], [b]) => a.localeCompare(b))),
    },
    null,
    2,
  ) + '\n',
);

const todos = Object.values(restaurantes);
const fotos = todos.flatMap((r) => r.fotos);
const porTipo = Object.fromEntries(['exterior', 'interior', 'plato'].map((t) => [t, fotos.filter((f) => f.tipo === t).length]));
console.log(`\nRestaurantes con fotos: ${todos.filter((r) => r.fotos.length).length} de ${todos.length} · fotos: ${fotos.length}`, porTipo);
if (sinVerificar) console.log(`Conservadas sin verificar (el sitio bloquea programas, 403): ${sinVerificar}`);
if (problemas.length) {
  console.log(`\nProblemas (${problemas.length}):`);
  problemas.forEach((p) => console.log(' -', p));
}
