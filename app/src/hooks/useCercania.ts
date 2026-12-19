/**
 * Cercanía para el listado: pide la ubicación del usuario y las coordenadas de todos los
 * locales mapeados (guardadas 30 días en el navegador), y da la distancia al local más
 * cercano de cada beneficio. Solo trabaja cuando `activo` (al elegir "Más cercano").
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CLAVE_PLACES, COORDENADAS_LOCALES } from '@/config/places';
import { useUbicacion } from '@/hooks/useUbicacion';
import { leerGuardadas, pedirCoordenadas, serializar, type MapaCoordenadas } from '@/lib/coordenadas';
import { distanciaMetros } from '@/lib/distancia';
import { placeIdsDe } from '@/lib/lugaresMapeados';
import type { Beneficio } from '@/types/beneficio';

export type EstadoCercania = 'inactiva' | 'buscando' | 'lista' | 'error';

export function useCercania(beneficios: readonly Beneficio[], activo: boolean) {
  const { ubicacion, pedir } = useUbicacion();
  const [coordenadas, setCoordenadas] = useState<MapaCoordenadas>({});
  const [cargando, setCargando] = useState(false);
  const [errorCoordenadas, setErrorCoordenadas] = useState<string | null>(null);

  // Al activarse: pedir la ubicación (una vez) y las coordenadas que falten.
  useEffect(() => {
    if (!activo) return;
    if (ubicacion.estado === 'inactiva') pedir();
    let cancelado = false;
    const ahora = Date.now();
    const texto = localStorage.getItem(COORDENADAS_LOCALES.claveAlmacenamiento);
    const guardadas = leerGuardadas(texto, ahora);
    const todos = [...new Set(beneficios.flatMap((b) => placeIdsDe(b)))];
    const faltan = todos.filter((id) => !guardadas[id]);
    setCoordenadas(guardadas);
    if (!faltan.length) return;
    if (!CLAVE_PLACES) {
      setErrorCoordenadas('Falta la clave de Google Places.');
      return;
    }
    setCargando(true);
    void pedirCoordenadas(faltan, CLAVE_PLACES).then(({ puntos, fallidos }) => {
      if (cancelado) return;
      const juntas = { ...guardadas, ...puntos };
      // El plazo de 30 días corre desde la tanda más antigua guardada.
      const t = Object.keys(guardadas).length ? (JSON.parse(texto ?? '{}').t ?? ahora) : ahora;
      localStorage.setItem(COORDENADAS_LOCALES.claveAlmacenamiento, serializar(juntas, t));
      setCoordenadas(juntas);
      setCargando(false);
      if (fallidos && !Object.keys(puntos).length) setErrorCoordenadas('Google no respondió (puede ser el tope diario).');
    });
    return () => {
      cancelado = true;
    };
    // Las coordenadas se piden al activarse; los beneficios no cambian durante la sesión.
  }, [activo]);

  const desde = ubicacion.estado === 'ok' ? ubicacion.coordenadas : null;

  /** Distancia (m) al local más cercano del beneficio; `null` si no se puede saber. */
  const distancia = useCallback(
    (b: Beneficio): number | null => {
      if (!desde) return null;
      let mejor: number | null = null;
      for (const id of placeIdsDe(b)) {
        const c = coordenadas[id];
        if (!c) continue;
        const d = distanciaMetros(desde, c);
        if (mejor === null || d < mejor) mejor = d;
      }
      return mejor;
    },
    [desde, coordenadas],
  );

  const estado: EstadoCercania = !activo
    ? 'inactiva'
    : ubicacion.estado === 'error' || (errorCoordenadas && !Object.keys(coordenadas).length)
      ? 'error'
      : ubicacion.estado === 'ok' && !cargando
        ? 'lista'
        : 'buscando';
  const mensaje = ubicacion.estado === 'error' ? ubicacion.mensaje : errorCoordenadas;

  return useMemo(() => ({ estado, mensaje, distancia, reintentar: pedir }), [estado, mensaje, distancia, pedir]);
}
