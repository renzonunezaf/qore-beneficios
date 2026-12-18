/**
 * Estado de filtros y orden del listado, guardado en la URL.
 */
import { useCallback, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { ALMACENAMIENTO } from '@/config/app';
import { FILTROS_INICIALES } from '@/config/filtros';
import { escribirEstado, leerFiltros, leerOrden } from '@/lib/filtrosUrl';
import type { Filtros, Orden } from '@/types/filtros';

/** Última búsqueda del listado (p. ej. "?ciudad=Lima"), o "" si no hay. */
export function busquedaRecordada(): string {
  try {
    return window.sessionStorage.getItem(ALMACENAMIENTO.busquedaListado) ?? '';
  } catch {
    return '';
  }
}

export function useFiltros() {
  const [params, setParams] = useSearchParams();
  const filtros = useMemo(() => leerFiltros(params), [params]);
  const orden = useMemo(() => leerOrden(params), [params]);

  // Recuerda la búsqueda para restaurarla al volver desde otra pantalla.
  useEffect(() => {
    const texto = params.toString();
    try {
      window.sessionStorage.setItem(ALMACENAMIENTO.busquedaListado, texto ? `?${texto}` : '');
    } catch {
      // Sin sessionStorage: simplemente no se recuerda.
    }
  }, [params]);

  const actualizar = useCallback(
    (cambios: Partial<Filtros>) =>
      setParams((p) => escribirEstado(p, { ...leerFiltros(p), ...cambios }, leerOrden(p)), { replace: true }),
    [setParams],
  );

  const ordenar = useCallback(
    (nuevo: Orden) => setParams((p) => escribirEstado(p, leerFiltros(p), nuevo), { replace: true }),
    [setParams],
  );

  /** Vuelve a los filtros iniciales, conservando el orden y la búsqueda de texto. */
  const limpiar = useCallback(
    () =>
      setParams((p) => escribirEstado(p, { ...FILTROS_INICIALES, texto: leerFiltros(p).texto }, leerOrden(p)), {
        replace: true,
      }),
    [setParams],
  );

  return { filtros, orden, actualizar, ordenar, limpiar };
}
