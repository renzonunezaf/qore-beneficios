/**
 * Fondo de la app, réplica del de Qore: manchas SÓLIDAS de color (azul #002A8D y morado
 * #684795 al 50 %, coral #FF623F al 30 %) difuminadas 90 px sobre #18191B, más un resplandor
 * lavanda y coral arriba a la derecha (donde Qore tiene sus destellos) y dos destellos de
 * cuatro puntas. Las manchas derivan muy lento; todo se detiene con movimiento reducido.
 */
import estilos from './FondoAnimado.module.css';

/** Manchas en orden de pintado (las últimas quedan encima). */
const MANCHAS = ['azul1', 'azul2', 'morado1', 'morado2', 'coral1', 'coral2', 'coral3', 'lavanda'] as const;

/** Destello de cuatro puntas (forma propia). */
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
      {MANCHAS.map((m) => (
        <span key={m} className={`${estilos.mancha} ${estilos[m]}`} />
      ))}
      <Destello clase={`${estilos.destello} ${estilos.destello1}`} />
      <Destello clase={`${estilos.destello} ${estilos.destello2}`} />
    </div>
  );
}
