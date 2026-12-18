/**
 * Control deslizante de rango con dos manijas (mínimo y máximo).
 * Usa dos <input type="range"> superpuestos, por lo que es accesible con teclado.
 */
import estilos from './RangoDoble.module.css';

interface Props {
  min: number;
  max: number;
  paso: number;
  desde: number;
  hasta: number;
  alCambiar: (desde: number, hasta: number) => void;
  etiqueta: string;
  /** Formato del valor mostrado (p. ej. "40%"). */
  formato: (valor: number) => string;
}

export function RangoDoble({ min, max, paso, desde, hasta, alCambiar, etiqueta, formato }: Props) {
  const pos = (v: number) => ((v - min) / (max - min)) * 100;

  return (
    <div className={estilos.rango}>
      <div className={estilos.valores} aria-hidden>
        <span className="num">{formato(desde)}</span>
        <span className="num">{formato(hasta)}</span>
      </div>
      <div className={estilos.pista}>
        <span
          className={estilos.relleno}
          style={{ insetInlineStart: `${pos(desde)}%`, insetInlineEnd: `${100 - pos(hasta)}%` }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={paso}
          value={desde}
          aria-label={`${etiqueta}: mínimo`}
          aria-valuetext={formato(desde)}
          onChange={(e) => alCambiar(Math.min(Number(e.target.value), hasta), hasta)}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={paso}
          value={hasta}
          aria-label={`${etiqueta}: máximo`}
          aria-valuetext={formato(hasta)}
          onChange={(e) => alCambiar(desde, Math.max(Number(e.target.value), desde))}
        />
      </div>
    </div>
  );
}
