/**
 * Columnas verticales (histograma), una sola serie.
 *
 * Columnas de máximo 24 px de ancho con tapa redondeada de 4 px y base recta sobre una
 * línea base fina; valor sobre la tapa; etiquetas de categoría debajo; tooltip al pasar
 * el puntero o con el teclado. Cada columna puede ser un enlace.
 */
import { useState } from 'react';
import { Link } from 'react-router';
import { formatearNumero } from '@/lib/formato';
import type { Dato } from './tipos';
import estilos from './Grafico.module.css';

interface Props {
  datos: readonly Dato[];
  textoValor: (valor: number) => string;
  titulo: string;
}

export function Columnas({ datos, textoValor, titulo }: Props) {
  const [activo, setActivo] = useState<string | null>(null);
  const maximo = Math.max(...datos.map((d) => d.valor), 1);

  return (
    <ul className={estilos.columnas} aria-label={titulo} style={{ ['--cantidad' as string]: datos.length }}>
      {datos.map((d, i) => {
        // Proporcional a la altura del área de trazado (--alto-trazado en el CSS).
        const alto = `calc(var(--alto-trazado) * ${d.valor / maximo})`;
        const contenido = (
          <>
            <span className={estilos.columnaZona}>
              <span className={`${estilos.columnaValor} num`}>{formatearNumero(d.valor)}</span>
              {d.valor > 0 && <span className={estilos.columna} style={{ blockSize: alto }} />}
            </span>
            <span className={estilos.columnaEtiqueta}>{d.etiqueta}</span>
            {activo === d.clave && (
              <span className={estilos.tooltip} data-posicion="arriba" role="tooltip">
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
          className: estilos.celdaColumna,
        };
        return (
          <li key={d.clave} style={{ ['--i' as string]: i }}>
            {d.enlace && d.valor > 0 ? (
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
