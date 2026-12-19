/**
 * Cercanía para el listado. Al elegir "Más cercano":
 *  1. Toma el punto de partida: el GPS (sin reutilizar una ubicación anterior) o el punto que
 *     el usuario eligió en el mapa (guardado en el navegador).
 *  2. Lee las coordenadas de los locales mapeados (public/coordenadas.json, generado al publicar).
 *  3. Calcula la distancia en línea recta al local más cercano de cada beneficio.
 *  4. Para los más cercanos (los primeros 25), pide a Google Routes la distancia y el tiempo
 *     reales (a pie hasta 2 km, en auto más allá) y los ordena por distancia por calles.
 *     El resto sigue por línea recta.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CLAVE_PLACES, COORDENADAS_LOCALES, RUTAS } from '@/config/places';
import { UBICACION } from '@/config/ubicacion';
import { useUbicacion } from '@/hooks/useUbicacion';
import { leerGuardadas, type MapaCoordenadas } from '@/lib/coordenadas';
import { leerOrigen, serializarOrigen, type Origen } from '@/lib/origen';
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

/** Coordenadas leídas una vez por sesión (el archivo es el mismo para todos). */
let archivoCoordenadas: Promise<MapaCoordenadas> | null = null;
function cargarCoordenadas(): Promise<MapaCoordenadas> {
  archivoCoordenadas ??= fetch(`${import.meta.env.BASE_URL}${COORDENADAS_LOCALES.archivo}`)
    .then((r) => (r.ok ? r.text() : null))
    .then((texto) => leerGuardadas(texto, Date.now()))
    .catch(() => ({}));
  return archivoCoordenadas.then((c) => {
    // Si vino vacío (sin red, por ejemplo), se reintenta la próxima vez.
    if (!Object.keys(c).length) archivoCoordenadas = null;
    return c;
  });
}

function leerOrigenGuardado(): Origen {
  try {
    return leerOrigen(localStorage.getItem(UBICACION.claveAlmacenamiento));
  } catch {
    return { modo: 'gps' };
  }
}

export function useCercania(beneficios: readonly Beneficio[], activo: boolean) {
  const { ubicacion: gps, pedir: pedirGps } = useUbicacion();
  const [origen, setOrigen] = useState<Origen>(leerOrigenGuardado);
  const [coordenadas, setCoordenadas] = useState<MapaCoordenadas>({});
  const [cargando, setCargando] = useState(false);
  const [errorCoordenadas, setErrorCoordenadas] = useState<string | null>(null);
  const [rutas, setRutas] = useState<Record<string, Ruta>>({});

  // Al activarse: leer las coordenadas de los locales.
  useEffect(() => {
    if (!activo) return;
    let cancelado = false;
    setCargando(true);
    setErrorCoordenadas(null);
    void cargarCoordenadas().then((c) => {
      if (cancelado) return;
      setCoordenadas(c);
      setCargando(false);
      if (!Object.keys(c).length) setErrorCoordenadas('Las ubicaciones de los locales aún no están listas (se completan solas cada día a las 6:00).');
    });
    return () => {
      cancelado = true;
    };
  }, [activo]);

  // Con GPS: pedir la ubicación al activarse (o al volver a GPS).
  useEffect(() => {
    if (activo && origen.modo === 'gps') pedirGps();
  }, [activo, origen.modo, pedirGps]);

  /** Cambia el punto de partida y lo guarda. */
  const elegirOrigen = useCallback((o: Origen) => {
    try {
      localStorage.setItem(UBICACION.claveAlmacenamiento, serializarOrigen(o));
    } catch {
      // Sin almacenamiento: vale solo para esta visita.
    }
    setRutas({});
    setOrigen(o);
    if (o.modo === 'gps') pedirGps();
  }, [pedirGps]);

  const ubicacion = origen.modo === 'manual' ? ({ estado: 'ok', coordenadas: origen.coordenadas } as const) : gps;
  const coordOrigen = ubicacion.estado === 'ok' ? ubicacion.coordenadas : null;
  // Estable mientras el punto no cambie (evita volver a pedir rutas en cada render).
  const desde = useMemo(() => coordOrigen, [coordOrigen?.lat, coordOrigen?.lng]);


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
    : ubicacion.estado === 'error' || errorCoordenadas
      ? 'error'
      : ubicacion.estado === 'ok' && !cargando
        ? 'lista'
        : 'buscando';
  const mensaje = ubicacion.estado === 'error' ? ubicacion.mensaje : errorCoordenadas;

  const reintentar = useCallback(() => {
    archivoCoordenadas = null;
    setErrorCoordenadas(null);
    setCargando(true);
    void cargarCoordenadas().then((c) => {
      setCoordenadas(c);
      setCargando(false);
      if (!Object.keys(c).length) setErrorCoordenadas('Las ubicaciones de los locales aún no están listas (se completan solas cada día a las 6:00).');
    });
    if (origen.modo === 'gps') pedirGps();
  }, [origen.modo, pedirGps]);

  return useMemo(
    () => ({ estado, mensaje, cercania, claveOrden, reintentar, origen, elegirOrigen, desde }),
    [estado, mensaje, cercania, claveOrden, reintentar, origen, elegirOrigen, desde],
  );
}
