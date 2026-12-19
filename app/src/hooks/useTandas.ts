/**
 * Dibujo por tandas de una lista larga.
 *
 * Al entrar se dibujan `inicial` elementos; cuando el usuario se acerca al final (un
 * centinela invisible entra en el margen), se agregan `tanda` más. Así entrar al listado
 * en el celular no tiene que construir las ~190 tarjetas de una vez.
 *
 * `clave` identifica la lista (filtros, orden y vista): si cambia, se vuelve a la primera
 * tanda. Lo ya mostrado para cada clave se recuerda mientras la pestaña esté abierta, para
 * que al volver desde una ficha la lista tenga el mismo largo y el navegador pueda
 * devolver al usuario a donde estaba.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

const recordadas = new Map<string, number>();

export function useTandas(total: number, inicial: number, tanda: number, margen: string, clave: string) {
  const [estado, setEstado] = useState(() => ({ clave, visibles: Math.max(inicial, recordadas.get(clave) ?? 0) }));
  const observador = useRef<IntersectionObserver | null>(null);

  // Otra lista (búsqueda, filtros, orden): se empieza por la tanda inicial o lo recordado.
  let visibles = estado.visibles;
  if (estado.clave !== clave) {
    visibles = Math.max(inicial, recordadas.get(clave) ?? 0);
    setEstado({ clave, visibles });
  }

  useEffect(() => {
    recordadas.set(clave, visibles);
  }, [clave, visibles]);

  /** Ref del centinela: se coloca después del último elemento dibujado. */
  const centinela = useCallback(
    (nodo: HTMLElement | null) => {
      observador.current?.disconnect();
      observador.current = null;
      if (!nodo) return;
      observador.current = new IntersectionObserver(
        (entradas) => {
          if (entradas.some((e) => e.isIntersecting)) {
            setEstado((e) => ({ ...e, visibles: Math.min(e.visibles + tanda, total) }));
          }
        },
        { rootMargin: `0px 0px ${margen} 0px` },
      );
      observador.current.observe(nodo);
    },
    // `visibles` en las dependencias: tras cada tanda se vuelve a observar, y si el centinela
    // sigue dentro del margen (desplazamiento rápido) llega otra tanda sin esperar.
    [tanda, total, margen, visibles],
  );

  useEffect(() => () => observador.current?.disconnect(), []);

  const cantidad = Math.min(visibles, total);
  return { cantidad, hayMas: cantidad < total, centinela };
}
