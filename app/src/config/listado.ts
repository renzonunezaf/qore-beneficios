/**
 * Textos de la pantalla de listado que no son de filtros.
 */

/**
 * Rendimiento del listado (pensado para celulares).
 * - La búsqueda filtra al instante; la URL se actualiza recién cuando se deja de escribir.
 * - Se dibujan pocas tarjetas al entrar y el resto por tandas al acercarse al final.
 */
export const RENDIMIENTO_LISTADO = {
  esperaUrlBusquedaMs: 400,
  tarjetasIniciales: 18,
  filasIniciales: 40,
  /** Cuántas se agregan en cada tanda. */
  tanda: 24,
  /** Margen antes del final de la lista para pedir la siguiente tanda. */
  margenTanda: '1200px',
} as const;

export const TEXTOS_LISTADO = {
  region: 'Beneficios',
  /** Botón de ubicación de la tarjeta y ventana con los locales. */
  ubicacion: {
    abrir: (n: number) => (n === 1 ? 'Ver el local' : `Ver los ${n} locales`),
    titulo: (comercio: string) => `Locales de ${comercio}`,
    ayuda: 'Toca un local para abrirlo en Google Maps.',
    abrirEnMaps: 'abrir en Google Maps',
    tambienEn: 'También en',
  },
  /** Accesos directos de la tarjeta (carta y WhatsApp investigados). */
  accesos: {
    carta: 'Carta',
    cartaNoOficial: 'Carta no oficial (publicada en una app de delivery)',
    whatsapp: 'WhatsApp',
    whatsappAyuda: 'Escribir al restaurante por WhatsApp',
  },
  conteo: (n: number, total: number) => ({ n, resto: `de ${total} ${total === 1 ? 'beneficio' : 'beneficios'}` }),
  borrarBusqueda: 'Borrar búsqueda',
  columnas: {
    comparar: 'Comparar, favorito y uso',
    comercio: 'Comercio',
    descuento: 'Descuento',
    tope: 'Tope',
    ahorro: 'Ahorro',
    modalidad: 'Modalidad',
    vigencia: 'Vigencia',
    dia: 'Día elegido',
    avisos: 'Avisos',
  },
  vista: 'Vista',
  nivelParcial: {
    titulo: (nivel: number) => `Vista parcial para el nivel ${nivel}`,
    texto: (niveles: string, nivel: number) =>
      `El dataset solo incluye completos los niveles ${niveles}. Aquí ves los beneficios del nivel ${nivel} que también son de esos niveles.`,
  },
} as const;
