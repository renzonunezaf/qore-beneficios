/**
 * Cercanía para el listado. Al elegir "Más cercano":
 *  1. Toma el punto de partida: el GPS (sin reutilizar una ubicación anterior) o el punto que
 *     el usuario eligió en el mapa (guardado en el navegador).
 *  2. Lee las coordenadas de los locales mapeados (public/coordenadas.json, generado al publicar).
 *  3. Calcula la distancia en línea recta al local más cercano de cada beneficio.
 *  4. Para los más cercanos de lo que se está viendo (los primeros 25 tras los filtros), pide a
 *     Google Routes la distancia y el tiempo reales (a pie hasta 2 km, en auto más allá; sin
 *     tráfico en vivo) y los ordena por distancia por calles. El resto sigue por línea recta.
 *     Las rutas ya pedidas desde el mismo punto se reutilizan mientras la página siga abierta:
 *     al cambiar de filtro solo se piden los locales nuevos.
 *  5. Tráfico aproximado: unas pocas rutas de muestra con tráfico (una por dirección) dan un
 *     factor que se aplica a los tiempos en auto de esa dirección (lib/trafico.ts). Se
 *     reutiliza 15 minutos desde el mismo punto.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CLAVE_PLACES, COORDENADAS_LOCALES, RUTAS } from '@/config/places';
import { UBICACION } from '@/config/ubicacion';
import { useUbicacion } from '@/hooks/useUbicacion';
import { leerGuardadas, type MapaCoordenadas } from '@/lib/coordenadas';
import { leerOrigen, serializarOrigen, type Origen } from '@/lib/origen';
import { distanciaMetros } from '@/lib/distancia';
import { placeIdsDe } from '@/lib/lugaresMapeados';
import { recordarPuntoDePartida } from '@/lib/puntoDePartida';
import { pedirMuestrasTrafico, pedirRutas, type ModoRuta, type Ruta } from '@/lib/rutas';
import { elegirMuestras, factorDe, factorPara, rumbo, type FactorDireccion } from '@/lib/trafico';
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

/**
 * Locales a los que pedir ruta: el más cercano de cada beneficio de `enfoque` (lo que se está
 * viendo), sin repetir local, ordenados por línea recta y hasta `max`.
 */
export function destinosParaRutas<B>(
  enfoque: readonly B[],
  masCercano: ReadonlyMap<B, { id: string; metros: number }>,
  max: number,
): Array<{ id: string; metros: number }> {
  const porId = new Map<string, { id: string; metros: number }>();
  for (const b of enfoque) {
    const m = masCercano.get(b);
    if (m && !porId.has(m.id)) porId.set(m.id, m);
  }
  return [...porId.values()].sort((a, z) => a.metros - z.metros).slice(0, max);
}

/** Rutas calculadas desde un punto de partida (clave "lat,lng"). */
interface RutasDesde {
  desde: string;
  porId: Record<string, Ruta>;
}

function leerOrigenGuardado(): Origen {
  try {
    return leerOrigen(localStorage.getItem(UBICACION.claveAlmacenamiento));
  } catch {
    return { modo: 'gps' };
  }
}

/**
 * @param beneficios todos los beneficios (para la distancia de cada uno)
 * @param enfoque los que se están viendo (filtrados): a sus locales más cercanos se les pide ruta
 */
