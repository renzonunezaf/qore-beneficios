/**
 * Enlaces externos y reglas de números de contacto.
 */

export const ENLACES = {
  /** Búsqueda en Google Maps (API de URLs de Maps, no requiere clave). */
  mapsBusqueda: 'https://www.google.com/maps/search/?api=1&query=',
  /** Búsqueda web en Google. */
  busquedaWeb: 'https://www.google.com/search?q=',
  /** Chat de WhatsApp por número internacional sin "+". */
  whatsapp: 'https://wa.me/',
  /** País que se agrega a las búsquedas para evitar homónimos en otros países. */
  pais: 'Perú',
  /** Palabras que se agregan para encontrar la carta. */
  palabrasCarta: 'carta menú',
} as const;

/** Números de Perú: celulares de 9 dígitos que empiezan en 9 y fijos con código de ciudad. */
export const TELEFONOS = {
  codigoPais: '51',
  /** Código de Lima para fijos escritos como "(01) 4753404". */
  codigoLima: '1',
} as const;

/** Endpoint propio (Worker de Cloudflare) que consulta Google Places. */
export const API = {
  lugares: '/api/lugares',
} as const;
