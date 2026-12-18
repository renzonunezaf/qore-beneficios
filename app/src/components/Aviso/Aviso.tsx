/**
 * Aviso destacado en una franja (información o advertencia).
 */
import type { ReactNode } from 'react';
import { Info, TriangleAlert } from 'lucide-react';
import estilos from './Aviso.module.css';

interface Props {
  tono?: 'info' | 'alerta';
  titulo: string;
  children?: ReactNode;
  accion?: ReactNode;
}

export function Aviso({ tono = 'info', titulo, children, accion }: Props) {
  const Icono = tono === 'alerta' ? TriangleAlert : Info;
  return (
    <div className={estilos.aviso} data-tono={tono} role={tono === 'alerta' ? 'alert' : 'status'}>
      <Icono size={18} className={estilos.icono} aria-hidden />
      <div className={estilos.texto}>
        <strong>{titulo}</strong>
        {children && <div className={estilos.detalle}>{children}</div>}
        {/* La acción va debajo del texto para no estrecharlo en pantallas angostas. */}
        {accion && <div className={estilos.accion}>{accion}</div>}
      </div>
    </div>
  );
}
