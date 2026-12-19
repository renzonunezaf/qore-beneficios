/**
 * Ubicación del usuario bajo demanda (el navegador pide permiso al usarla).
 * No se guarda: solo vive mientras la ficha está abierta.
 */
import { useCallback, useState } from 'react';
import type { Coordenadas } from '@/types/lugares';

export type EstadoUbicacion =
  | { estado: 'inactiva' }
  | { estado: 'buscando' }
  | { estado: 'ok'; coordenadas: Coordenadas }
  | { estado: 'error'; mensaje: string };

const MENSAJES: Record<number, string> = {
  1: 'No diste permiso para usar tu ubicación.',
  2: 'No se pudo determinar tu ubicación.',
  3: 'La ubicación tardó demasiado.',
};

export function useUbicacion() {
  const [ubicacion, setUbicacion] = useState<EstadoUbicacion>({ estado: 'inactiva' });

  const pedir = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setUbicacion({ estado: 'error', mensaje: 'Tu navegador no permite obtener la ubicación.' });
      return;
    }
    setUbicacion({ estado: 'buscando' });
    navigator.geolocation.getCurrentPosition(
      (p) => setUbicacion({ estado: 'ok', coordenadas: { lat: p.coords.latitude, lng: p.coords.longitude } }),
      (e) => setUbicacion({ estado: 'error', mensaje: MENSAJES[e.code] ?? MENSAJES[2]! }),
      // Con GPS y sin reutilizar una ubicación anterior: la aproximada (por red) puede errar
      // por varias cuadras y desordenar la cercanía.
      { enableHighAccuracy: true, timeout: 20_000, maximumAge: 0 },
    );
  }, []);

  return { ubicacion, pedir };
}
