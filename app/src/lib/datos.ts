/**
 * Carga y validación del dataset.
 *
 * El JSON se importa tal cual desde `data/` (alias `@datos-beneficios`). Antes de usarlo
 * se comprueba que tenga la forma esperada; si el procesador cambia el esquema, la app
 * muestra un error claro en lugar de datos incorrectos. La validación no modifica nada; después
 * solo se separan los descuentos confirmados por nivel (lib/descuentosPorNivel.ts).
 */
import datosCrudos from '@datos-beneficios';
import datosPorNivel from '@datos-por-nivel';
import type { Beneficio, DatasetBeneficios, TipoDescuento } from '@/types/beneficio';
import { aplicarDescuentosPorNivel, leerCorrecciones } from './descuentosPorNivel';

export type ResultadoCarga =
  | { ok: true; dataset: DatasetBeneficios }
  | { ok: false; errores: string[] };

const TIPOS_DESCUENTO_VALIDOS: readonly TipoDescuento[] = [
  'porcentaje',
  'precio_fijo_soles',
  'soles_de_descuento',
  'cortesia',
  'otro',
];

/** Máximo de errores a informar (evita listas enormes si cambia todo el esquema). */
const MAX_ERRORES = 10;

const esObjeto = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const esTexto = (v: unknown): v is string => typeof v === 'string';
const esTextoONulo = (v: unknown) => v === null || esTexto(v);
const esNumeroONulo = (v: unknown) => v === null || typeof v === 'number';
const esTriEstado = (v: unknown) => v === null || typeof v === 'boolean';
const esListaDeTextos = (v: unknown) => Array.isArray(v) && v.every(esTexto);
const esListaDeNumeros = (v: unknown) => Array.isArray(v) && v.every((x) => typeof x === 'number');

/** Reglas por campo: ruta legible → comprobación. */
type Regla = [ruta: string, valida: (b: Record<string, unknown>) => boolean];

const obj = (b: Record<string, unknown>, k: string) =>
  (esObjeto(b[k]) ? b[k] : {}) as Record<string, unknown>;

const REGLAS_BENEFICIO: Regla[] = [
  ['id', (b) => esTexto(b.id)],
  ['comercio', (b) => esTexto(b.comercio)],
  ['niveles', (b) => esListaDeNumeros(b.niveles)],
  ['nivelesEnAlcance', (b) => esListaDeNumeros(b.nivelesEnAlcance)],
  ['ciudades', (b) => esListaDeTextos(b.ciudades)],
  ['descuento.tipo', (b) => TIPOS_DESCUENTO_VALIDOS.includes(obj(b, 'descuento').tipo as TipoDescuento)],
  ['descuento.valor', (b) => esNumeroONulo(obj(b, 'descuento').valor)],
  ['tope.monto', (b) => esNumeroONulo(obj(b, 'tope').monto)],
  ['vigencia.hastaEfectiva', (b) => esTextoONulo(obj(b, 'vigencia').hastaEfectiva)],
  ['vigencia.uso', (b) => [null, 'unico', 'ilimitado'].includes(obj(b, 'vigencia').uso as string)],
  ['modalidad.salon', (b) => esTriEstado(obj(b, 'modalidad').salon)],
  ['modalidad.paraLlevar', (b) => esTriEstado(obj(b, 'modalidad').paraLlevar)],
  ['modalidad.delivery', (b) => esTriEstado(obj(b, 'modalidad').delivery)],
  ['exclusividad.cuentaSueldo', (b) => typeof obj(b, 'exclusividad').cuentaSueldo === 'boolean'],
  ['restricciones', (b) => esObjeto(b.restricciones)],
  ['condiciones', (b) => esListaDeTextos(b.condiciones)],
  ['condicionesEspecificas', (b) => esListaDeTextos(b.condicionesEspecificas)],
  ['alertas', (b) => esListaDeTextos(b.alertas)],
  ['fichaPublicada', (b) => typeof b.fichaPublicada === 'boolean'],
  ['urlFicha', (b) => esTexto(b.urlFicha)],
];

/**
 * Valida la forma del dataset. Es una comprobación estructural de los campos que la app
 * usa para filtrar y calcular; no corrige ni rellena valores.
 */
export function validarDataset(crudo: unknown): ResultadoCarga {
  const errores: string[] = [];
  if (!esObjeto(crudo)) return { ok: false, errores: ['El archivo no contiene un objeto JSON.'] };
  if (!esObjeto(crudo.meta)) errores.push('Falta el bloque "meta".');
  else if (!esTexto(crudo.meta.fechaReferenciaVigencia))
    errores.push('meta.fechaReferenciaVigencia no es texto.');
  if (!Array.isArray(crudo.beneficios)) {
    errores.push('Falta la lista "beneficios".');
    return { ok: false, errores };
  }

  crudo.beneficios.forEach((b: unknown, i) => {
    if (errores.length >= MAX_ERRORES) return;
    if (!esObjeto(b)) {
      errores.push(`Beneficio #${i + 1}: no es un objeto.`);
      return;
    }
    const nombre = esTexto(b.comercio) ? b.comercio : `#${i + 1}`;
    for (const [ruta, valida] of REGLAS_BENEFICIO) {
      if (!valida(b)) errores.push(`Beneficio ${nombre}: el campo "${ruta}" no tiene el formato esperado.`);
    }
  });

  if (errores.length) return { ok: false, errores: errores.slice(0, MAX_ERRORES) };
  return { ok: true, dataset: crudo as unknown as DatasetBeneficios };
}

const VALIDADO = validarDataset(datosCrudos);

/** Dataset validado, con los descuentos por nivel separados (se calcula una vez al cargar el módulo). */
export const CARGA: ResultadoCarga = VALIDADO.ok
  ? {
      ok: true,
      dataset: {
        ...VALIDADO.dataset,
        beneficios: aplicarDescuentosPorNivel(VALIDADO.dataset.beneficios, leerCorrecciones(datosPorNivel)),
      },
    }
  : VALIDADO;

/** Índice por id para búsquedas rápidas (vacío si la carga falló). */
export const BENEFICIOS_POR_ID: ReadonlyMap<string, Beneficio> = new Map(
  CARGA.ok ? CARGA.dataset.beneficios.map((b) => [b.id, b]) : [],
);
