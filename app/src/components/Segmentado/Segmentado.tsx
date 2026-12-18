/**
 * Control segmentado de opción única (equivale a un grupo de radios).
 */
import estilos from './Segmentado.module.css';

interface Opcion<T extends string> {
  valor: T;
  etiqueta: string;
}

interface Props<T extends string> {
  opciones: ReadonlyArray<Opcion<T>>;
  valor: T;
  alCambiar: (valor: T) => void;
  etiqueta: string;
  /** Ocupa todo el ancho disponible, con opciones del mismo tamaño. */
  completo?: boolean;
}

export function Segmentado<T extends string>({ opciones, valor, alCambiar, etiqueta, completo }: Props<T>) {
  return (
    <div className={estilos.grupo} role="radiogroup" aria-label={etiqueta} data-completo={completo}>
      {opciones.map((o) => (
        <button
          key={o.valor}
          type="button"
          role="radio"
          aria-checked={o.valor === valor}
          className={estilos.opcion}
          onClick={() => alCambiar(o.valor)}
        >
          {o.etiqueta}
        </button>
      ))}
    </div>
  );
}
