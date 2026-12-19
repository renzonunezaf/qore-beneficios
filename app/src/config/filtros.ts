/**
 * Opciones, textos y valores por defecto de filtros y orden.
 */
import type { CampoOrden, DireccionOrden, FiltroFicha, FiltroMarca, FiltroUso, Filtros } from '@/types/filtros';
import type { FiltroTriEstado } from '@/lib/triEstado';
import { UMBRALES } from './app';

/** Filtros sin restricciones (salvo "solo vigentes", activo por defecto). */
export const FILTROS_INICIALES: Filtros = {
  texto: '',
  ciudades: [],
  distritos: [],
  cocinas: [],
  fecha: null,
  modalidades: [],
  incluirModalidadNoIndica: false,
  tipos: [],
  porcentajeMin: UMBRALES.porcentajeMinimo,
  porcentajeMax: UMBRALES.porcentajeMaximo,
  uso: 'todos',
  soloVigentes: true,
  cuentaSueldo: 'todos',
  ficha: 'todas',
  marca: 'todos',
};

export const OPCIONES_USO: ReadonlyArray<{ valor: FiltroUso; etiqueta: string }> = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'unico', etiqueta: 'Único' },
  { valor: 'ilimitado', etiqueta: 'Ilimitado' },
];

export const OPCIONES_CUENTA_SUELDO: ReadonlyArray<{ valor: FiltroTriEstado; etiqueta: string }> = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'si', etiqueta: 'Sí' },
  { valor: 'no', etiqueta: 'No' },
];

export const OPCIONES_FICHA: ReadonlyArray<{ valor: FiltroFicha; etiqueta: string }> = [
  { valor: 'todas', etiqueta: 'Todas' },
  { valor: 'con', etiqueta: 'Publicadas' },
  { valor: 'sin', etiqueta: 'No publicadas' },
];

export const OPCIONES_MARCA: ReadonlyArray<{ valor: FiltroMarca; etiqueta: string }> = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'favoritos', etiqueta: 'Favoritos' },
  { valor: 'noUsados', etiqueta: 'Sin usar' },
  { valor: 'usados', etiqueta: 'Ya usados' },
];

/** Campos de orden con su dirección natural (la que se aplica al elegirlos). */
export const OPCIONES_ORDEN: ReadonlyArray<{
  campo: CampoOrden;
  etiqueta: string;
  direccionInicial: DireccionOrden;
  /** Requiere un monto en la calculadora para tener sentido. */
  requiereMonto?: boolean;
}> = [
  { campo: 'descuento', etiqueta: 'Mayor descuento', direccionInicial: 'desc' },
  { campo: 'cercania', etiqueta: 'Más cercano', direccionInicial: 'asc' },
  { campo: 'ahorro', etiqueta: 'Mayor ahorro', direccionInicial: 'desc', requiereMonto: true },
  { campo: 'tope', etiqueta: 'Mayor tope', direccionInicial: 'desc' },
  { campo: 'vencimiento', etiqueta: 'Vence primero', direccionInicial: 'asc' },
  { campo: 'nombre', etiqueta: 'Nombre (A-Z)', direccionInicial: 'asc' },
];

export const ORDEN_INICIAL = { campo: 'descuento', direccion: 'desc' } as const satisfies {
  campo: CampoOrden;
  direccion: DireccionOrden;
};

/** Textos de la sección de filtros. */
export const TEXTOS_FILTROS = {
  titulo: 'Filtros',
  limpiar: 'Limpiar filtros',
  buscar: 'Buscar restaurante, plato o condición…',
  ciudad: 'Ciudad',
  distrito: 'Distrito (Lima)',
  distritoAyuda: 'Según los locales que publica cada restaurante.',
  /** Secciones del panel, agrupadas por la pregunta que responden. */
  secciones: {
    nivel: 'Mi nivel Qore',
    cuando: '¿Cuándo vas?',
    donde: '¿Dónde?',
    antojo: '¿Qué se te antoja?',
    descuento: 'Descuento',
    marcas: 'Mis marcas',
    mas: 'Más opciones',
  },
  nivelAyuda: 'Se guarda en este navegador. Muestra solo los beneficios de tu nivel.',
  verTodos: (n: number) => `Ver todos (${n})`,
  verMenos: 'Ver menos',
  quitarSeccion: 'Quitar',
  /** Opciones visibles antes de "Ver todos" en listas largas. */
  visiblesAntesDeVerTodos: 10,
  modalidad: 'Modalidad',
  incluirNoIndica: 'Incluir los que no indican modalidad',
  modalidadAyuda: 'En las tarjetas: verde = permite, tachado = no permite, punteado = no indica.',
  tipo: 'Tipo de descuento',
  porcentaje: 'Porcentaje de descuento',
  porcentajeAyuda: 'Al acotar el rango se ocultan los beneficios que no son porcentuales.',
  uso: 'Uso',
  vigentes: 'Solo vigentes hoy',
  cuentaSueldo: 'Exclusivo Cuenta Sueldo',
  cuentaSueldoAyuda: 'Los beneficios sin ficha publicada no indican esto y solo aparecen en "Todos".',
  ficha: 'Condiciones del BCP',
  marca: 'Mis marcas',
  verResultados: (n: number) => `Ver ${n} ${n === 1 ? 'beneficio' : 'beneficios'}`,
  resultados: (n: number, total: number) =>
    `${n} de ${total} ${total === 1 ? 'beneficio' : 'beneficios'}`,
  sinResultados: 'Ningún beneficio cumple estos filtros',
  sinResultadosAyuda: 'Prueba quitando alguno de los filtros activos.',
  ordenar: 'Ordenar',
  cercania: {
    buscando: 'Buscando tu ubicación y los locales…',
    error: 'No se pudo ordenar por cercanía.',
    reintentar: 'Reintentar',
    /**
     * En la tarjeta: al local más cercano, en auto (con ruta) o en línea recta. Los minutos
     * llevan "~" porque Google los calcula sin tráfico en vivo (son aproximados).
     */
    enAuto: (minutos: number, distancia: string) => `~${minutos} min en auto · ${distancia}`,
    aPie: (minutos: number, distancia: string) => `~${minutos} min a pie · ${distancia}`,
    enLineaRecta: (distancia: string) => `a ${distancia} en línea recta`,
  },
  invertir: 'Invertir orden',
  vistaTarjetas: 'Tarjetas',
  vistaTabla: 'Tabla',
} as const;

/** Nombres cortos de los parámetros de la URL. */
export const PARAMETROS_URL = {
  texto: 'q',
  ciudades: 'ciudad',
  distritos: 'distrito',
  cocinas: 'cocina',
  fecha: 'dia',
  modalidades: 'modalidad',
  incluirModalidadNoIndica: 'modalidadNoIndica',
  tipos: 'tipo',
  porcentajeMin: 'pmin',
  porcentajeMax: 'pmax',
  uso: 'uso',
  soloVigentes: 'vigentes',
  cuentaSueldo: 'sueldo',
  ficha: 'ficha',
  marca: 'marca',
  ordenCampo: 'orden',
  ordenDireccion: 'dir',
} as const;
