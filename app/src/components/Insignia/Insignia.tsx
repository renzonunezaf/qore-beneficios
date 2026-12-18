/**
 * Insignia pequeña para estados (uso, exclusividad, ficha, alertas…).
 */
import type { ReactNode } from 'react';
import estilos from './Insignia.module.css';

export type TonoInsignia = 'neutro' | 'acento' | 'ahorro' | 'alerta' | 'peligro' | 'info' | 'sutil';

interface Props {
  tono?: TonoInsignia;
  icono?: ReactNode;
  children: ReactNode;
  titulo?: string;
}

export function Insignia({ tono = 'neutro', icono, children, titulo }: Props) {
  return (
    <span className={estilos.insignia} data-tono={tono} title={titulo}>
      {icono}
      {children}
    </span>
  );
}
