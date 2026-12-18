/**
 * "Ver fotos" de un local: las imágenes se piden a Google solo al tocar el botón (cada foto
 * es una consulta con tope diario). Se muestran con sus autores, como exige Google.
 */
import { useState } from 'react';
import { ExternalLink, Images } from 'lucide-react';
import { CLAVE_PLACES, PLACES } from '@/config/places';
import { TEXTOS_DETALLE } from '@/config/detalle';
import { urlFoto } from '@/lib/places';
import type { Lugar } from '@/types/lugares';
import estilos from './FotosLugar.module.css';

const T = TEXTOS_DETALLE.donde.fotos;

export function FotosLugar({ lugar }: { lugar: Lugar }) {
  const [abierto, setAbierto] = useState(false);
  const [fallidas, setFallidas] = useState(0);
  const fotos = lugar.fotos.slice(0, PLACES.fotos.porLocal);
  if (!fotos.length || !CLAVE_PLACES) return null;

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
        (fallidas >= fotos.length ? (
          <p className={estilos.error}>{T.error}</p>
        ) : (
          <ul className={estilos.galeria}>
            {fotos.map((f, i) => (
              <li key={f.recurso}>
                <img
                  src={urlFoto(f, CLAVE_PLACES)}
                  alt={T.alt(lugar.nombre, i + 1)}
                  loading="lazy"
                  decoding="async"
                  onError={(e) => {
                    e.currentTarget.closest('li')?.setAttribute('hidden', '');
                    setFallidas((n) => n + 1);
                  }}
                />
                {f.autores.length > 0 && (
                  <span className={estilos.autor}>
                    {T.autor}:{' '}
                    {f.autores.map((a, j) => (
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
                  </span>
                )}
              </li>
            ))}
          </ul>
        ))}
    </div>
  );
}
