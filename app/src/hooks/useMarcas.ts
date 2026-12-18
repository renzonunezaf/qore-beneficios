/**
 * Favoritos y beneficios usados, guardados en el navegador y compartidos por todas las pantallas.
 */
import { useCallback, useMemo } from 'react';
import { ALMACENAMIENTO } from '@/config/app';
import { hoyISO } from '@/lib/fechas';
import {
  alternarFavorito,
  esFavoritos,
  esUsados,
  estadoUso,
  marcarUsado,
  type EstadoUso,
  type Favoritos,
  type Usados,
} from '@/lib/marcas';
import type { Beneficio, FechaISO } from '@/types/beneficio';
import { useLocalStorage } from './useLocalStorage';

const SIN_FAVORITOS: Favoritos = [];
const SIN_USADOS: Usados = {};

/** Lo que necesitan los botones de marca. */
export interface AccionMarcas {
  esFavorito: (id: string) => boolean;
  fechaUso: (id: string) => FechaISO | null;
  estado: (b: Beneficio) => EstadoUso;
  alternarFavorito: (id: string) => void;
  /** Marca como usado (hoy por defecto) o desmarca con `null`. */
  marcarUsado: (id: string, fecha?: FechaISO | null) => void;
}

export function useMarcas() {
  const [favoritos, setFavoritos] = useLocalStorage(ALMACENAMIENTO.favoritos, SIN_FAVORITOS, esFavoritos);
  const [usados, setUsados] = useLocalStorage(ALMACENAMIENTO.usados, SIN_USADOS, esUsados);

  const setFavorito = useCallback((id: string) => setFavoritos((f) => alternarFavorito(f, id)), [setFavoritos]);
  const setUsado = useCallback(
    (id: string, fecha: FechaISO | null = hoyISO()) => setUsados((u) => marcarUsado(u, id, fecha)),
    [setUsados],
  );

  const conjuntoFavoritos = useMemo(() => new Set(favoritos), [favoritos]);
  const conjuntoUsados = useMemo(() => new Set(Object.keys(usados)), [usados]);

  const accion: AccionMarcas = useMemo(
    () => ({
      esFavorito: (id) => conjuntoFavoritos.has(id),
      fechaUso: (id) => usados[id] ?? null,
      estado: (b) => estadoUso(b, usados),
      alternarFavorito: setFavorito,
      marcarUsado: setUsado,
    }),
    [conjuntoFavoritos, usados, setFavorito, setUsado],
  );

  return { favoritos: conjuntoFavoritos, usados: conjuntoUsados, accion };
}
