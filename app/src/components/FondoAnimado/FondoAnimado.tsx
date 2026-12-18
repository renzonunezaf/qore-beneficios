/**
 * Fondo de la app: manchas de color muy difuminadas (azul, morado, coral y lavanda, los
 * tonos del sitio de Qore) que se desplazan lentamente, más dos destellos de cuatro puntas.
 * Es decorativo (aria-hidden) y se detiene si el sistema pide reducir el movimiento.
 */
import estilos from './FondoAnimado.module.css';

/** Destello de cuatro puntas (forma propia, dibujada a mano). */
function Destello({ clase }: { clase: string }) {
  return (
    <svg className={clase} viewBox="0 0 100 100" aria-hidden>
      <path d="M50 0 C54 38 62 46 100 50 C62 54 54 62 50 100 C46 62 38 54 0 50 C38 46 46 38 50 0 Z" />
    </svg>
  );
}

export function FondoAnimado() {
  return (
    <div className={estilos.fondo} aria-hidden>
      <span className={`${estilos.mancha} ${estilos.azul}`} />
      <span className={`${estilos.mancha} ${estilos.morado}`} />
      <span className={`${estilos.mancha} ${estilos.coral}`} />
      <span className={`${estilos.mancha} ${estilos.azul2}`} />
      <span className={`${estilos.mancha} ${estilos.coral2}`} />
      <Destello clase={`${estilos.destello} ${estilos.destello1}`} />
      <Destello clase={`${estilos.destello} ${estilos.destello2}`} />
      <span className={estilos.grano} />
    </div>
  );
}
