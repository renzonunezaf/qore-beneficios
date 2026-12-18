/**
 * Imagen del beneficio tomada del sitio del BCP (`urlImagen`).
 * - Aparece con un fundido suave al terminar de cargar (sobre un brillo de carga).
 * - Si no hay imagen o no carga (sin conexión, enlace roto), se muestra el monograma.
 * - `nombreTransicion` la vincula con la misma imagen en otra pantalla (View Transitions).
 */
import { useState } from 'react';
import { Avatar } from '@/components/Avatar/Avatar';
import estilos from './ImagenComercio.module.css';

interface Props {
  url: string | null;
  nombre: string;
  /** Portada de tarjeta (apaisada) o miniatura cuadrada para la tabla. */
  variante: 'portada' | 'miniatura';
  nombreTransicion?: string;
}

export function ImagenComercio({ url, nombre, variante, nombreTransicion }: Props) {
  const [fallo, setFallo] = useState(false);
  const [cargada, setCargada] = useState(false);
  const mostrarImagen = url !== null && !fallo;

  return (
    <div
      className={estilos.marco}
      data-variante={variante}
      data-cargando={mostrarImagen && !cargada}
      style={nombreTransicion ? { viewTransitionName: nombreTransicion } : undefined}
    >
      {mostrarImagen ? (
        <img
          src={url}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          data-cargada={cargada}
          onLoad={() => setCargada(true)}
          onError={() => setFallo(true)}
        />
      ) : (
        <Avatar nombre={nombre} tamano={variante === 'portada' ? 'lg' : 'sm'} />
      )}
    </div>
  );
}
