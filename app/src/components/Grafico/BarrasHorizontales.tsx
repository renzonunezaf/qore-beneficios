/**
 * Barras horizontales ordenadas, una sola serie.
 *
 * Especificaciones (guía de visualización): barras de máximo 24 px, punta redondeada de 4 px
 * y base recta, un solo color, valor en la punta (texto en tinta de texto, nunca del color
 * de la serie), sin leyenda (una serie), tooltip al pasar el puntero o con el teclado.
 * Cada barra es un enlace cuando el dato lo trae (p. ej. al listado filtrado).
 */
import { useState } from 'react';
import { Link } from 'react-router';
import { formatearNumero } from '@/lib/formato';
import type { Dato } from './tipos';
import estilos from './Grafico.module.css';

interface Props {
  datos: readonly Dato[];
  /** Texto del tooltip a partir del valor ("169 beneficios"). */
  textoValor: (valor: number) => string;
  /** Nombre accesible del gráfico. */
  titulo: string;
}

export function BarrasHorizontales({ datos, textoValor, titulo }: Props) {
  const [activo, setActivo] = useState<string | null>(null);
  const maximo = Math.max(...datos.map((d) => d.valor), 1);

  return (
    <ul className={estilos.barras} aria-label={titulo}>
      {datos.map((d, i) => {
        const ancho = `${(d.valor / maximo) * 100}%`;
        const contenido = (
          <>
            <span className={estilos.barraEtiqueta}>{d.etiqueta}</span>
            <span className={estilos.barraPista}>
              <span className={estilos.barra} style={{ inlineSize: ancho }} />
              <span className={`${estilos.barraValor} num`}>{formatearNumero(d.valor)}</span>
            </span>
            {activo === d.clave && (
              <span className={estilos.tooltip} role="tooltip">
                <strong className="num">{textoValor(d.valor)}</strong>
                <span>{d.etiqueta}</span>
              </span>
            )}
          </>
        );
        const eventos = {
          onPointerEnter: () => setActivo(d.clave),
          onPointerLeave: () => setActivo(null),
          onFocus: () => setActivo(d.clave),
          onBlur: () => setActivo(null),
          'aria-label': `${d.etiqueta}: ${textoValor(d.valor)}`,
          'data-activo': activo === d.clave,
          className: estilos.filaBarra,
        };
        return (
          <li key={d.clave} style={{ ['--i' as string]: i }}>
            {d.enlace ? (
              <Link to={d.enlace} viewTransition {...eventos}>
                {contenido}
              </Link>
            ) : (
              <div tabIndex={0} {...eventos}>
                {contenido}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
