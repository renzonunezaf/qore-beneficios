/**
 * Visor de fotos ampliadas (cuadro de diálogo modal).
 * - Escritorio: casi toda la ventana. Celular: pantalla completa.
 * - Flechas en pantalla y del teclado (← →), deslizar con el dedo, Escape o ✕ para cerrar.
 * - Tira de miniaturas abajo (tipo carrusel) para ver qué fotos hay y saltar a cualquiera; la
 *   actual queda resaltada y centrada. Las miniaturas usan la misma imagen ya cargada en la
 *   galería (o su versión pequeña), así no se piden fotos nuevas a Google.
 * Lo usan las fotos del sitio oficial y las de Google Maps.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, X } from 'lucide-react';
import { TEXTOS_VISOR as T } from '@/config/textos';
import estilos from './VisorFotos.module.css';

export interface FotoVisor {
  src: string;
  alt: string;
  /** Versión pequeña para la tira de miniaturas (si no hay, se usa `src`). */
  miniatura?: string;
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
  const tira = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  // La miniatura actual, siempre a la vista (centrada en la tira).
  useEffect(() => {
    const boton = tira.current?.children[indice] as HTMLElement | undefined;
    boton?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [indice]);

  const f = fotos[indice];
  if (!f) return null;
  const mover = (d: number) => cambiar((indice + d + fotos.length) % fotos.length);
  const varias = fotos.length > 1;

  return (
    <dialog
      ref={ref}
      className={`${estilos.visor} ${varias ? estilos.conTira : ''}`}
      onClose={cerrar}
      onClick={(e) => e.target === e.currentTarget && cerrar()}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') mover(-1);
        if (e.key === 'ArrowRight') mover(1);
      }}
      onTouchStart={(e) => {
        // Deslizar sobre la tira la recorre; no cambia de foto (si no, la tira se recentra y "regresa").
        const enTira = tira.current?.contains(e.target as Node) ?? false;
        inicioToque.current = enTira ? null : (e.touches[0]?.clientX ?? null);
      }}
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
        {varias && (
          <div
            ref={tira}
            className={estilos.tira}
            role="tablist"
            aria-label={T.miniaturas}
            // En PC la rueda del mouse (vertical) recorre la tira de lado.
            onWheel={(e) => {
              if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) e.currentTarget.scrollLeft += e.deltaY;
            }}
          >
            {fotos.map((foto, i) => (
              <button
                key={foto.src}
                type="button"
                role="tab"
                aria-selected={i === indice}
                aria-label={T.irA(i + 1, fotos.length)}
                className={estilos.miniatura}
                onClick={() => cambiar(i)}
              >
                <img
                  src={foto.miniatura ?? foto.src}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  referrerPolicy={foto.sinReferrer ? 'no-referrer' : undefined}
                />
              </button>
            ))}
          </div>
        )}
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
