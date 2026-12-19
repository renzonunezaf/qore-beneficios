/**
 * Locales de un restaurante en Google Places (consulta directa desde el navegador).
 *
 * Los resultados se guardan solo en memoria mientras la pestaña está abierta
 * (no en el navegador), para no repetir consultas pagadas al volver a una ficha
 * y respetar los términos de Google sobre almacenamiento.
 */
import { useEffect, useState } from 'react';
import { CLAVE_PLACES } from '@/config/places';
import { buscarLugares } from '@/lib/places';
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

/**
 * @param consulta texto a buscar (`null` = no consultar)
 * @param cerca ubicación del usuario para priorizar locales cercanos
 * @param maxResultados cuántos locales pedir (por defecto, los de la configuración)
 */
export function useLugares(consulta: string | null, cerca: Coordenadas | null, maxResultados?: number): EstadoLugares {
  const aprox = cerca ? { lat: redondear(cerca.lat), lng: redondear(cerca.lng) } : null;
  const clave = consulta ? JSON.stringify([consulta, aprox, maxResultados ?? null]) : null;
  const [resultado, setResultado] = useState<{ clave: string; respuesta: RespuestaLugares } | null>(null);

  useEffect(() => {
    if (!clave || !consulta || enMemoria.has(clave)) return;
    const control = new AbortController();
    buscarLugares(consulta, aprox, CLAVE_PLACES, { signal: control.signal, maxResultados })
      .then((respuesta) => {
        // Los errores no se guardan: se reintenta en la próxima visita.
        if (respuesta.estado !== 'error') enMemoria.set(clave, respuesta);
        setResultado({ clave, respuesta });
      })
      .catch(() => {
        /* consulta cancelada al salir de la ficha */
      });
    return () => control.abort();
    // Depende solo de `clave`, que ya contiene `consulta` y `aprox`.
  }, [clave]);

  if (!clave) return { estado: 'inactivo' };
  const respuesta = enMemoria.get(clave) ?? (resultado?.clave === clave ? resultado.respuesta : null);
  return respuesta ?? { estado: 'cargando' };
}
