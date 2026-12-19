/**
 * "Ver fotos" de un local: las imágenes se piden a Google solo al tocar el botón (cada foto
 * es una consulta con tope diario). Se muestran con sus autores, como exige Google.
 *
 * En el celular las fotos van en un carrusel a todo el ancho (se desliza con el dedo); al
 * tocar una se abre el visor a pantalla completa, con flechas. La miniatura y el visor usan
 * la misma URL, así ampliar no gasta otra consulta.
 */
import { useState } from 'react';
import { ExternalLink, Images } from 'lucide-react';
import { CLAVE_PLACES, PLACES } from '@/config/places';
import { TEXTOS_DETALLE } from '@/config/detalle';
import { VisorFotos, type FotoVisor } from '@/components/VisorFotos/VisorFotos';
import { urlFoto } from '@/lib/places';
import type { FotoLugar, Lugar } from '@/types/lugares';
import estilos from './FotosLugar.module.css';

const T = TEXTOS_DETALLE.donde.fotos;

/** Autores de la foto, con enlace a su perfil si Google lo da (atribución obligatoria). */
function Autores({ foto }: { foto: FotoLugar }) {
  if (!foto.autores.length) return null;
  return (
    <>
      {T.autor}:{' '}
      {foto.autores.map((a, j) => (
        <span key={a.nombre}>
          {j > 0 && ', '}
          {a.url ? (
            <a href={a.url} target="_blank" rel="noreferrer">
              {a.nombre}
            </a>
          ) : (
            a.nombre
          )}
        </span>
      ))}
    </>
  );
}

export function FotosLugar({ lugar }: { lugar: Lugar }) {
  const [abierto, setAbierto] = useState(false);
  const [fallidas, setFallidas] = useState<Set<string>>(new Set());
  const [ampliada, setAmpliada] = useState<number | null>(null);
  const fotos = lugar.fotos.slice(0, PLACES.fotos.porLocal);
  if (!fotos.length || !CLAVE_PLACES) return null;

  const visibles = fotos.filter((f) => !fallidas.has(f.recurso));
  const paraVisor: FotoVisor[] = visibles.map((f, i) => ({
    src: urlFoto(f, CLAVE_PLACES),
    alt: T.alt(lugar.nombre, i + 1),
    pie: (
      <>
        <strong>{lugar.nombre}</strong> · <Autores foto={f} />
      </>
    ),
    enlace: lugar.urlMaps ? { url: lugar.urlMaps, texto: T.verEnMaps } : undefined,
  }));

  return (
    <div className={estilos.fotos}>
      <div className={estilos.botones}>
        <button type="button" className={estilos.boton} onClick={() => setAbierto(!abierto)} aria-expanded={abierto}>
          <Images size={14} aria-hidden />
          {abierto ? T.ocultar : `${T.ver} (${fotos.length})`}
        </button>
        {/* En Google Maps las fotos se separan en Exterior, Interior y Comida. */}
        {lugar.urlMaps && (
          <a className={estilos.boton} href={lugar.urlMaps} target="_blank" rel="noreferrer">
            {T.todasEnMaps}
            <ExternalLink size={12} aria-hidden />
          </a>
        )}
      </div>
      {abierto &&
        (visibles.length === 0 ? (
          <p className={estilos.error}>{T.error}</p>
        ) : (
          <ul className={estilos.galeria}>
            {visibles.map((f, i) => (
              <li key={f.recurso}>
                <button
                  type="button"
                  className={estilos.miniatura}
                  onClick={() => setAmpliada(i)}
                  aria-label={T.ampliar(i + 1)}
                >
                  <img
                    src={urlFoto(f, CLAVE_PLACES)}
                    alt={T.alt(lugar.nombre, i + 1)}
                    loading="lazy"
                    decoding="async"
                    onError={() => setFallidas((s) => new Set(s).add(f.recurso))}
                  />
                </button>
                <span className={estilos.autor}>
                  <Autores foto={f} />
                </span>
              </li>
            ))}
          </ul>
        ))}
      {ampliada !== null && (
        <VisorFotos fotos={paraVisor} indice={ampliada} cambiar={setAmpliada} cerrar={() => setAmpliada(null)} />
      )}
    </div>
  );
}
