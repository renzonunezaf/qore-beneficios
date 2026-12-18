/**
 * Monograma del comercio (iniciales sobre un color estable derivado del nombre).
 * Es el respaldo cuando la imagen del BCP no existe o no carga.
 */
import estilos from './Avatar.module.css';

/** Cantidad de colores de avatar definidos en tokens.css (--c-avatar-1 … -N). */
const COLORES_AVATAR = 6;

function iniciales(nombre: string): string {
  const palabras = nombre
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const [a = '', b = ''] = palabras;
  return (palabras.length > 1 ? a[0]! + b[0]! : a.slice(0, 2)).toUpperCase();
}

function indiceColor(nombre: string): number {
  let h = 0;
  for (const c of nombre) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return (h % COLORES_AVATAR) + 1;
}

interface Props {
  nombre: string;
  tamano?: 'sm' | 'md' | 'lg';
}

export function Avatar({ nombre, tamano = 'md' }: Props) {
  return (
    <span
      className={estilos.avatar}
      data-tamano={tamano}
      style={{ ['--avatar' as string]: `var(--c-avatar-${indiceColor(nombre)})` }}
      aria-hidden
    >
      {iniciales(nombre)}
    </span>
  );
}
