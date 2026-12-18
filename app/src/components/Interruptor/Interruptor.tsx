/**
 * Interruptor encendido/apagado con etiqueta.
 */
import { useId } from 'react';
import estilos from './Interruptor.module.css';

interface Props {
  activo: boolean;
  alCambiar: (activo: boolean) => void;
  etiqueta: string;
  ayuda?: string;
}

export function Interruptor({ activo, alCambiar, etiqueta, ayuda }: Props) {
  const id = useId();
  return (
    <div className={estilos.fila}>
      <label htmlFor={id} className={estilos.textos}>
        <span className={estilos.etiqueta}>{etiqueta}</span>
        {ayuda && <span className={estilos.ayuda}>{ayuda}</span>}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={activo}
        className={estilos.interruptor}
        onClick={() => alCambiar(!activo)}
      >
        <span className={estilos.perilla} />
      </button>
    </div>
  );
}
