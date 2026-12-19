// Vuelca las selecciones (lote/<slug>/seleccion.json) al índice de la app
// data/enriquecido/fotos-elegidas.json, con la clave de restaurante de lugares.json.
// Conserva las entradas existentes de restaurantes que no están en el lote.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
const [, , lote, raizFotos, raizRepo] = process.argv;
const norm = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[´'`’]/g, '').replace(/\s+/g, ' ').trim();
const soloAlfa = (t) => norm(t).replace(/[^a-z0-9]/g, '');
const archivoIndice = path.join(raizRepo, 'data/enriquecido/fotos-elegidas.json');
const indice = JSON.parse(readFileSync(archivoIndice, 'utf8'));
const claves = Object.keys(JSON.parse(readFileSync(path.join(raizRepo, 'data/enriquecido/lugares.json'), 'utf8')).restaurantes);
const carpetas = readdirSync(raizFotos, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
const slug = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
let n = 0;
const sinClave = [];
for (const carpeta of carpetas) {
  const sel = path.join(lote, slug(carpeta), 'seleccion.json');
  if (!existsSync(sel)) continue;
  const fotos = JSON.parse(readFileSync(sel, 'utf8'));
  const clave = claves.find((k) => soloAlfa(k) === soloAlfa(carpeta));
  if (!clave) {
    sinClave.push(carpeta);
    continue;
  }
  // Sin fotos que cumplan (p. ej. solo había promocionales): se quita la entrada anterior.
  if (!fotos.length) {
    delete indice.restaurantes[clave];
    continue;
  }
  indice.restaurantes[clave] = {
    carpeta,
    fotos: fotos.map((f) => ({ archivo: f.archivo.replace(/\\/g, '/'), tipo: f.tipo, descripcion: f.descripcion })),
  };
  n++;
}
writeFileSync(archivoIndice, JSON.stringify(indice, null, 2) + '\n');
console.log(`${n} restaurantes al índice · total en el índice: ${Object.keys(indice.restaurantes).length}`);
if (sinClave.length) console.log('Sin clave:', sinClave);
