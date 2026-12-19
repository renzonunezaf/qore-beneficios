/**
 * Campo de búsqueda que responde al instante.
 *
 * El texto vive en un estado local (cada tecla se ve de inmediato) y se escribe en la URL
 * recién cuando se deja de escribir: cambiar la URL vuelve a dibujar toda la página, y
 * hacerlo en cada tecla trababa el campo en el celular.
 * Si la URL cambia por otro lado (chip "quitar", "Limpiar"), el campo se pone al día.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

export function useBusquedaFluida(textoUrl: string, escribirUrl: (texto: string) => void, esperaMs: number) {
  const [texto, setTexto] = useState(textoUrl);
  // Último valor que este hook escribió en la URL (para no "rebotar" su propio cambio).
  const escrito = useRef(textoUrl);
  const temporizador = useRef<number | undefined>(undefined);

  // Cambio externo de la URL: el campo adopta ese valor.
  useEffect(() => {
    if (textoUrl !== escrito.current) {
      escrito.current = textoUrl;
      window.clearTimeout(temporizador.current);
      setTexto(textoUrl);
    }
  }, [textoUrl]);

  const cambiar = useCallback(
    (nuevo: string) => {
      setTexto(nuevo);
      window.clearTimeout(temporizador.current);
      const escribir = () => {
        escrito.current = nuevo;
        escribirUrl(nuevo);
      };
      // Borrar del todo se escribe en seguida; lo demás, al dejar de escribir.
      if (nuevo === '') escribir();
      else temporizador.current = window.setTimeout(escribir, esperaMs);
    },
    [escribirUrl, esperaMs],
  );

  // Al salir de la pantalla, lo pendiente se descarta (la URL ya no es la del listado).
  useEffect(() => () => window.clearTimeout(temporizador.current), []);

  return [texto, cambiar] as const;
}
