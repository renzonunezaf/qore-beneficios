/// <reference types="vite/client" />

/**
 * Alias del dataset (ver vite.config.ts). Se declara como `unknown` a propósito:
 * el contenido se valida en `lib/datos.ts` antes de usarse con sus tipos.
 */
declare module '@datos-beneficios' {
  const datos: unknown;
  export default datos;
}
