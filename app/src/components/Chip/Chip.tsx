/**
 * Chip seleccionable (botón con estado activo), con contador opcional.
 */
import type { ReactNode } from 'react';
import estilos from './Chip.module.css';

interface Props {
  activo: boolean;
  alCambiar: () => void;
  children: ReactNode;
  /** Cantidad de beneficios con esta opción (se muestra atenuada). */
  cantidad?: number;
  icono?: ReactNode;
  deshabilitado?: boolean;
}

export function Chip({ activo, alCambiar, children, cantidad, icono, deshabilitado }: Props) {
  return (
    <button
      type="button"
      className={estilos.chip}
      aria-pressed={activo}
      disabled={deshabilitado}
      onClick={alCambiar}
    >
      {icono}
      <span>{children}</span>
      {cantidad !== undefined && <span className={`${estilos.cantidad} num`}>{cantidad}</span>}
    </button>
  );
}
