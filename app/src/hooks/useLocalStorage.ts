/**
 * Estado de React persistido en localStorage.
 *
 * - Valida lo leído con `esValido`; si no pasa, usa el valor inicial (protege ante datos viejos).
 * - Se sincroniza entre pestañas con el evento `storage`.
 */
import { useCallback, useEffect, useState } from 'react';

function leer<T>(clave: string, inicial: T, esValido: (v: unknown) => v is T): T {
  try {
    const crudo = window.localStorage.getItem(clave);
    if (crudo === null) return inicial;
    const valor: unknown = JSON.parse(crudo);
    return esValido(valor) ? valor : inicial;
  } catch {
    return inicial;
  }
}

export function useLocalStorage<T>(
  clave: string,
  inicial: T,
  esValido: (v: unknown) => v is T,
): [T, (valor: T | ((previo: T) => T)) => void] {
  const [valor, setValor] = useState<T>(() => leer(clave, inicial, esValido));

  const guardar = useCallback(
    (nuevo: T | ((previo: T) => T)) => {
      setValor((previo) => {
        const siguiente = typeof nuevo === 'function' ? (nuevo as (p: T) => T)(previo) : nuevo;
        try {
          window.localStorage.setItem(clave, JSON.stringify(siguiente));
        } catch {
          // Almacenamiento lleno o bloqueado: se mantiene solo en memoria.
        }
        return siguiente;
      });
    },
    [clave],
  );

  useEffect(() => {
    const alCambiar = (e: StorageEvent) => {
      if (e.key === clave) setValor(leer(clave, inicial, esValido));
    };
    window.addEventListener('storage', alCambiar);
    return () => window.removeEventListener('storage', alCambiar);
  }, [clave, inicial, esValido]);

  return [valor, guardar];
}
