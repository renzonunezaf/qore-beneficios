/**
 * Estado vacío (sin resultados) con acción opcional.
 */
import type { ReactNode } from 'react';
import { SearchX } from 'lucide-react';
import estilos from './Vacio.module.css';

interface Props {
  titulo: string;
  texto?: string;
  accion?: ReactNode;
}

export function Vacio({ titulo, texto, accion }: Props) {
  return (
    <div className={estilos.vacio}>
      <span className={estilos.icono}>
        <SearchX size={26} aria-hidden />
      </span>
      <h2 className={estilos.titulo}>{titulo}</h2>
      {texto && <p className={estilos.texto}>{texto}</p>}
      {accion}
    </div>
  );
}
