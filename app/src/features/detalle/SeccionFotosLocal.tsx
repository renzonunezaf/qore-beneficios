/**
 * "Fotos del local": imágenes del sitio oficial del restaurante (exterior, interior, platos),
 * enlazadas, no copiadas. Se filtran por tipo y se amplían en un visor.
 *
 * Las imágenes se piden sin Referer: algunos sitios bloquean el enlace desde otros dominios.
 * Si una no carga, se oculta; si no carga ninguna, la sección desaparece.
 */
import { useState } from 'react';
import { Images } from 'lucide-react';
import { TEXTOS_DETALLE } from '@/config/detalle';
import { Chip } from '@/components/Chip/Chip';
import { VisorFotos, type FotoVisor } from '@/components/VisorFotos/VisorFotos';
import { fotosDe, TIPOS_FOTO, type FotoLocal, type TipoFoto } from '@/lib/fotosLocal';
import { dominio } from '@/lib/contactoInvestigado';
import type { Beneficio } from '@/types/beneficio';
import { Seccion } from './Seccion';
import estilos from './SeccionFotosLocal.module.css';

const T = TEXTOS_DETALLE.fotosLocal;

/** Foto del sitio oficial en el formato del visor. */
const paraVisor = (f: FotoLocal): FotoVisor => ({
  src: f.url,
  alt: f.descripcion ?? T.tipos[f.tipo],
  pie: (
    <>
      <strong>{T.tipos[f.tipo]}</strong>
      {f.descripcion && ` · ${f.descripcion}`}
      {f.sede && ` · ${f.sede}`}
    </>
  ),
  enlace: { url: f.pagina, texto: T.verEnSitio },
  sinReferrer: true,
});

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
        <VisorFotos fotos={visibles.map(paraVisor)} indice={ampliada} cambiar={setAmpliada} cerrar={() => setAmpliada(null)} />
      )}
    </Seccion>
  );
}
