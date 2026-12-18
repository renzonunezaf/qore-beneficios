/**
 * Aviso destacado en una franja (información o advertencia).
 */
import type { ReactNode } from 'react';
import { Info, TriangleAlert, X } from 'lucide-react';
import estilos from './Aviso.module.css';

interface Props {
  tono?: 'info' | 'alerta';
  titulo: string;
  children?: ReactNode;
  accion?: ReactNode;
  /** Si se indica, el aviso muestra un botón para cerrarlo. */
  cerrar?: { alCerrar: () => void; etiqueta: string };
}

export function Aviso({ tono = 'info', titulo, children, accion, cerrar }: Props) {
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
      {cerrar && (
        <button type="button" className={estilos.cerrar} onClick={cerrar.alCerrar} aria-label={cerrar.etiqueta} title={cerrar.etiqueta}>
          <X size={16} aria-hidden />
        </button>
      )}
    </div>
  );
}
