/**
 * Textos de la pantalla de listado que no son de filtros.
 */

export const TEXTOS_LISTADO = {
  region: 'Beneficios',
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
