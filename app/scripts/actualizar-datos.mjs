/**
 * Actualiza el dataset ejecutando el procesador existente (no lo modifica).
 *
 *   npm run actualizar-datos
 *
 * 1. Instala las dependencias del procesador si aún no existen (solo la primera vez).
 * 2. Ejecuta `npm run <script>` del procesador (por defecto `todo`, ver proyecto.config.json).
 * 3. Informa si el JSON cambió. Si `npm run dev` está corriendo, Vite detecta el cambio
 *    y recarga la app automáticamente.
 *
 * Importante: el procesador trabaja con los lotes ya descargados en data/descarga/.
 * La descarga desde el sitio del BCP se hace a mano en el navegador (ver README del proyecto).
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raizApp = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(readFileSync(path.join(raizApp, 'proyecto.config.json'), 'utf8'));
const dirProcesador = path.resolve(raizApp, config.procesador.directorio);
const archivoDatos = path.resolve(raizApp, config.datos.directorio, config.datos.archivo);

/** Ejecuta npm en el directorio del procesador mostrando su salida. */
function npm(args) {
  console.log(`\n> npm ${args.join(' ')}  (en ${dirProcesador})`);
  // shell: true para que Windows encuentre npm.cmd; los argumentos vienen de la configuración, no del usuario.
  const r = spawnSync(`npm ${args.join(' ')}`, { cwd: dirProcesador, stdio: 'inherit', shell: true });
  if (r.status !== 0) {
    console.error(`\nEl procesador terminó con error (código ${r.status ?? 'desconocido'}). El dataset no se actualizó.`);
    process.exit(r.status ?? 1);
  }
}

if (!existsSync(dirProcesador)) {
  console.error(`No se encontró el procesador en ${dirProcesador}. Revisa proyecto.config.json.`);
  process.exit(1);
}

const antes = existsSync(archivoDatos) ? statSync(archivoDatos).mtimeMs : 0;

if (!existsSync(path.join(dirProcesador, 'node_modules'))) npm(['install']);
npm(['run', config.procesador.script]);

const despues = existsSync(archivoDatos) ? statSync(archivoDatos).mtimeMs : 0;
if (despues > antes) {
  const { meta } = JSON.parse(readFileSync(archivoDatos, 'utf8'));
  console.log(`\nDataset actualizado: ${meta.totalEnAlcance} beneficios (procesado ${meta.procesadoEn}).`);
  console.log('Si la app está abierta con "npm run dev", se recargará sola. Si no, ejecútala con: npm run dev');
} else {
  console.warn('\nEl procesador terminó, pero el archivo de datos no cambió.');
}
