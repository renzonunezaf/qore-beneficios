/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Clave de Google Places API (New): app/.env.local en tu PC, secreto del repositorio al publicar. */
  readonly VITE_GOOGLE_PLACES_API_KEY?: string;
  /** "1" para permitir consultas a Google en npm run dev (por defecto, no). */
  readonly VITE_GOOGLE_EN_DESARROLLO?: string;
}

/**
 * Alias del dataset (ver vite.config.ts). Se declara como `unknown` a propósito:
 * el contenido se valida en `lib/datos.ts` antes de usarse con sus tipos.
 */
declare module '@datos-beneficios' {
  const datos: unknown;
  export default datos;
}

/** Estilos de cocina investigados (ver vite.config.ts); se valida en lib/datos.ts. */
declare module '@datos-cocinas' {
  const datos: unknown;
  export default datos;
}

/** Descuentos confirmados por nivel; se valida en lib/descuentosPorNivel.ts. */
declare module '@datos-por-nivel' {
  const datos: unknown;
  export default datos;
}

/** Carta y contactos investigados; se valida en lib/contactosInvestigados.ts. */
declare module '@datos-contactos' {
  const datos: unknown;
  export default datos;
}

/** Fotos del local (enlaces al sitio oficial); se valida en lib/fotosLocal.ts. */
declare module '@datos-fotos' {
  const datos: unknown;
  export default datos;
}

/** Fotos elegidas a mano (rutas a WebP en public/); se valida en lib/fotosLocal.ts. */
declare module '@datos-fotos-elegidas' {
  const datos: unknown;
  export default datos;
}

/** Fotos por local publicadas en Cloud Storage; se valida en lib/fotosPorLocal.ts. */
declare module '@datos-fotos-locales' {
  const datos: unknown;
  export default datos;
}

/** Locales mapeados en Google (solo place_id); se valida en lib/lugaresMapeados.ts. */
declare module '@datos-lugares' {
  const datos: unknown;
  export default datos;
}

/** Índice de copias locales de cartas; se valida en lib/contactosInvestigados.ts. */
declare module '@datos-cartas' {
  const datos: unknown;
  export default datos;
}
