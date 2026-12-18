/**
 * Número que "cuenta" hasta su valor al aparecer o cambiar (ease-out, ~0,7 s).
 * Respeta la preferencia de movimiento reducido (muestra el valor final directamente).
 * El valor final siempre está en el DOM para lectores de pantalla (aria-label).
 */
import { useEffect, useRef, useState } from 'react';

interface Props {
  valor: number;
  formato: (n: number) => string;
  /** Duración en milisegundos. */
  duracion?: number;
}

const reducirMovimiento = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function NumeroAnimado({ valor, formato, duracion = 700 }: Props) {
  const [mostrado, setMostrado] = useState(() => (reducirMovimiento() ? valor : 0));
  const anterior = useRef(mostrado);

  useEffect(() => {
    if (reducirMovimiento()) {
      setMostrado(valor);
      anterior.current = valor;
      return;
    }
    const desde = anterior.current;
    const inicio = performance.now();
    let cuadro = 0;
    const paso = (ahora: number) => {
      const t = Math.min(1, (ahora - inicio) / duracion);
      const suavizado = 1 - (1 - t) ** 3;
      const actual = desde + (valor - desde) * suavizado;
      setMostrado(t === 1 ? valor : actual);
      if (t < 1) cuadro = requestAnimationFrame(paso);
      else anterior.current = valor;
    };
    cuadro = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(cuadro);
  }, [valor, duracion]);

  // Mientras anima, se redondea para no mostrar decimales "bailando".
  const texto = formato(mostrado === valor ? valor : Math.round(mostrado));
  return <span aria-label={formato(valor)}>{texto}</span>;
}
