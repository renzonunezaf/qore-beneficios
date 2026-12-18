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
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { copiasCartas } from './scripts/vite-copias-cartas.ts';

const raizApp = path.dirname(fileURLToPath(import.meta.url));

interface ConfigProyecto {
  datos: { directorio: string; archivo: string };
  enriquecido: {
    directorio: string;
    cocinas: string;
    contactos: string;
    cartas: { archivos: string; indice: string; rutaServidor: string };
  };
  publicacion: { base: string };
  servidor: { puerto: number; abrirNavegador: boolean };
}

const proyecto = JSON.parse(
  readFileSync(path.join(raizApp, 'proyecto.config.json'), 'utf8'),
) as ConfigProyecto;

const directorioDatos = path.resolve(raizApp, proyecto.datos.directorio);
const archivoDatos = path.join(directorioDatos, proyecto.datos.archivo);
const E = proyecto.enriquecido;
const directorioEnriquecido = path.resolve(raizApp, E.directorio);

/**
 * Datos agregados por la app (no del BCP). Si aún no existen, se usa un respaldo vacío.
 * Se resuelve al arrancar: tras crear el archivo por primera vez hay que reiniciar `npm run dev`.
 */
const enriquecido = (archivo: string, respaldo: string) => {
  const ruta = path.join(directorioEnriquecido, archivo);
  return existsSync(ruta) ? ruta : path.join(raizApp, 'src/config', respaldo);
};

export default defineConfig(({ command, isPreview }) => ({
  // GitHub Pages sirve la app bajo /<repositorio>/ (build y `vite preview`); en desarrollo, la raíz.
  base: command === 'build' || isPreview ? proyecto.publicacion.base : '/',
  plugins: [
    react(),
    // Sirve las copias locales de las cartas (y permite actualizarlas desde la ficha en desarrollo).
    copiasCartas({
      raizApp,
      directorio: path.join(directorioEnriquecido, E.cartas.archivos),
      ruta: E.cartas.rutaServidor,
    }),
    // GitHub Pages no conoce las rutas de la app (/beneficio/…): responde con 404.html,
    // que es una copia de index.html, y la app abre la ruta pedida.
    {
      name: 'qore-404-github-pages',
      apply: 'build',
      enforce: 'post',
      generateBundle(_, bundle) {
        const indice = bundle['index.html'];
        if (indice?.type === 'asset') this.emitFile({ type: 'asset', fileName: '404.html', source: indice.source });
      },
    },
  ],
  resolve: {
    alias: [
      // Alias exacto: `import datos from '@datos-beneficios'` → JSON del procesador.
      { find: /^@datos-beneficios$/, replacement: archivoDatos },
      // Estilos de cocina, carta y contactos investigados (datos agregados por la app).
      { find: /^@datos-cocinas$/, replacement: enriquecido(E.cocinas, 'cocinas-vacio.json') },
      { find: /^@datos-contactos$/, replacement: enriquecido(E.contactos, 'contactos-vacio.json') },
      { find: /^@datos-cartas$/, replacement: enriquecido(E.cartas.indice, 'cartas-vacio.json') },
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
    // .mjs: pruebas de la lógica de los scripts (scripts/lib), que son JavaScript.
    include: ['tests/**/*.test.ts', 'tests/**/*.test.mjs'],
    environment: 'node',
  },
}));
