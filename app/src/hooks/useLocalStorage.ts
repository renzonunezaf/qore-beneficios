/**
 * Estado de React persistido en localStorage.
 *
 * - Valida lo leído con `esValido`; si no pasa, usa el valor inicial (protege ante datos viejos).
 * - Todos los componentes que usan la misma clave se mantienen sincronizados, en la misma
 *   pestaña (evento propio) y entre pestañas (evento `storage`).
 */
import { useCallback, useEffect, useRef, useState } from 'react';

/** Evento interno para avisar cambios dentro de la misma pestaña. */
const EVENTO_LOCAL = 'qore:almacenamiento';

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
  const actual = useRef(valor);
  actual.current = valor;

  const guardar = useCallback(
    (nuevo: T | ((previo: T) => T)) => {
      const siguiente = typeof nuevo === 'function' ? (nuevo as (p: T) => T)(actual.current) : nuevo;
      actual.current = siguiente;
      setValor(siguiente);
      try {
        window.localStorage.setItem(clave, JSON.stringify(siguiente));
      } catch {
        // Almacenamiento lleno o bloqueado: se mantiene solo en memoria.
      }
      window.dispatchEvent(new CustomEvent<string>(EVENTO_LOCAL, { detail: clave }));
    },
    [clave],
  );

  useEffect(() => {
    const releer = () => setValor(leer(clave, inicial, esValido));
    const alCambiarOtraPestana = (e: StorageEvent) => e.key === clave && releer();
    const alCambiarEstaPestana = (e: Event) => (e as CustomEvent<string>).detail === clave && releer();
    window.addEventListener('storage', alCambiarOtraPestana);
    window.addEventListener(EVENTO_LOCAL, alCambiarEstaPestana);
    return () => {
      window.removeEventListener('storage', alCambiarOtraPestana);
      window.removeEventListener(EVENTO_LOCAL, alCambiarEstaPestana);
    };
  }, [clave, inicial, esValido]);

  return [valor, guardar];
}
