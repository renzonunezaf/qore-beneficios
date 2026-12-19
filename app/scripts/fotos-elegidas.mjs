/**
 * Prepara las fotos elegidas a mano para la app.
 *
 *   npm run fotos:elegidas                 → todos los restaurantes del índice
 *   npm run fotos:elegidas -- "<clave>"    → solo ese restaurante
 *
 * Lee data/enriquecido/fotos-elegidas.json, toma cada foto de
 * <origen>/<carpeta>/<archivo> (el primero de fotosElegidas.origenes que tenga esa carpeta;
 * `archivo` puede incluir la subcarpeta del local), la optimiza (WebP, ancho máximo, sin
 * metadatos) en public/fotos-elegidas/<carpeta-normalizada>/NN.webp y escribe su `ruta` en
 * el índice. Las fotos de un restaurante que ya no estén en su lista se dejan de usar (los
 * archivos sobrantes se informan; no se borran).
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raizApp = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(readFileSync(path.join(raizApp, 'proyecto.config.json'), 'utf8'));
const E = config.enriquecido;
const C = E.fotosElegidas;
const archivoIndice = path.resolve(raizApp, E.directorio, C.indice);
const indice = JSON.parse(readFileSync(archivoIndice, 'utf8'));
const soloClave = process.argv[2];

const TIPOS = new Set(['exterior', 'interior', 'plato', 'bebida']);
/** Primera carpeta de origen que tenga la carpeta del restaurante. */
const origenDe = (carpeta) => C.origenes.find((o) => existsSync(path.join(o, carpeta))) ?? C.origenes[0];
/** "Chifa Lung Fung" → "chifa-lung-fung". */
const carpetaWeb = (t) =>
  t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const trabajos = [];
const errores = [];
for (const [clave, r] of Object.entries(indice.restaurantes)) {
  if (soloClave && clave !== soloClave) continue;
  if (!r.carpeta || !Array.isArray(r.fotos)) {
    errores.push(`${clave}: falta "carpeta" o "fotos"`);
    continue;
  }
  const web = carpetaWeb(r.carpeta);
  const raiz = origenDe(r.carpeta);
  r.fotos.forEach((f, i) => {
    const origen = path.join(raiz, r.carpeta, f.archivo);
    if (!TIPOS.has(f.tipo)) return errores.push(`${clave} / ${f.archivo}: tipo inválido "${f.tipo}"`);
    if (!existsSync(origen)) return errores.push(`${clave} / ${f.archivo}: no existe ${origen}`);
    const nombre = `${String(i + 1).padStart(2, '0')}.webp`;
    f.ruta = `${C.rutaPublica}/${web}/${nombre}`;
    trabajos.push({ origen, destino: path.join(raizApp, C.destinoPublico, web, nombre), foto: f });
  });
}

if (trabajos.length) {
  const temporal = path.join(mkdtempSync(path.join(tmpdir(), 'qore-fotos-')), 'trabajos.json');
  writeFileSync(
    temporal,
    JSON.stringify({ ancho: C.anchoMaximo, calidad: C.calidadWebp, fotos: trabajos.map(({ origen, destino }) => ({ origen, destino })) }),
  );
  const proceso = spawnSync(C.python, ['-I', path.join(raizApp, 'scripts/lib/optimizar-fotos.py'), temporal], {
    encoding: 'utf8',
    windowsHide: true,
  });
  if (proceso.status !== 0) {
    console.error(proceso.stderr);
    process.exit(1);
  }
  let total = 0;
  for (const linea of proceso.stdout.trim().split(/\r?\n/).filter(Boolean)) {
    const res = JSON.parse(linea);
    const t = trabajos.find((x) => path.resolve(x.destino) === path.resolve(res.destino));
    if (res.error) {
      errores.push(`${res.destino}: ${res.error}`);
      if (t) delete t.foto.ruta;
      continue;
    }
    total += res.bytes;
    console.log(`✓ ${path.relative(raizApp, res.destino)}  ${res.ancho}x${res.alto}  ${Math.round(res.bytes / 1024)} KB`);
  }
  console.log(`\n${trabajos.length} fotos · ${(total / 1024 / 1024).toFixed(1)} MB en total`);
}

writeFileSync(archivoIndice, JSON.stringify(indice, null, 2) + '\n');

// Archivos sobrantes de selecciones anteriores (no se borran: se informan).
const usados = new Set(Object.values(indice.restaurantes).flatMap((r) => (r.fotos ?? []).map((f) => f.ruta)));
const base = path.join(raizApp, C.destinoPublico);
if (existsSync(base)) {
  for (const carpeta of readdirSync(base)) {
    for (const archivo of readdirSync(path.join(base, carpeta))) {
      const ruta = `${C.rutaPublica}/${carpeta}/${archivo}`;
      if (!usados.has(ruta)) console.log(`Sobrante (no se usa): public/${ruta}`);
    }
  }
}

if (errores.length) {
  console.error(`\nErrores:\n- ${errores.join('\n- ')}`);
  process.exit(1);
}
