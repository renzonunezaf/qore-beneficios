/**
 * Cercanía para el listado. Al elegir "Más cercano":
 *  1. Pide la ubicación del usuario (GPS, sin reutilizar una anterior).
 *  2. Toma las coordenadas de todos los locales mapeados (guardadas 30 días en el navegador).
 *  3. Calcula la distancia en línea recta al local más cercano de cada beneficio.
 *  4. Para los más cercanos (los primeros 25), pide a Google Routes la distancia y el tiempo
 *     reales (a pie hasta 2 km, en auto más allá) y los ordena por distancia por calles.
 *     El resto sigue por línea recta.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CLAVE_PLACES, COORDENADAS_LOCALES, RUTAS } from '@/config/places';
import { useUbicacion } from '@/hooks/useUbicacion';
import { leerGuardadas, pedirCoordenadas, serializar, type MapaCoordenadas } from '@/lib/coordenadas';
import { distanciaMetros } from '@/lib/distancia';
import { placeIdsDe } from '@/lib/lugaresMapeados';
import { pedirRutas, type ModoRuta, type Ruta } from '@/lib/rutas';
import type { Beneficio } from '@/types/beneficio';

export type EstadoCercania = 'inactiva' | 'buscando' | 'lista' | 'error';

/** Lo que se muestra en la tarjeta: en ruta (a pie o en auto) o, si no hay ruta, en línea recta. */
export interface Cercania {
  metros: number;
  /** Tiempo de viaje; `null` si es solo línea recta. */
  segundos: number | null;
  modo: ModoRuta | null;
}

/** Penalización para que los que solo tienen línea recta vayan después de los que tienen ruta. */
const SIN_RUTA = 10_000_000;

export function useCercania(beneficios: readonly Beneficio[], activo: boolean) {
  const { ubicacion, pedir } = useUbicacion();
  const [coordenadas, setCoordenadas] = useState<MapaCoordenadas>({});
  const [cargando, setCargando] = useState(false);
  const [errorCoordenadas, setErrorCoordenadas] = useState<string | null>(null);
  const [rutas, setRutas] = useState<Record<string, Ruta>>({});

  // Al activarse: pedir la ubicación y las coordenadas que falten.
  useEffect(() => {
    if (!activo) return;
    pedir();
    setRutas({});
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
    // Se pide al activarse; los beneficios no cambian durante la sesión.
  }, [activo]);

  const desde = ubicacion.estado === 'ok' ? ubicacion.coordenadas : null;

  // Local más cercano en línea recta de cada beneficio.
  const masCercano = useMemo(() => {
    const mapa = new Map<Beneficio, { id: string; metros: number }>();
    if (!desde) return mapa;
    for (const b of beneficios) {
      for (const id of placeIdsDe(b)) {
        const c = coordenadas[id];
        if (!c) continue;
        const metros = distanciaMetros(desde, c);
        const actual = mapa.get(b);
        if (!actual || metros < actual.metros) mapa.set(b, { id, metros });
      }
    }
    return mapa;
  }, [beneficios, coordenadas, desde]);

  // Rutas en auto a los locales más cercanos (una consulta por ubicación).
  useEffect(() => {
    if (!activo || !desde || cargando || !masCercano.size || !CLAVE_PLACES) return;
    // Los más cercanos en línea recta: a pie hasta RUTAS.metrosAPie, en auto los demás.
    const vistos = new Set<string>();
    const cercanos = [...masCercano.values()]
      .sort((a, z) => a.metros - z.metros)
      .filter((m) => !vistos.has(m.id) && vistos.add(m.id) && coordenadas[m.id])
      .slice(0, RUTAS.maxDestinos);
    const destinos = (lista: typeof cercanos) => lista.map((m) => ({ id: m.id, coordenadas: coordenadas[m.id]! }));
    const aPie = cercanos.filter((m) => m.metros <= RUTAS.metrosAPie);
    const enAuto = cercanos.filter((m) => m.metros > RUTAS.metrosAPie);
    let cancelado = false;
    Promise.all([
      pedirRutas(desde, destinos(aPie), CLAVE_PLACES, 'WALK'),
      pedirRutas(desde, destinos(enAuto), CLAVE_PLACES, 'DRIVE'),
    ])
      .then(([pie, auto]) => !cancelado && setRutas({ ...auto, ...pie }))
      .catch(() => {
        // Sin rutas (tope diario o error): se queda la línea recta.
      });
    return () => {
      cancelado = true;
    };
  }, [activo, desde, cargando, masCercano, coordenadas]);

  /** Distancia a mostrar: en ruta si se calculó, si no en línea recta. */
  const cercania = useCallback(
    (b: Beneficio): Cercania | null => {
      const m = masCercano.get(b);
      if (!m) return null;
      const ruta = rutas[m.id];
      return ruta
        ? { metros: ruta.metros, segundos: ruta.segundos, modo: ruta.modo }
        : { metros: m.metros, segundos: null, modo: null };
    },
    [masCercano, rutas],
  );

  /** Clave de orden: distancia por calles si hay ruta; si no, va después, por línea recta. */
  const claveOrden = useCallback(
    (b: Beneficio): number | null => {
      const c = cercania(b);
      if (!c) return null;
      return c.segundos !== null ? c.metros : SIN_RUTA + c.metros;
    },
    [cercania],
  );

  const estado: EstadoCercania = !activo
    ? 'inactiva'
    : ubicacion.estado === 'error' || (errorCoordenadas && !Object.keys(coordenadas).length)
      ? 'error'
      : ubicacion.estado === 'ok' && !cargando
        ? 'lista'
        : 'buscando';
  const mensaje = ubicacion.estado === 'error' ? ubicacion.mensaje : errorCoordenadas;

  return useMemo(
    () => ({ estado, mensaje, cercania, claveOrden, reintentar: pedir }),
    [estado, mensaje, cercania, claveOrden, pedir],
  );
}
