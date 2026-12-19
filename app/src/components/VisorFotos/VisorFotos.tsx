/**
 * Visor de fotos ampliadas (cuadro de diálogo modal).
 * - Escritorio: casi toda la ventana. Celular: pantalla completa.
 * - Flechas en pantalla y del teclado (← →), deslizar con el dedo, Escape o ✕ para cerrar.
 * Lo usan las fotos del sitio oficial y las de Google Maps.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, X } from 'lucide-react';
import { TEXTOS_VISOR as T } from '@/config/textos';
import estilos from './VisorFotos.module.css';

export interface FotoVisor {
  src: string;
  alt: string;
  /** Texto bajo la foto (tipo, descripción, autor…). */
  pie?: ReactNode;
  /** Enlace a la fuente de la foto. */
  enlace?: { url: string; texto: string };
  /** Pedir la imagen sin Referer (sitios que bloquean el enlace desde otros dominios). */
  sinReferrer?: boolean;
}

interface Props {
  fotos: readonly FotoVisor[];
  indice: number;
  cambiar: (i: number) => void;
  cerrar: () => void;
}

/** Distancia mínima (px) del deslizamiento para cambiar de foto. */
const UMBRAL_DESLIZAR = 50;

export function VisorFotos({ fotos, indice, cambiar, cerrar }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const inicioToque = useRef<number | null>(null);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  const f = fotos[indice];
  if (!f) return null;
  const mover = (d: number) => cambiar((indice + d + fotos.length) % fotos.length);
  const varias = fotos.length > 1;

  return (
    <dialog
      ref={ref}
      className={estilos.visor}
      onClose={cerrar}
      onClick={(e) => e.target === e.currentTarget && cerrar()}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') mover(-1);
        if (e.key === 'ArrowRight') mover(1);
      }}
      onTouchStart={(e) => (inicioToque.current = e.touches[0]?.clientX ?? null)}
      onTouchEnd={(e) => {
        const inicio = inicioToque.current;
        const fin = e.changedTouches[0]?.clientX;
        inicioToque.current = null;
        if (!varias || inicio === null || fin === undefined) return;
        if (fin - inicio > UMBRAL_DESLIZAR) mover(-1);
        if (inicio - fin > UMBRAL_DESLIZAR) mover(1);
      }}
    >
      <figure>
        <div className={estilos.marco}>
          <img key={f.src} src={f.src} alt={f.alt} referrerPolicy={f.sinReferrer ? 'no-referrer' : undefined} />
        </div>
        <figcaption>
          <span className={estilos.pie}>{f.pie}</span>
          <span className={estilos.acciones}>
            {varias && <span className="num">{T.posicion(indice + 1, fotos.length)}</span>}
            {f.enlace && (
              <a href={f.enlace.url} target="_blank" rel="noreferrer">
                {f.enlace.texto} <ExternalLink size={12} aria-hidden />
              </a>
            )}
          </span>
        </figcaption>
      </figure>
      {varias && (
        <>
          <button type="button" className={estilos.flechaIzq} onClick={() => mover(-1)} aria-label={T.anterior}>
            <ChevronLeft size={24} aria-hidden />
          </button>
          <button type="button" className={estilos.flechaDer} onClick={() => mover(1)} aria-label={T.siguiente}>
            <ChevronRight size={24} aria-hidden />
          </button>
        </>
      )}
      <button type="button" className={estilos.cerrar} onClick={cerrar} aria-label={T.cerrar}>
        <X size={20} aria-hidden />
      </button>
    </dialog>
  );
}
