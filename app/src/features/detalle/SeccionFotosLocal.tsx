/**
 * "Fotos del local": imágenes del sitio oficial del restaurante (exterior, interior, platos),
 * enlazadas, no copiadas. Se filtran por tipo y se amplían en un visor.
 *
 * Las imágenes se piden sin Referer: algunos sitios bloquean el enlace desde otros dominios.
 * Si una no carga, se oculta; si no carga ninguna, la sección desaparece.
 */
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Images, X } from 'lucide-react';
import { TEXTOS_DETALLE } from '@/config/detalle';
import { Chip } from '@/components/Chip/Chip';
import { fotosDe, TIPOS_FOTO, type FotoLocal, type TipoFoto } from '@/lib/fotosLocal';
import { dominio } from '@/lib/contactoInvestigado';
import type { Beneficio } from '@/types/beneficio';
import { Seccion } from './Seccion';
import estilos from './SeccionFotosLocal.module.css';

const T = TEXTOS_DETALLE.fotosLocal;

function Visor({ fotos, indice, cambiar, cerrar }: { fotos: FotoLocal[]; indice: number; cambiar: (i: number) => void; cerrar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const f = fotos[indice];
  if (!f) return null;
  const mover = (d: number) => cambiar((indice + d + fotos.length) % fotos.length);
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
    >
      <figure>
        <img src={f.url} alt={f.descripcion ?? T.tipos[f.tipo]} referrerPolicy="no-referrer" />
        <figcaption>
          <span>
            <strong>{T.tipos[f.tipo]}</strong>
            {f.descripcion && ` · ${f.descripcion}`}
            {f.sede && ` · ${f.sede}`}
          </span>
          <span className={estilos.visorAcciones}>
            <span className="num">{T.posicion(indice + 1, fotos.length)}</span>
            <a href={f.pagina} target="_blank" rel="noreferrer">
              {T.verEnSitio} <ExternalLink size={12} aria-hidden />
            </a>
          </span>
        </figcaption>
      </figure>
      {fotos.length > 1 && (
        <>
          <button type="button" className={estilos.flechaIzq} onClick={() => mover(-1)} aria-label={T.anterior}>
            <ChevronLeft size={22} aria-hidden />
          </button>
          <button type="button" className={estilos.flechaDer} onClick={() => mover(1)} aria-label={T.siguiente}>
            <ChevronRight size={22} aria-hidden />
          </button>
        </>
      )}
      <button type="button" className={estilos.cerrar} onClick={cerrar} aria-label={T.cerrar}>
        <X size={20} aria-hidden />
      </button>
    </dialog>
  );
}

export function SeccionFotosLocal({ beneficio: b, orden }: { beneficio: Beneficio; orden: number }) {
  const datos = fotosDe(b);
  const [filtro, setFiltro] = useState<TipoFoto | null>(null);
  const [rotas, setRotas] = useState<Set<string>>(new Set());
  const [ampliada, setAmpliada] = useState<number | null>(null);
  if (!datos) return null;

  const disponibles = datos.fotos.filter((f) => !rotas.has(f.url));
  if (!disponibles.length) return null;
  const tipos = TIPOS_FOTO.filter((t) => disponibles.some((f) => f.tipo === t));
  const visibles = filtro ? disponibles.filter((f) => f.tipo === filtro) : disponibles;

  return (
    <Seccion titulo={T.titulo} Icono={Images} orden={orden}>
      {tipos.length > 1 && (
        <div className={estilos.filtros} role="group" aria-label={T.titulo}>
          <Chip activo={filtro === null} alCambiar={() => setFiltro(null)}>
            {T.todas} ({disponibles.length})
          </Chip>
          {tipos.map((t) => (
            <Chip key={t} activo={filtro === t} alCambiar={() => setFiltro(filtro === t ? null : t)}>
              {T.tipos[t]} ({disponibles.filter((f) => f.tipo === t).length})
            </Chip>
          ))}
        </div>
      )}
      <ul className={estilos.rejilla}>
        {visibles.map((f) => (
          <li key={f.url}>
            <button
              type="button"
              className={estilos.miniatura}
              onClick={() => setAmpliada(visibles.indexOf(f))}
              aria-label={T.ampliar(f.descripcion ?? T.tipos[f.tipo])}
            >
              <img
                src={f.url}
                alt=""
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setRotas((r) => new Set(r).add(f.url))}
              />
              <span className={estilos.etiqueta}>{T.tipos[f.tipo]}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className={estilos.fuente}>
        {T.fuente}{' '}
        <a href={datos.sitioWeb} target="_blank" rel="noreferrer">
          {dominio(datos.sitioWeb)}
        </a>
      </p>
      {ampliada !== null && (
        <Visor fotos={visibles} indice={ampliada} cambiar={setAmpliada} cerrar={() => setAmpliada(null)} />
      )}
    </Seccion>
  );
}
