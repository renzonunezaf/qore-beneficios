/**
 * Conversión entre el estado de filtros/orden y los parámetros de la URL.
 * Guardarlo en la URL permite volver atrás, recargar y compartir una búsqueda.
 * Solo se escriben los valores distintos de los iniciales; lo inválido se ignora.
 */
import { UMBRALES } from '@/config/app';
import { FILTROS_INICIALES, OPCIONES_ORDEN, ORDEN_INICIAL, PARAMETROS_URL as P } from '@/config/filtros';
import type { TipoDescuento } from '@/types/beneficio';
import type { ClaveModalidad, FiltroFicha, FiltroMarca, FiltroUso, Filtros, Orden } from '@/types/filtros';
import type { FiltroTriEstado } from './triEstado';

const MODALIDADES: readonly ClaveModalidad[] = ['salon', 'paraLlevar', 'delivery'];
const TIPOS: readonly TipoDescuento[] = ['porcentaje', 'precio_fijo_soles', 'soles_de_descuento', 'cortesia', 'otro'];
const USOS: readonly FiltroUso[] = ['todos', 'unico', 'ilimitado'];
const TRI: readonly FiltroTriEstado[] = ['todos', 'si', 'no'];
const FICHAS: readonly FiltroFicha[] = ['todas', 'con', 'sin'];
const MARCAS: readonly FiltroMarca[] = ['todos', 'favoritos', 'usados', 'noUsados'];
const SEPARADOR = ',';
const RE_FECHA = /^\d{4}-\d{2}-\d{2}$/;

const lista = (p: URLSearchParams, clave: string) =>
  (p.get(clave) ?? '').split(SEPARADOR).map((s) => s.trim()).filter(Boolean);

function deLista<T extends string>(valor: string | null, permitidos: readonly T[], porDefecto: T): T {
  return permitidos.includes(valor as T) ? (valor as T) : porDefecto;
}

function numeroEnRango(valor: string | null, porDefecto: number): number {
  const n = Number(valor);
  if (valor === null || !Number.isFinite(n)) return porDefecto;
  return Math.min(UMBRALES.porcentajeMaximo, Math.max(UMBRALES.porcentajeMinimo, n));
}

export function leerFiltros(p: URLSearchParams): Filtros {
  const i = FILTROS_INICIALES;
  const min = numeroEnRango(p.get(P.porcentajeMin), i.porcentajeMin);
  const max = numeroEnRango(p.get(P.porcentajeMax), i.porcentajeMax);
  const vigentes = p.get(P.soloVigentes);
  return {
    texto: p.get(P.texto) ?? i.texto,
    ciudades: lista(p, P.ciudades),
    distritos: lista(p, P.distritos),
    cocinas: lista(p, P.cocinas),
    fecha: RE_FECHA.test(p.get(P.fecha) ?? '') ? p.get(P.fecha) : i.fecha,
    modalidades: lista(p, P.modalidades).filter((m): m is ClaveModalidad => MODALIDADES.includes(m as ClaveModalidad)),
    incluirModalidadNoIndica: p.get(P.incluirModalidadNoIndica) === '1',
    tipos: lista(p, P.tipos).filter((t): t is TipoDescuento => TIPOS.includes(t as TipoDescuento)),
    porcentajeMin: Math.min(min, max),
    porcentajeMax: Math.max(min, max),
    uso: deLista(p.get(P.uso), USOS, i.uso),
    soloVigentes: vigentes === null ? i.soloVigentes : vigentes === '1',
    cuentaSueldo: deLista(p.get(P.cuentaSueldo), TRI, i.cuentaSueldo),
    ficha: deLista(p.get(P.ficha), FICHAS, i.ficha),
    marca: deLista(p.get(P.marca), MARCAS, i.marca),
  };
}

export function leerOrden(p: URLSearchParams): Orden {
  const campo = p.get(P.ordenCampo);
  const opcion = OPCIONES_ORDEN.find((o) => o.campo === campo);
  if (!opcion) return { ...ORDEN_INICIAL };
  const dir = p.get(P.ordenDireccion);
  return { campo: opcion.campo, direccion: dir === 'asc' || dir === 'desc' ? dir : opcion.direccionInicial };
}

/**
 * Enlace al listado con algunos filtros aplicados (el resto, en sus valores iniciales).
 * @param ruta ruta del listado
 */
export function enlaceListado(ruta: string, cambios: Partial<Filtros>, orden: Orden = { ...ORDEN_INICIAL }): string {
  const p = escribirEstado(new URLSearchParams(), { ...FILTROS_INICIALES, ...cambios }, orden);
  const texto = p.toString();
  return texto ? `${ruta}?${texto}` : ruta;
}

/**
 * Escribe filtros y orden en `base` (conserva otros parámetros ajenos, p. ej. de la calculadora).
 */
export function escribirEstado(base: URLSearchParams, f: Filtros, orden: Orden): URLSearchParams {
  const p = new URLSearchParams(base);
  const i = FILTROS_INICIALES;
  const poner = (clave: string, valor: string | null) => (valor === null ? p.delete(clave) : p.set(clave, valor));
  const unir = (v: readonly string[]) => (v.length ? v.join(SEPARADOR) : null);

  poner(P.texto, f.texto.trim() ? f.texto : null);
  poner(P.ciudades, unir(f.ciudades));
  poner(P.distritos, unir(f.distritos));
  poner(P.cocinas, unir(f.cocinas));
  poner(P.fecha, f.fecha);
  poner(P.modalidades, unir(f.modalidades));
  poner(P.incluirModalidadNoIndica, f.incluirModalidadNoIndica ? '1' : null);
  poner(P.tipos, unir(f.tipos));
  poner(P.porcentajeMin, f.porcentajeMin !== i.porcentajeMin ? String(f.porcentajeMin) : null);
  poner(P.porcentajeMax, f.porcentajeMax !== i.porcentajeMax ? String(f.porcentajeMax) : null);
  poner(P.uso, f.uso !== i.uso ? f.uso : null);
  poner(P.soloVigentes, f.soloVigentes !== i.soloVigentes ? (f.soloVigentes ? '1' : '0') : null);
  poner(P.cuentaSueldo, f.cuentaSueldo !== i.cuentaSueldo ? f.cuentaSueldo : null);
  poner(P.ficha, f.ficha !== i.ficha ? f.ficha : null);
  poner(P.marca, f.marca !== i.marca ? f.marca : null);

  const esInicial = orden.campo === ORDEN_INICIAL.campo && orden.direccion === ORDEN_INICIAL.direccion;
  poner(P.ordenCampo, esInicial ? null : orden.campo);
  poner(P.ordenDireccion, esInicial ? null : orden.direccion);
  return p;
}
