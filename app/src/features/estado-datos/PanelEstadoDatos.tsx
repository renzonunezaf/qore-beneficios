/**
 * "Sobre los datos": origen, fechas de descarga y proceso, cobertura de fichas,
 * próxima renovación y notas del procesador. Todo sale del JSON (meta).
 */
import { ExternalLink } from 'lucide-react';
import { RENOVACION } from '@/config/app';
import { TEXTOS_RESUMEN } from '@/config/resumen';
import { TEXTOS_RENOVACION } from '@/config/textos';
import { finDelPeriodo } from '@/lib/renovacion';
import { formatearFecha, formatearFechaHora, formatearLista } from '@/lib/formato';
import type { DatasetBeneficios } from '@/types/beneficio';
import estilos from './PanelEstadoDatos.module.css';

const T = TEXTOS_RESUMEN.datos;

export function PanelEstadoDatos({ dataset }: { dataset: DatasetBeneficios }) {
  const { meta, beneficios } = dataset;
  const conFicha = beneficios.filter((b) => b.fichaPublicada).length;
  const fin = finDelPeriodo(beneficios);

  return (
    <section className={estilos.panel} aria-labelledby="titulo-datos">
      <h2 id="titulo-datos" className={estilos.titulo}>
        {T.titulo}
      </h2>
      <dl className={estilos.filas}>
        <div>
          <dt>{T.fuente}</dt>
          <dd>
            <a href={meta.fuente} target="_blank" rel="noreferrer">
              {T.fuenteTexto}
              <ExternalLink size={12} aria-hidden />
            </a>
          </dd>
        </div>
        <div>
          <dt>{T.alcance}</dt>
          <dd>{T.alcanceTexto(formatearLista(meta.filtros.niveles), formatearLista(meta.filtros.categorias))}</dd>
        </div>
        <div>
          <dt>{T.descargado}</dt>
          <dd>{formatearFechaHora(meta.descargadoEn)}</dd>
        </div>
        <div>
          <dt>{T.procesado}</dt>
          <dd>{formatearFechaHora(meta.procesadoEn)}</dd>
        </div>
        <div>
          <dt>{T.fichas}</dt>
          <dd>{T.fichasTexto(conFicha, beneficios.length)}</dd>
        </div>
        <div>
          <dt>{TEXTOS_RENOVACION.periodo}</dt>
          <dd>{fin ? formatearFecha(fin) : '—'}</dd>
        </div>
        <div>
          <dt>{TEXTOS_RENOVACION.inicioSiguiente}</dt>
          <dd>{formatearFecha(RENOVACION.inicioSiguienteEstimado)}</dd>
        </div>
      </dl>
      {meta.notas.length > 0 && (
        <details className={estilos.notas}>
          <summary>{T.notas(meta.notas.length)}</summary>
          <ul>
            {meta.notas.map((nota) => (
              <li key={nota}>{nota}</li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
