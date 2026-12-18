/**
 * Imagen del beneficio tomada del sitio del BCP (`urlImagen`).
 * Si no hay imagen o no carga (sin conexión, enlace roto), se muestra el monograma.
 */
import { useState } from 'react';
import { Avatar } from '@/components/Avatar/Avatar';
import estilos from './ImagenComercio.module.css';

interface Props {
  url: string | null;
  nombre: string;
  /** Portada de tarjeta (apaisada) o miniatura cuadrada para la tabla. */
  variante: 'portada' | 'miniatura';
}

export function ImagenComercio({ url, nombre, variante }: Props) {
  const [fallo, setFallo] = useState(false);
  const mostrarImagen = url !== null && !fallo;

  return (
    <div className={estilos.marco} data-variante={variante}>
      {mostrarImagen ? (
        <img
          src={url}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFallo(true)}
        />
      ) : (
        <Avatar nombre={nombre} tamano={variante === 'portada' ? 'lg' : 'sm'} />
      )}
    </div>
  );
}