export function useCercania(beneficios: readonly Beneficio[], activo: boolean, enfoque: readonly Beneficio[] = beneficios) {
  const { ubicacion: gps, pedir: pedirGps } = useUbicacion();
  const [origen, setOrigen] = useState<Origen>(leerOrigenGuardado);
  const [coordenadas, setCoordenadas] = useState<MapaCoordenadas>({});
  const [cargando, setCargando] = useState(false);
  const [errorCoordenadas, setErrorCoordenadas] = useState<string | null>(null);
  const [rutas, setRutas] = useState<RutasDesde>({ desde: '', porId: {} });
  const [trafico, setTrafico] = useState<{ desde: string; factores: FactorDireccion[] }>({ desde: '', factores: [] });
  /** Última vez que se pidieron muestras de tráfico (y desde dónde): una vez cada 15 minutos. */
  const traficoPedido = useRef<{ desde: string; t: number }>({ desde: '', t: 0 });
  /** Locales ya pedidos desde el punto actual (con o sin respuesta), para no volver a pedirlos. */
  const pedidas = useRef<{ desde: string; ids: Set<string> }>({ desde: '', ids: new Set() });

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

  const claveDesde = desde ? `${desde.lat},${desde.lng}` : '';
  // Para otras partes de la app (ventana de locales): el punto de partida actual.
  useEffect(() => recordarPuntoDePartida(desde), [desde]);

  // Rutas a los locales más cercanos de lo que se está viendo; solo los aún no pedidos.
  useEffect(() => {
    if (!activo || !desde || cargando || !masCercano.size || !CLAVE_PLACES) return;
    if (pedidas.current.desde !== claveDesde) pedidas.current = { desde: claveDesde, ids: new Set() };
    const yaPedidas = pedidas.current.ids;
    const nuevos = destinosParaRutas(enfoque, masCercano, RUTAS.maxDestinos).filter(
      (m) => !yaPedidas.has(m.id) && coordenadas[m.id],
    );
    if (!nuevos.length) return;
    nuevos.forEach((m) => yaPedidas.add(m.id));
    const destinos = (lista: typeof nuevos) => lista.map((m) => ({ id: m.id, coordenadas: coordenadas[m.id]! }));
    const pedir = (lista: typeof nuevos, modo: ModoRuta) =>
      pedirRutas(desde, destinos(lista), CLAVE_PLACES, modo).catch(() => {
        // Sin rutas (freno, tope diario o error): se queda la línea recta y se podrán volver a pedir.
        lista.forEach((m) => yaPedidas.delete(m.id));
        return {} as Record<string, Ruta>;
      });
    void Promise.all([
      pedir(nuevos.filter((m) => m.metros <= RUTAS.metrosAPie), 'WALK'),
      pedir(nuevos.filter((m) => m.metros > RUTAS.metrosAPie), 'DRIVE'),
    ]).then(([pie, auto]) => {
      if (!Object.keys(pie).length && !Object.keys(auto).length) return;
      // Las respuestas se guardan con su punto de partida: si el punto cambió, no se mezclan.
      setRutas((previas) => ({
        desde: claveDesde,
        porId: { ...(previas.desde === claveDesde ? previas.porId : {}), ...auto, ...pie },
      }));
    });
  }, [activo, desde, claveDesde, cargando, masCercano, coordenadas, enfoque]);

  // Tráfico aproximado: muestras con tráfico, una por dirección, entre los destinos en auto.
  useEffect(() => {
    if (!activo || !desde || cargando || !masCercano.size || !CLAVE_PLACES) return;
    const ahora = Date.now();
    const previo = traficoPedido.current;
    if (previo.desde === claveDesde && ahora - previo.t < RUTAS.trafico.vigenciaMs) return;
    const enAuto = destinosParaRutas(enfoque, masCercano, RUTAS.maxDestinos).flatMap((m) => {
      const c = coordenadas[m.id];
      return c && m.metros > RUTAS.metrosAPie ? [{ ...m, coordenadas: c }] : [];
    });
    if (!enAuto.length) return;
    // Se marca antes de pedir: si falla, no se reintenta hasta que venza (sin bucles).
    traficoPedido.current = { desde: claveDesde, t: ahora };
    const muestras = elegirMuestras(desde, enAuto);
    pedirMuestrasTrafico(desde, muestras, CLAVE_PLACES)
      .then((r) => {
        const factores = muestras.flatMap((m) => {
          const x = r[m.id];
          const f = x ? factorDe(x.segundos, x.segundosSinTrafico) : null;
          return f ? [{ rumbo: rumbo(desde, m.coordenadas), factor: f }] : [];
        });
        if (factores.length) setTrafico({ desde: claveDesde, factores });
      })
      .catch(() => {
        // Sin tráfico (freno, tope o error): los tiempos quedan sin tráfico.
      });
  }, [activo, desde, claveDesde, cargando, masCercano, coordenadas, enfoque]);

  /** Distancia a mostrar: en ruta si se calculó, si no en línea recta. */
  const cercania = useCallback(
    (b: Beneficio): Cercania | null => {
      const m = masCercano.get(b);
      if (!m) return null;
      const ruta = rutas.desde === claveDesde ? rutas.porId[m.id] : undefined;
      if (!ruta) return { metros: m.metros, segundos: null, modo: null };
      // En auto, con el factor de tráfico de su dirección (si se midió desde este punto).
      const c = coordenadas[m.id];
      const factor =
        ruta.modo === 'DRIVE' && desde && c && trafico.desde === claveDesde ? factorPara(desde, c, trafico.factores) : 1;
      return { metros: ruta.metros, segundos: Math.round(ruta.segundos * factor), modo: ruta.modo };
    },
    [masCercano, rutas, claveDesde, coordenadas, desde, trafico],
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
