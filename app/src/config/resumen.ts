/**
 * Configuración y textos de la pantalla Resumen.
 */

/** Rangos del histograma de descuentos porcentuales: [desde, hasta) en %. */
export const RANGOS_PORCENTAJE: ReadonlyArray<{ desde: number; hasta: number; etiqueta: string }> = [
  { desde: 0, hasta: 20, etiqueta: 'Menos de 20%' },
  { desde: 20, hasta: 30, etiqueta: '20–29%' },
  { desde: 30, hasta: 40, etiqueta: '30–39%' },
  { desde: 40, hasta: 50, etiqueta: '40–49%' },
  { desde: 50, hasta: 60, etiqueta: '50–59%' },
  { desde: 60, hasta: 101, etiqueta: '60% o más' },
];

/** Cuántos nombres de comercio mostrar por fecha de vencimiento antes de resumir. */
export const MAX_NOMBRES_POR_FECHA = 8;

export const TEXTOS_RESUMEN = {
  titulo: 'Resumen',
  subtitulo: (nivel: string, alcance: string) => `${nivel} · ${alcance}`,
  todosLosNiveles: 'Todos los niveles',
  nivel: (n: number) => `Nivel ${n}`,
  alcance: {
    vigentes: 'Vigentes hoy',
    todos: 'Todos',
  },
  kpis: {
    beneficios: 'Beneficios',
    maximo: 'Mayor descuento',
    mediana: 'Descuento típico (mediana)',
    proximos: (dias: number) => `Vencen en ${dias} días o menos`,
    conAlertas: 'Con alertas de datos',
  },
  ciudades: {
    titulo: 'Beneficios por ciudad',
    ayuda: 'Un beneficio puede valer en varias ciudades. Toca una barra para verlos.',
  },
  cocina: {
    titulo: 'Beneficios por estilo de cocina',
    ayuda: 'Estilo sugerido o corregido por ti. Toca una barra para verlos.',
  },
  descuentos: {
    titulo: 'Distribución de descuentos porcentuales',
    ayuda: 'Cantidad de beneficios por rango de porcentaje. Toca una columna para verlos.',
    noPorcentuales: 'Además, sin porcentaje',
  },
  vencimientos: {
    titulo: 'Próximos a vencer',
    ayuda: (dias: number) => `Beneficios vigentes que vencen en los próximos ${dias} días, agrupados por fecha.`,
    vacio: (dias: number) => `Ningún beneficio vence en los próximos ${dias} días.`,
    hoy: 'Vence hoy',
    quedan: (n: number) => `${n} ${n === 1 ? 'día' : 'días'}`,
    yMas: (n: number) => `y ${n} más`,
    verTodos: 'Ver en el listado',
  },
  datos: {
    titulo: 'Sobre los datos',
    fuente: 'Fuente',
    fuenteTexto: 'Sitio público de beneficios Qore del BCP',
    alcance: 'Alcance',
    alcanceTexto: (niveles: string, categorias: string) => `${categorias} · niveles ${niveles}`,
    descargado: 'Descargado',
    procesado: 'Procesado',
    fichas: 'Fichas publicadas',
    fichasTexto: (con: number, total: number) => `${con} de ${total}`,
    renovacion: 'Próxima renovación del BCP',
    notas: (n: number) => `Notas del procesador (${n})`,
  },
  tabla: {
    ver: 'Ver como tabla',
    categoria: 'Categoría',
    cantidad: 'Beneficios',
  },
  tooltip: (n: number) => `${n} ${n === 1 ? 'beneficio' : 'beneficios'}`,
} as const;
