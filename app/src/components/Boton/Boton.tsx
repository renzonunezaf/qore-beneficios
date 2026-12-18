/**
 * Botón con variantes visuales.
 */
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import estilos from './Boton.module.css';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: 'primario' | 'secundario' | 'fantasma';
  tamano?: 'sm' | 'md';
  icono?: ReactNode;
  completo?: boolean;
}

export function Boton({
  variante = 'secundario',
  tamano = 'md',
  icono,
  completo,
  children,
  className,
  type = 'button',
  ...resto
}: Props) {
  return (
    <button
      type={type}
      className={`${estilos.boton} ${className ?? ''}`}
      data-variante={variante}
      data-tamano={tamano}
      data-completo={completo}
      {...resto}
    >
      {icono}
      {children}
    </button>
  );
}
