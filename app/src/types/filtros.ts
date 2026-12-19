/**
 * Tipos del estado de filtros y orden del listado.
 */
import type { NivelQore } from '@/config/app';
import type { FiltroTriEstado } from '@/lib/triEstado';
import type { Beneficio, FechaISO, TipoDescuento, TipoUso } from './beneficio';

export type ClaveModalidad = 'salon' | 'paraLlevar' | 'delivery';

export type FiltroUso = 'todos' | TipoUso;

export type FiltroFicha = 'todas' | 'con' | 'sin';

/** Estado de marcas personales (favorito / ya usado). Se usa desde la etapa de favoritos. */
export type FiltroMarca = 'todos' | 'favoritos' | 'usados' | 'noUsados';

export interface Filtros {
  /** Búsqueda libre en comercio, descripción y condiciones. */
  texto: string;
  /** Ciudades elegidas (vacío = todas). Basta con que el beneficio aplique en una. */
  ciudades: string[];
  /** Distritos de Lima elegidos (vacío = todos). Basta con que tenga un local en uno. */
  distritos: string[];
  /** Estilos de cocina elegidos (ids; vacío = todos). Basta con que tenga uno. */
  cocinas: string[];
  /** Día de la salida: oculta lo que no vale ese día (`null` = cualquier día). */
  fecha: FechaISO | null;
  /** Modalidades elegidas (vacío = todas). Basta con que el beneficio permita una (`true`). */
  modalidades: ClaveModalidad[];
  /** Si hay modalidades elegidas, incluir también los que no indican modalidad (`null`). */
  incluirModalidadNoIndica: boolean;
  /** Tipos de descuento elegidos (vacío = todos). */
  tipos: TipoDescuento[];
  /** Rango de porcentaje. Si no cubre todo el rango, deja fuera lo que no es porcentaje. */
  porcentajeMin: number;
  porcentajeMax: number;
  uso: FiltroUso;
  soloVigentes: boolean;
  cuentaSueldo: FiltroTriEstado;
  ficha: FiltroFicha;
  marca: FiltroMarca;
}

export type CampoOrden = 'descuento' | 'tope' | 'ahorro' | 'nombre' | 'vencimiento' | 'cercania';
export type DireccionOrden = 'asc' | 'desc';

export interface Orden {
  campo: CampoOrden;
  direccion: DireccionOrden;
}

/** Datos externos a los filtros que se necesitan para evaluarlos. */
export interface ContextoFiltro {
  hoy: FechaISO;
  /** Nivel Qore elegido; `null` = todos los niveles. */
  nivel: NivelQore | null;
  /** Ids marcados como favoritos / usados (etapa de favoritos). */
  favoritos?: ReadonlySet<string>;
  usados?: ReadonlySet<string>;
  /** Estilos de cocina de un beneficio (sugeridos o corregidos). Sin función no se filtra por cocina. */
  estilosDe?: (b: Beneficio) => readonly string[];
  /** Distritos de Lima con locales del beneficio. Sin función no se filtra por distrito. */
  distritosDe?: (b: Beneficio) => readonly string[];
}
