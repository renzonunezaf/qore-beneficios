/**
 * Fuentes de lo investigado (tipo de comida, carta, contactos), al final de la ficha y
 * plegadas: están para quien quiera verificar un dato, sin ocupar lugar en la lectura.
 */
import { TEXTOS_DETALLE } from '@/config/detalle';
import { dominio } from '@/lib/contactoInvestigado';
import { fuentesDe } from '@/lib/fuentes';
import type { CocinaInvestigada } from '@/types/cocinas';
import type { ContactoInvestigado } from '@/types/contactos';
import estilos from './FuentesFicha.module.css';

const T = TEXTOS_DETALLE.fuentes;

interface Props {
  cocina: CocinaInvestigada | null;
  contacto: ContactoInvestigado | null;
}

export function FuentesFicha({ cocina, contacto }: Props) {
  const fuentes = fuentesDe(cocina, contacto);
  if (!fuentes.length) return null;
  return (
    <details className={estilos.fuentes}>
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
            {f.titulo && <span className={estilos.dominio}> · {dominio(f.url)}</span>}
            <span className={estilos.datos}> — {f.datos.map((d) => T.datos[d]).join(', ')}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}
