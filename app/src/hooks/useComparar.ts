/**
 * Beneficios elegidos para comparar (máximo configurado), guardados en el navegador.
 */
import { useCallback, useMemo } from 'react';
import { ALMACENAMIENTO, UMBRALES } from '@/config/app';
import { useLocalStorage } from './useLocalStorage';

/** Lo que necesita un botón "Comparar" para funcionar. */
export interface AccionComparar {
  seleccionado: (id: string) => boolean;
  alternar: (id: string) => void;
  /** Ya se eligió el máximo (no se puede agregar más). */
  lleno: boolean;
}

const VACIO: string[] = [];
const esLista = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');

export function useComparar() {
  const [ids, setIds] = useLocalStorage(ALMACENAMIENTO.comparar, VACIO, esLista);

  /** Agrega o quita; si ya hay el máximo, no agrega. */
  const alternar = useCallback(
    (id: string) =>
      setIds((actual) =>
        actual.includes(id)
          ? actual.filter((x) => x !== id)
          : actual.length < UMBRALES.maxComparar
            ? [...actual, id]
            : actual,
      ),
    [setIds],
  );

  const quitar = useCallback((id: string) => setIds((actual) => actual.filter((x) => x !== id)), [setIds]);
  const vaciar = useCallback(() => setIds(VACIO), [setIds]);
  const lleno = ids.length >= UMBRALES.maxComparar;

  const accion: AccionComparar = useMemo(
    () => ({ seleccionado: (id) => ids.includes(id), alternar, lleno }),
    [ids, alternar, lleno],
  );

  return { ids, alternar, quitar, vaciar, lleno, listo: ids.length >= UMBRALES.minComparar, accion };
}
