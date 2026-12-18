/**
 * Configuración de Cloudflare (Worker + archivos estáticos).
 *
 * - El Worker (`worker/index.ts`) atiende solo `/api/*`; el resto lo sirve Cloudflare
 *   directamente desde el build de la app.
 * - Secreto opcional: GOOGLE_PLACES_API_KEY.
 *     · En local: archivo app/.dev.vars (ver .dev.vars.example; no se sube a git).
 *     · En producción: `npx wrangler secret put GOOGLE_PLACES_API_KEY`.
 *   Sin la clave, la app funciona igual y muestra enlaces a Google Maps.
 */
import { defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'qore-beneficios',
    compatibilityDate: '2026-12-01',
    entrypoint: './worker/index.ts',
    observability: {
      enabled: true,
    },
    // Variables que recibe el Worker. Los secretos solo se declaran aquí: su valor viene
    // de .dev.vars (local) o de `wrangler secret put` (producción), nunca del código.
    env: {
      GOOGLE_PLACES_API_KEY: { type: 'secret' },
    },
    assets: {
      // App de una sola página: cualquier ruta desconocida devuelve index.html.
      notFoundHandling: 'single-page-application',
      runWorkerFirst: ['/api/*'],
    },
  },
});
