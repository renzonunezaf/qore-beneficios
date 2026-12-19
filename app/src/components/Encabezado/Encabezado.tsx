/**
 * Barra superior fija: marca de la app, navegación (opcional) y acciones.
 */
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { APP } from '@/config/app';
import estilos from './Encabezado.module.css';

/** Id del contenedor del encabezado donde una pantalla puede poner sus controles (portal). */
export const ID_RANURA_ENCABEZADO = 'ranura-encabezado';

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
        {/* Ranura que llena cada pantalla (el listado pone aquí búsqueda, filtros y menú). */}
        <div id={ID_RANURA_ENCABEZADO} className={estilos.ranura} />
        {acciones && <div className={estilos.acciones}>{acciones}</div>}
      </div>
    </header>
  );
}
