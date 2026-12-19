/**
 * Fotos de UN local (publicadas por la app en Cloud Storage): una fila de miniaturas que se
 * desliza, con su exterior e interior primero, y "Ver las N fotos" para recorrerlas todas a
 * pantalla completa. No gasta consultas de Google.
 */
import { useState } from 'react';
import { Images } from 'lucide-react';
import { FOTOS_POR_LOCAL } from '@/config/fotosPorLocal';
import { TEXTOS_DETALLE } from '@/config/detalle';
import { VisorFotos, type FotoVisor } from '@/components/VisorFotos/VisorFotos';
import type { FotosDeLocal } from '@/lib/fotosPorLocal';
import estilos from './FotosDelLocal.module.css';

const T = TEXTOS_DETALLE.donde.fotosDelLocal;

interface Props {
  local: FotosDeLocal;
  /** Nombre con que se presenta el local (distrito, nombre en Maps o el comercio). */
  titulo: string;
}

export function FotosDelLocal({ local, titulo }: Props) {
  const [ampliada, setAmpliada] = useState<number | null>(null);
  const [rotas, setRotas] = useState<Set<string>>(new Set());
  const fotos = local.fotos.filter((f) => !rotas.has(f.url));
  if (!fotos.length) return null;

  const paraVisor: FotoVisor[] = fotos.map((f, i) => ({
    src: f.url,
    miniatura: f.miniatura,
    alt: T.alt(titulo, i + 1),
    pie: (
      <>
        <strong>{titulo}</strong>
        {f.portada && ` · ${T[f.portada]}`}
        {` · ${i + 1} / ${fotos.length}`}
      </>
    ),
  }));

  return (
    <div className={estilos.fotos}>
      <ul className={estilos.fila}>
        {fotos.slice(0, FOTOS_POR_LOCAL.enFila).map((f, i) => (
          <li key={f.url}>
            <button type="button" className={estilos.miniatura} onClick={() => setAmpliada(i)} aria-label={T.ampliar(i + 1)}>
              <img
                src={f.miniatura}
                alt=""
                loading="lazy"
                decoding="async"
                onError={() => setRotas((r) => new Set(r).add(f.url))}
              />
              {f.portada && <span className={estilos.etiqueta}>{T[f.portada]}</span>}
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className={estilos.verTodas} onClick={() => setAmpliada(0)}>
        <Images size={14} aria-hidden />
        {T.verTodas(fotos.length)}
      </button>
      {ampliada !== null && (
        <VisorFotos fotos={paraVisor} indice={ampliada} cambiar={setAmpliada} cerrar={() => setAmpliada(null)} />
      )}
    </div>
  );
}
