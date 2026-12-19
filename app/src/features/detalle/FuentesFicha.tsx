/**
 * Pie de la ficha: notas y fuentes de lo investigado (tipo de comida, carta, contactos).
 * Plegadas y en letra pequeña: están para quien quiera verificar un dato, sin ocupar lugar
 * en la lectura.
 */
import { TEXTOS_DETALLE } from '@/config/detalle';
import { dominio } from '@/lib/contactoInvestigado';
import { fuentesDe } from '@/lib/fuentes';
import type { CocinaInvestigada } from '@/types/cocinas';
import type { ContactoInvestigado } from '@/types/contactos';
import { TextoConEnlaces } from './SeccionCartaContacto';
import estilos from './FuentesFicha.module.css';

const T = TEXTOS_DETALLE.fuentes;

interface Props {
  cocina: CocinaInvestigada | null;
  contacto: ContactoInvestigado | null;
}

export function FuentesFicha({ cocina, contacto }: Props) {
  const fuentes = fuentesDe(cocina, contacto);
  const notas = [
    { titulo: T.notasCocina, texto: cocina?.notas },
    { titulo: T.notasContacto, texto: contacto?.notas },
  ].flatMap(({ titulo, texto }) => (texto ? [{ titulo, texto }] : []));
  if (!fuentes.length && !notas.length) return null;

  return (
    <footer className={estilos.pie}>
      {notas.length > 0 && (
        <details className={estilos.bloque}>
          <summary>{T.notas}</summary>
          {notas.map((n) => (
            <div key={n.titulo} className={estilos.nota}>
              <h3>{n.titulo}</h3>
              <p>
                <TextoConEnlaces texto={n.texto} />
              </p>
            </div>
          ))}
        </details>
      )}
      {fuentes.length > 0 && (
        <details className={estilos.bloque}>
          <summary>
            {T.titulo} <span className="num">({fuentes.length})</span>
          </summary>
          <p className={estilos.ayuda}>{T.ayuda}</p>
          <ul>
            {fuentes.map((f) => (
              <li key={f.url}>
                <a href={f.url} target="_blank" rel="noreferrer">
                  {f.titulo ?? dominio(f.url)}
                </a>
                {f.titulo && <span className={estilos.tenue}> · {dominio(f.url)}</span>}
                <span className={estilos.tenue}> — {f.datos.map((d) => T.datos[d]).join(', ')}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </footer>
  );
}
