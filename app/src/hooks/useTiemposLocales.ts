/**
 * Distancia y tiempo desde el punto de partida hasta cada local de una lista (ventana de
 * locales y ficha). Se pide a Google por la dirección investigada, así funciona aunque el
 * local no esté mapeado:
 *  - en auto, con tráfico en vivo (el tiempo más realista);
 *  - si queda a menos de RUTAS.metrosAPie, también a pie, y se muestra ese.
 * Los resultados se reutilizan durante RUTAS.trafico.vigenciaMs desde el mismo punto, y cada
 * consulta pasa por el freno del navegador (lib/presupuestoGoogle.ts).
 */
import { useEffect, useState } from 'react';
import { CLAVE_PLACES, RUTAS } from '@/config/places';
import { puntoDePartida } from '@/lib/puntoDePartida';
import { pedirTiemposADirecciones, type ModoRuta, type TiempoDireccion } from '@/lib/rutas';

export interface TiempoLocal extends TiempoDireccion {
  modo: ModoRuta;
}

/** Máximo de locales por consulta (las cadenas tienen muchos). */
const MAX_LOCALES = 10;

/** Resultados por "punto|dirección", con su hora (el tráfico cambia). */
const memoria = new Map<string, { t: number; tiempo: TiempoLocal | null }>();

/** La dirección completa para Google (las sedes investigadas son de Lima). */
export const direccionParaGoogle = (direccion: string): string =>
  /\blima\b/i.test(direccion) ? `${direccion}, Perú` : `${direccion}, Lima, Perú`;

/**
 * @param direcciones direcciones de los locales (en el orden en que se muestran)
 * @param activo pedir solo mientras se muestran (p. ej. con la ventana abierta)
 * @returns el tiempo de cada dirección: `undefined` mientras se calcula, `null` si no hay
 */
export function useTiemposLocales(direcciones: ReadonlyArray<string | null>, activo: boolean) {
  const [tiempos, setTiempos] = useState<Record<string, TiempoLocal | null>>({});
  const clave = direcciones.join('|');

  useEffect(() => {
    const desde = puntoDePartida();
    if (!activo || !desde || !CLAVE_PLACES) return;
    const prefijo = `${desde.lat},${desde.lng}|`;
    const ahora = Date.now();
    const vigente = (d: string) => {
      const m = memoria.get(prefijo + d);
      return m && ahora - m.t < RUTAS.trafico.vigenciaMs ? m : null;
    };
    const unicas = [...new Set(direcciones.filter((d): d is string => Boolean(d)))].slice(0, MAX_LOCALES);
    const conocidos = Object.fromEntries(unicas.flatMap((d) => (vigente(d) ? [[d, vigente(d)!.tiempo]] : [])));
    setTiempos(conocidos);
    const faltan = unicas.filter((d) => !vigente(d));
    if (!faltan.length) return;

    let cancelado = false;
    const guardar = (d: string, tiempo: TiempoLocal | null) => {
      memoria.set(prefijo + d, { t: ahora, tiempo });
      if (!cancelado) setTiempos((p) => ({ ...p, [d]: tiempo }));
    };
    void (async () => {
      try {
        const auto = await pedirTiemposADirecciones(desde, faltan.map(direccionParaGoogle), CLAVE_PLACES, 'DRIVE');
        const cerca = faltan.filter((_, i) => (auto[i]?.metros ?? Infinity) <= RUTAS.metrosAPie);
        const pie = cerca.length
          ? await pedirTiemposADirecciones(desde, cerca.map(direccionParaGoogle), CLAVE_PLACES, 'WALK').catch(() => cerca.map(() => null))
          : [];
        faltan.forEach((d, i) => {
          const p = pie[cerca.indexOf(d)];
          const a = auto[i];
          guardar(d, p ? { ...p, modo: 'WALK' } : a ? { ...a, modo: 'DRIVE' } : null);
        });
      } catch {
        // Freno, tope diario o error: sin tiempos (la lista se muestra igual).
        if (!cancelado) setTiempos((p) => ({ ...p, ...Object.fromEntries(faltan.map((d) => [d, null])) }));
      }
    })();
    return () => {
      cancelado = true;
    };
    // `clave` resume las direcciones.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave, activo]);

  return tiempos;
}
