/**
 * Lógica de filtrado del listado (funciones puras, sin React).
 *
 * Reglas sobre datos ausentes:
 * - Un campo `null` ("no indica") nunca cumple un filtro de "sí" o "no".
 * - Si el usuario elige modalidades, los beneficios con modalidad `null` solo aparecen
 *   cuando activa "incluir los que no indican".
 * - El rango de porcentaje solo aplica a descuentos porcentuales; al acotarlo, los demás quedan fuera.
 */
import { UMBRALES } from '@/config/app';
import { SIN_ESTILO } from '@/config/cocinas';
import { evaluarDia } from './dias';
import type { Beneficio } from '@/types/beneficio';
import type { ContextoFiltro, Filtros } from '@/types/filtros';
import { estaVigente } from './fechas';
import { normalizar, terminosDeBusqueda } from './texto';
import { cuentaSueldoTriEstado, cumpleFiltroTriEstado } from './triEstado';

/** Texto de búsqueda de cada beneficio, normalizado una sola vez. */
const indiceBusqueda = new WeakMap<Beneficio, string>();

function textoBuscable(b: Beneficio): string {
  let texto = indiceBusqueda.get(b);
  if (texto === undefined) {
    texto = normalizar([b.comercio, b.descripcion ?? '', ...b.condiciones].join(' '));
    indiceBusqueda.set(b, texto);
  }
  return texto;
}

/** ¿Aplica al nivel Qore elegido? (`null` = todos los niveles). */
export function cumpleNivel(b: Beneficio, nivel: ContextoFiltro['nivel']): boolean {
  return nivel === null || b.niveles.includes(nivel);
}

/** ¿Contiene todos los términos de la búsqueda? */
export function cumpleTexto(b: Beneficio, consulta: string): boolean {
  const terminos = terminosDeBusqueda(consulta);
  if (!terminos.length) return true;
  const texto = textoBuscable(b);
  return terminos.every((t) => texto.includes(t));
}

export function cumpleModalidad(b: Beneficio, f: Filtros): boolean {
  if (!f.modalidades.length) return true;
  if (f.modalidades.some((m) => b.modalidad[m] === true)) return true;
  // Sin dato sobre las modalidades elegidas: solo si el usuario lo pidió.
  return f.incluirModalidadNoIndica && f.modalidades.some((m) => b.modalidad[m] === null);
}

/** ¿El rango de porcentaje está acotado respecto del rango completo? */
export function rangoPorcentajeActivo(f: Filtros): boolean {
  return f.porcentajeMin > UMBRALES.porcentajeMinimo || f.porcentajeMax < UMBRALES.porcentajeMaximo;
}

export function cumplePorcentaje(b: Beneficio, f: Filtros): boolean {
  if (!rangoPorcentajeActivo(f)) return true;
  const { tipo, valor } = b.descuento;
  if (tipo !== 'porcentaje' || valor === null) return false;
  return valor >= f.porcentajeMin && valor <= f.porcentajeMax;
}

export function cumpleMarca(b: Beneficio, f: Filtros, ctx: ContextoFiltro): boolean {
  const favorito = ctx.favoritos?.has(b.id) ?? false;
  const usado = ctx.usados?.has(b.id) ?? false;
  switch (f.marca) {
    case 'favoritos':
      return favorito;
    case 'usados':
      return usado;
    case 'noUsados':
      return !usado;
    default:
      return true;
  }
}

/**
 * Estilo de cocina: basta con uno de los elegidos. La opción "sin clasificar"
 * acepta los beneficios sin ningún estilo.
 */
export function cumpleCocina(b: Beneficio, f: Filtros, ctx: ContextoFiltro): boolean {
  if (!f.cocinas.length || !ctx.estilosDe) return true;
  const estilos = ctx.estilosDe(b);
  if (!estilos.length) return f.cocinas.includes(SIN_ESTILO.id);
  return estilos.some((e) => f.cocinas.includes(e));
}

/** Distrito: basta con que tenga un local en alguno de los elegidos. */
export function cumpleDistrito(b: Beneficio, f: Filtros, ctx: ContextoFiltro): boolean {
  if (!f.distritos.length || !ctx.distritosDe) return true;
  return ctx.distritosDe(b).some((d) => f.distritos.includes(d));
}

/** Día de la salida: se ocultan solo los que con seguridad no valen ese día. */
export function cumpleFecha(b: Beneficio, f: Filtros): boolean {
  return f.fecha === null || evaluarDia(b, f.fecha).estado !== 'excluida';
}

/** Evalúa todos los filtros sobre un beneficio. */
export function cumpleFiltros(b: Beneficio, f: Filtros, ctx: ContextoFiltro): boolean {
  return (
    cumpleNivel(b, ctx.nivel) &&
    (!f.soloVigentes || estaVigente(b, ctx.hoy) === true) &&
    (!f.ciudades.length || b.ciudades.some((c) => f.ciudades.includes(c))) &&
    cumpleDistrito(b, f, ctx) &&
    cumpleCocina(b, f, ctx) &&
    cumpleFecha(b, f) &&
    (!f.tipos.length || f.tipos.includes(b.descuento.tipo)) &&
    (f.uso === 'todos' || b.vigencia.uso === f.uso) &&
    (f.ficha === 'todas' || b.fichaPublicada === (f.ficha === 'con')) &&
    cumpleFiltroTriEstado(cuentaSueldoTriEstado(b), f.cuentaSueldo) &&
    cumpleModalidad(b, f) &&
    cumplePorcentaje(b, f) &&
    cumpleMarca(b, f, ctx) &&
    cumpleTexto(b, f.texto)
  );
}

export function filtrarBeneficios(
  beneficios: readonly Beneficio[],
  f: Filtros,
  ctx: ContextoFiltro,
): Beneficio[] {
  return beneficios.filter((b) => cumpleFiltros(b, f, ctx));
}

/**
 * Cantidad de filtros activos respecto de los iniciales (para el contador del botón "Filtros").
 * La búsqueda de texto no se cuenta porque tiene su propio campo visible.
 */
export function contarFiltrosActivos(f: Filtros, iniciales: Filtros): number {
  let n = 0;
  if (f.ciudades.length) n++;
  if (f.distritos.length) n++;
  if (f.cocinas.length) n++;
  if (f.fecha !== iniciales.fecha) n++;
  if (f.modalidades.length) n++;
  if (f.tipos.length) n++;
  if (rangoPorcentajeActivo(f)) n++;
  if (f.uso !== iniciales.uso) n++;
  if (f.soloVigentes !== iniciales.soloVigentes) n++;
  if (f.cuentaSueldo !== iniciales.cuentaSueldo) n++;
  if (f.ficha !== iniciales.ficha) n++;
  if (f.marca !== iniciales.marca) n++;
  return n;
}
