/**
 * Conteos y agrupaciones genéricas (se usan en el resumen y en los contadores de filtros).
 */

/**
 * Cuenta cuántos elementos caen en cada clave. Si `claves` devuelve una lista,
 * el elemento suma en cada una (p. ej. un beneficio en varias ciudades).
 * Devuelve las entradas ordenadas de mayor a menor cantidad.
 */
export function contarPor<T, K extends string | number>(
  items: readonly T[],
  claves: (item: T) => K | readonly K[],
): Array<[K, number]> {
  const mapa = new Map<K, number>();
  for (const item of items) {
    const c = claves(item);
    const lista: readonly K[] = Array.isArray(c) ? c : [c as K];
    for (const k of new Set(lista)) mapa.set(k, (mapa.get(k) ?? 0) + 1);
  }
  return [...mapa.entries()].sort((a, b) => b[1] - a[1]);
}
