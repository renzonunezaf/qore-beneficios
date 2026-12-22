/**
 * Tipos del dataset `data/beneficios-restaurantes.json`.
 *
 * Reflejan el esquema documentado en el README del proyecto y lo que el procesador
 * (`scraper/src/normalizar.js`) puede producir. Algunos campos admiten `null` aunque
 * en el dataset actual siempre vengan llenos, porque el procesador sí puede dejarlos vacíos.
 */

/** Fecha en formato ISO `aaaa-mm-dd`. */
export type FechaISO = string;

/**
 * Booleano tri-estado:
 * - `true`: el texto lo permite o lo exige.
 * - `false`: el texto lo excluye.
 * - `null`: no hay condiciones publicadas o el texto no lo indica.
 * `null` nunca debe tratarse como `false`.
 */
export type TriEstado = boolean | null;

/** Tipo de descuento interpretado por el procesador (`otro` = texto no reconocido). */
export type TipoDescuento =
  | 'porcentaje'
  | 'precio_fijo_soles'
  | 'soles_de_descuento'
  | 'cortesia'
  | 'otro';

/** Tipo de uso del beneficio. */
export type TipoUso = 'unico' | 'ilimitado';

export interface Descuento {
  /** Texto del catálogo, p. ej. "50% de dscto.". */
  texto: string;
  tipo: TipoDescuento;
  /** Porcentaje o monto en soles; `null` en cortesías o textos no reconocidos. */
  valor: number | null;
  /** Texto del descuento según la ficha; `null` si no hay ficha. */
  textoFicha: string | null;
}

export interface Tope {
  /** Tope de descuento en soles. */
  monto: number | null;
  /** Alcance del tope: "por mesa", "por cuenta y/o mesa", etc. */
  alcance: string | null;
  /** Oración original donde aparece el tope. */
  texto: string | null;
}

export interface Vigencia {
  texto: string;
  desde: FechaISO | null;
  hasta: FechaISO | null;
  /** Fecha de fin a usar (la de la ficha, o la del catálogo si la de la ficha es imposible). */
  hastaEfectiva: FechaISO | null;
  /** Si seguía vigente en `meta.fechaReferenciaVigencia` (la app lo recalcula con la fecha de hoy). */
  vigente: boolean | null;
  venceSegunCatalogo: FechaISO | null;
  uso: TipoUso | null;
  usoSegunCondiciones: TipoUso | null;
  inconsistenciaUso: boolean;
}

export interface Modalidad {
  salon: TriEstado;
  paraLlevar: TriEstado;
  delivery: TriEstado;
  /** Oraciones de las condiciones que hablan de la modalidad. */
  texto: string[];
}

export interface Exclusividad {
  /** Etiqueta del catálogo, p. ej. "Exclusivo Cta. Sueldo". */
  segunCatalogo: string | null;
  etiquetaFicha: string | null;
  /** `true` si está restringido a clientes con Cuenta Sueldo (ver `lib/triEstado.ts`). */
  cuentaSueldo: boolean;
  mencionaCuentaSueldo: string[];
}

export interface MedioPago {
  debitoBcp: TriEstado;
  creditoBcp: TriEstado;
  soloTarjetasQore: TriEstado;
  puntosQore: TriEstado;
  texto: string[];
}

export interface Requisitos {
  dniFisico: TriEstado;
  titularPresente: TriEstado;
  noAcumulable: TriEstado;
}

/** Restricciones: cada lista contiene oraciones originales de las condiciones. */
export interface Restricciones {
  /** Fechas puntuales excluidas (feriados), en ISO. */
  fechasExcluidas: FechaISO[];
  diasYHorarios: string[];
  locales: string[];
  alcanceConsumo: string[];
  reserva: string[];
  frecuencia: string[];
  limitePorMesa: string[];
  comensales: string[];
}

export interface Beneficio {
  id: string;
  slug: string | null;
  comercio: string;
  categoria: string[];
  tipoBeneficio: string | null;
  /** Todos los niveles Qore donde aplica (1 a 5). */
  niveles: number[];
  /** Niveles dentro del alcance del dataset (`meta.filtros.niveles`). */
  nivelesEnAlcance: number[];
  ciudades: string[];
  descuento: Descuento;
  tope: Tope;
  vigencia: Vigencia;
  modalidad: Modalidad;
  exclusividad: Exclusividad;
  medioPago: MedioPago;
  requisitos: Requisitos;
  restricciones: Restricciones;
  contacto: string[];
  codigoDescuento: string | null;
  /** Siempre `null`: el sitio público no publica direcciones de locales. */
  direcciones: null;
  descripcion: string | null;
  condiciones: string[];
  condicionesEspecificas: string[];
  urlFicha: string;
  urlImagen: string | null;
  fichaPublicada: boolean;
  notaFicha: string | null;
  alertas: string[];
  /** Solo si el descuento se confirmó en la app del BCP (lib/descuentosPorNivel.ts). */
  confirmado?: { niveles: number[]; fecha: FechaISO };
}

export interface FichaNoPublicada {
  comercio: string;
  url: string;
  nota: string;
}

export interface MetaDataset {
  fuente: string;
  catalogoUrl: string;
  /** Fecha y hora ISO de la descarga. */
  descargadoEn: string;
  /** Fecha con la que el procesador calculó `vigencia.vigente`. */
  fechaReferenciaVigencia: FechaISO;
  procesadoEn: string;
  filtros: { categorias: string[]; niveles: number[] };
  totalCatalogo: number;
  totalEnAlcance: number;
  conFichaPublicada: number;
  conAlertas: number;
  sinFichaPublicada: FichaNoPublicada[];
  notas: string[];
}

export interface DatasetBeneficios {
  meta: MetaDataset;
  beneficios: Beneficio[];
}
