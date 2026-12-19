/**
 * Orden del listado (funciones puras).
 *
 * Los valores ausentes (sin tope, sin fecha, sin ahorro calculable) siempre van al final,
 * sin importar la dirección: así no se mezclan con datos reales.
 */
import { REGION } from '@/config/app';
import type { Beneficio } from '@/types/beneficio';
import type { CampoOrden, Orden } from '@/types/filtros';

/** Valor numérico de un beneficio para un campo; `null` = sin dato. */
export type ObtenerAhorro = (b: Beneficio) => number | null;

const comparadorNombres = new Intl.Collator(REGION.idioma, { sensitivity: 'base', numeric: true });

/**
 * Clave numérica de orden por descuento: primero los porcentuales por su valor.
 * Los demás tipos no son comparables con un porcentaje, por eso quedan como "sin dato".
 */
function claveDescuento(b: Beneficio): number | null {
  return b.descuento.tipo === 'porcentaje' ? b.descuento.valor : null;
}

/** Fecha aaaa-mm-dd convertida a número comparable (aaaammdd). */
function claveVencimiento(b: Beneficio): number | null {
  const f = b.vigencia.hastaEfectiva;
  return f ? Number(f.replaceAll('-', '')) : null;
}

function claveNumerica(
  b: Beneficio,
  campo: Exclude<CampoOrden, 'nombre'>,
  ahorro?: ObtenerAhorro,
  distancia?: ObtenerAhorro,
): number | null {
  switch (campo) {
    case 'cercania':
      return distancia ? distancia(b) : null;
    case 'descuento':
      return claveDescuento(b);
    case 'tope':
      return b.tope.monto;
    case 'vencimiento':
      return claveVencimiento(b);
    case 'ahorro':
      return ahorro ? ahorro(b) : null;
  }
}

/**
 * Devuelve una copia ordenada. Ante empate se ordena por nombre para que el resultado sea estable.
 * @param ahorro función que da el ahorro calculado (necesaria para ordenar por ahorro)
 * @param distancia metros al local más cercano (necesaria para ordenar por cercanía)
 */
export function ordenarBeneficios(
  beneficios: readonly Beneficio[],
  orden: Orden,
  ahorro?: ObtenerAhorro,
  distancia?: ObtenerAhorro,
): Beneficio[] {
  const signo = orden.direccion === 'asc' ? 1 : -1;
  const porNombre = (a: Beneficio, b: Beneficio) => comparadorNombres.compare(a.comercio, b.comercio);

  if (orden.campo === 'nombre') {
    return [...beneficios].sort((a, b) => signo * porNombre(a, b));
  }

  const campo = orden.campo;
  const claves = new Map(beneficios.map((b) => [b, claveNumerica(b, campo, ahorro, distancia)]));
  return [...beneficios].sort((a, b) => {
    const ka = claves.get(a) ?? null;
    const kb = claves.get(b) ?? null;
    if (ka === null && kb === null) return porNombre(a, b);
    if (ka === null) return 1;
    if (kb === null) return -1;
    return signo * (ka - kb) || porNombre(a, b);
  });
}
