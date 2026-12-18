/**
 * Utilidades para booleanos tri-estado (`true` / `false` / `null`).
 * Regla central: `null` significa "no indica" y nunca equivale a `false`.
 */
import { TRI_ESTADO } from '@/config/textos';
import type { Beneficio, TriEstado } from '@/types/beneficio';

/** Valor de un filtro sobre un campo tri-estado. */
export type FiltroTriEstado = 'todos' | 'si' | 'no';

/**
 * ¿El valor cumple el filtro?
 * - `todos`: siempre.
 * - `si`: solo `true`.
 * - `no`: solo `false` (un `null` no se considera "no").
 */
export function cumpleFiltroTriEstado(valor: TriEstado, filtro: FiltroTriEstado): boolean {
  if (filtro === 'todos') return true;
  if (valor === null) return false;
  return filtro === 'si' ? valor : !valor;
}

/** Texto para mostrar un valor tri-estado. */
export function textoTriEstado(valor: TriEstado): string {
  if (valor === null) return TRI_ESTADO.nulo;
  return valor ? TRI_ESTADO.si : TRI_ESTADO.no;
}

/**
 * Exclusividad de Cuenta Sueldo como tri-estado.
 *
 * El procesador guarda `exclusividad.cuentaSueldo` como booleano y lo deja en `false`
 * también cuando no hay ficha publicada. En ese caso solo se sabe lo que dice el catálogo:
 * si el catálogo lo marca como exclusivo es `true`; si no lo marca, no se puede afirmar
 * que no lo sea y se devuelve `null` ("No indica").
 */
export function cuentaSueldoTriEstado(b: Beneficio): TriEstado {
  if (b.exclusividad.cuentaSueldo) return true;
  if (!b.fichaPublicada) return null;
  return false;
}
