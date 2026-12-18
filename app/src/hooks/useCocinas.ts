/**
 * Estilos de cocina con las correcciones del usuario (guardadas en el navegador).
 */
import { useCallback } from 'react';
import { ALMACENAMIENTO } from '@/config/app';
import { claveRestaurante, resolverEstilos, type CorreccionesCocina } from '@/lib/cocina';
import { COCINAS_INVESTIGADAS } from '@/lib/cocinasInvestigadas';
import type { Beneficio } from '@/types/beneficio';
import { useLocalStorage } from './useLocalStorage';

const VACIO: CorreccionesCocina = {};

const esCorrecciones = (v: unknown): v is CorreccionesCocina =>
  typeof v === 'object' &&
  v !== null &&
  !Array.isArray(v) &&
  Object.values(v).every((x) => Array.isArray(x) && x.every((s) => typeof s === 'string'));

export function useCocinas() {
  const [correcciones, setCorrecciones] = useLocalStorage(ALMACENAMIENTO.cocinas, VACIO, esCorrecciones);

  const resolver = useCallback(
    (b: Beneficio) => resolverEstilos(b, correcciones, COCINAS_INVESTIGADAS.restaurantes),
    [correcciones],
  );
  const estilosDe = useCallback((b: Beneficio) => resolver(b).ids, [resolver]);

  /** Guarda la corrección (lista vacía = "sin estilo"); `null` vuelve a la sugerencia. */
  const corregir = useCallback(
    (b: Beneficio, ids: string[] | null) =>
      setCorrecciones((previas) => {
        const siguientes = { ...previas };
        if (ids === null) delete siguientes[claveRestaurante(b)];
        else siguientes[claveRestaurante(b)] = ids;
        return siguientes;
      }),
    [setCorrecciones],
  );

  return { resolver, estilosDe, corregir };
}
