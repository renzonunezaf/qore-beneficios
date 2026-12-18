/**
 * Configuración de Vite y Vitest.
 *
 * El dataset NO se copia dentro de la app: el alias `@datos-beneficios` apunta
 * directamente al JSON que genera el procesador (ruta definida en proyecto.config.json).
 * En modo desarrollo Vite vigila ese archivo y recarga la app cuando cambia.
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cloudflare } from '@cloudflare/vite-plugin';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const raizApp = path.dirname(fileURLToPath(import.meta.url));

interface ConfigProyecto {
  datos: { directorio: string; archivo: string };
  enriquecido: { directorio: string; cocinas: string };
  servidor: { puerto: number; abrirNavegador: boolean };
}

const proyecto = JSON.parse(
  readFileSync(path.join(raizApp, 'proyecto.config.json'), 'utf8'),
) as ConfigProyecto;

const directorioDatos = path.resolve(raizApp, proyecto.datos.directorio);
const archivoDatos = path.join(directorioDatos, proyecto.datos.archivo);
const directorioEnriquecido = path.resolve(raizApp, proyecto.enriquecido.directorio);
// Si aún no se investigaron los estilos de cocina, se usa un archivo vacío.
const archivoCocinasInvestigadas = path.join(directorioEnriquecido, proyecto.enriquecido.cocinas);
const archivoCocinas = existsSync(archivoCocinasInvestigadas)
  ? archivoCocinasInvestigadas
  : path.join(raizApp, 'src/config/cocinas-vacio.json');

/** Vitest no necesita el entorno de Workers (y no debe arrancarlo). */
const enPruebas = Boolean(process.env.VITEST);

export default defineConfig({
  // cloudflare(): ejecuta worker/index.ts (API /api/*) dentro de `vite dev` y prepara el despliegue.
  plugins: [react(), ...(enPruebas ? [] : [cloudflare()])],
  resolve: {
    alias: [
      // Alias exacto: `import datos from '@datos-beneficios'` → JSON del procesador.
      { find: /^@datos-beneficios$/, replacement: archivoDatos },
      // Estilos de cocina investigados (datos agregados por la app, no del BCP).
      { find: /^@datos-cocinas$/, replacement: archivoCocinas },
      { find: /^@\//, replacement: `${path.join(raizApp, 'src')}/` },
    ],
  },
  server: {
    port: proyecto.servidor.puerto,
    open: proyecto.servidor.abrirNavegador,
    // Permite servir el JSON que vive fuera de app/.
    fs: { allow: [raizApp, directorioDatos, directorioEnriquecido] },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
