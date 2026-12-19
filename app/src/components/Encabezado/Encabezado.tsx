/**
 * Barra superior fija: marca de la app, navegación (opcional) y acciones.
 */
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { APP } from '@/config/app';
import estilos from './Encabezado.module.css';

interface Props {
  /** Navegación principal (pestañas). */
  navegacion?: ReactNode;
  /** Acciones a la derecha (tema, nivel, etc.). */
  acciones?: ReactNode;
}

export function Encabezado({ navegacion, acciones }: Props) {
  return (
    <header className={estilos.encabezado}>
      <div className={estilos.contenido}>
        {/* La marca lleva a la pantalla inicial desde cualquier parte. */}
        <Link to="/" className={estilos.marca} aria-label={`${APP.nombre}: ir al inicio`}>
          <span className={estilos.logo} aria-hidden>
            Q
          </span>
          <span className={estilos.textos}>
            <span className={estilos.nombre}>{APP.nombre}</span>
            <span className={estilos.subtitulo}>{APP.subtitulo}</span>
          </span>
        </Link>
        {navegacion && <nav className={estilos.navegacion}>{navegacion}</nav>}
        <div className={estilos.acciones}>{acciones}</div>
      </div>
    </header>
  );
}
