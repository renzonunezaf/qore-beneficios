/**
 * Consulta /api/lugares (Worker → Google Places).
 *
 * Los resultados se guardan solo en memoria mientras la pestaña está abierta
 * (no en el navegador), para no repetir consultas pagadas al volver a una ficha
 * y respetar los términos de Google sobre almacenamiento.
 */
import { useEffect, useState } from 'react';
import { API } from '@/config/enlaces';
import type { Coordenadas, Lugar, RespuestaLugares } from '@/types/lugares';

export type EstadoLugares =
  | { estado: 'inactivo' }
  | { estado: 'cargando' }
  | { estado: 'ok'; lugares: Lugar[] }
  | { estado: 'sin-clave' }
  | { estado: 'error'; mensaje: string };

const enMemoria = new Map<string, RespuestaLugares>();

/** Redondea coordenadas (~1 km) para no enviar la ubicación exacta y aprovechar la memoria. */
const redondear = (n: number) => Math.round(n * 100) / 100;

function armarUrl(consulta: string, cerca: Coordenadas | null): string {
  const p = new URLSearchParams({ q: consulta });
  if (cerca) {
    p.set('lat', String(redondear(cerca.lat)));
    p.set('lng', String(redondear(cerca.lng)));
  }
  return `${API.lugares}?${p}`;
}

/**
 * @param consulta texto a buscar (`null` = no consultar)
 * @param cerca ubicación del usuario para priorizar locales cercanos
 */
export function useLugares(consulta: string | null, cerca: Coordenadas | null): EstadoLugares {
  const url = consulta ? armarUrl(consulta, cerca) : null;
  const [resultado, setResultado] = useState<{ url: string; respuesta: RespuestaLugares } | null>(null);

  useEffect(() => {
    if (!url || enMemoria.has(url)) return;
    const control = new AbortController();
    fetch(url, { signal: control.signal })
      .then(async (r) => (await r.json()) as RespuestaLugares)
      .catch((): RespuestaLugares | null =>
        control.signal.aborted ? null : { estado: 'error', mensaje: 'No se pudo conectar con el servidor.' },
      )
      .then((respuesta) => {
        if (!respuesta) return;
        // Los errores no se guardan: se reintenta en la próxima visita.
        if (respuesta.estado !== 'error') enMemoria.set(url, respuesta);
        setResultado({ url, respuesta });
      });
    return () => control.abort();
  }, [url]);

  if (!url) return { estado: 'inactivo' };
  const respuesta = enMemoria.get(url) ?? (resultado?.url === url ? resultado.respuesta : null);
  return respuesta ?? { estado: 'cargando' };
}
