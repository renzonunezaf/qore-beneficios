/**
 * Panel de estado del dataset: origen, fechas, totales y verificación de la carga.
 * Todo se calcula a partir del JSON; no hay cifras escritas a mano.
 */
import { useMemo } from 'react';
import { CircleCheck, FileX2, Layers, TriangleAlert, CalendarCheck } from 'lucide-react';
import { NIVELES_QORE } from '@/config/app';
import { TIPOS_DESCUENTO } from '@/config/textos';
import { contarPor } from '@/lib/agrupar';
import { estaVigente, hoyISO } from '@/lib/fechas';
import { formatearFecha, formatearFechaHora, formatearLista, formatearNumero } from '@/lib/formato';
import type { DatasetBeneficios } from '@/types/beneficio';
import estilos from './PanelEstadoDatos.module.css';

interface Props {
  dataset: DatasetBeneficios;
}

export function PanelEstadoDatos({ dataset }: Props) {
  const { meta, beneficios } = dataset;
  const hoy = hoyISO();

  const cifras = useMemo(() => {
    const conFicha = beneficios.filter((b) => b.fichaPublicada).length;
    return {
      total: beneficios.length,
      conFicha,
      sinFicha: beneficios.length - conFicha,
      conAlertas: beneficios.filter((b) => b.alertas.length > 0).length,
      vigentes: beneficios.filter((b) => estaVigente(b, hoy) === true).length,
      porTipo: contarPor(beneficios, (b) => b.descuento.tipo),
      porNivel: NIVELES_QORE.map(
        (n) => [n, beneficios.filter((b) => b.niveles.includes(n)).length] as const,
      ),
    };
  }, [beneficios, hoy]);

  const maxTipo = Math.max(...cifras.porTipo.map(([, n]) => n), 1);
  const maxNivel = Math.max(...cifras.porNivel.map(([, n]) => n), 1);
  const nivelesCompletos = meta.filtros.niveles;

  const kpis = [
    { etiqueta: 'Beneficios', valor: cifras.total, Icono: Layers, tono: 'acento' },
    { etiqueta: 'Con ficha publicada', valor: cifras.conFicha, Icono: CircleCheck, tono: 'ahorro' },
    { etiqueta: 'Ficha no publicada', valor: cifras.sinFicha, Icono: FileX2, tono: 'neutro' },
    { etiqueta: 'Con alertas', valor: cifras.conAlertas, Icono: TriangleAlert, tono: 'alerta' },
    { etiqueta: 'Vigentes hoy', valor: cifras.vigentes, Icono: CalendarCheck, tono: 'info' },
  ] as const;

  return (
    <section className={estilos.panel} aria-labelledby="titulo-estado">
      <header className={estilos.cabecera}>
        <div>
          <p className={estilos.antetitulo}>Datos cargados correctamente</p>
          <h1 id="titulo-estado" className={estilos.titulo}>
            Restaurantes · niveles Qore {formatearLista(nivelesCompletos)}
          </h1>
        </div>
        <dl className={estilos.fechas}>
          <div>
            <dt>Descargado</dt>
            <dd>{formatearFechaHora(meta.descargadoEn)}</dd>
          </div>
          <div>
            <dt>Procesado</dt>
            <dd>{formatearFechaHora(meta.procesadoEn)}</dd>
          </div>
          <div>
            <dt>Vigencia calculada al</dt>
            <dd>{formatearFecha(hoy)}</dd>
          </div>
        </dl>
      </header>

      <ul className={estilos.kpis}>
        {kpis.map(({ etiqueta, valor, Icono, tono }) => (
          <li key={etiqueta} className={estilos.kpi} data-tono={tono}>
            <span className={estilos.kpiIcono}>
              <Icono size={18} aria-hidden />
            </span>
            <span className={`${estilos.kpiValor} num`}>{formatearNumero(valor)}</span>
            <span className={estilos.kpiEtiqueta}>{etiqueta}</span>
          </li>
        ))}
      </ul>

      <div className={estilos.columnas}>
        <article className={estilos.tarjeta}>
          <h2 className={estilos.subtitulo}>Tipo de descuento</h2>
          <ul className={estilos.barras}>
            {cifras.porTipo.map(([tipo, n]) => (
              <li key={tipo}>
                <span className={estilos.barraEtiqueta}>{TIPOS_DESCUENTO[tipo]}</span>
                <span className={estilos.barraPista}>
                  <span className={estilos.barra} style={{ inlineSize: `${(n / maxTipo) * 100}%` }} />
                </span>
                <span className={`${estilos.barraValor} num`}>{n}</span>
              </li>
            ))}
          </ul>
        </article>

        <article className={estilos.tarjeta}>
          <h2 className={estilos.subtitulo}>Beneficios por nivel Qore</h2>
          <ul className={estilos.barras}>
            {cifras.porNivel.map(([nivel, n]) => {
              const completo = nivelesCompletos.includes(nivel);
              return (
                <li key={nivel} data-parcial={!completo}>
                  <span className={estilos.barraEtiqueta}>Nivel {nivel}</span>
                  <span className={estilos.barraPista}>
                    <span className={estilos.barra} style={{ inlineSize: `${(n / maxNivel) * 100}%` }} />
                  </span>
                  <span className={`${estilos.barraValor} num`}>{n}</span>
                </li>
              );
            })}
          </ul>
          <p className={estilos.nota}>
            El dataset cubre completos los niveles {formatearLista(nivelesCompletos)}. En los demás niveles solo
            aparecen los beneficios que también son de esos niveles.
          </p>
        </article>
      </div>

      {meta.notas.length > 0 && (
        <details className={estilos.notas}>
          <summary>Notas del procesador ({meta.notas.length})</summary>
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
