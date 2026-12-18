/**
 * Vista de tabla de un gráfico: el equivalente accesible que no depende del color ni del puntero.
 */
import { formatearNumero } from '@/lib/formato';
import type { Dato } from './tipos';
import estilos from './Grafico.module.css';

interface Props {
  datos: readonly Dato[];
  textos: { ver: string; categoria: string; cantidad: string };
}

export function TablaDatos({ datos, textos }: Props) {
  return (
    <details className={estilos.tablaPlegable}>
      <summary>{textos.ver}</summary>
      <table className={estilos.tabla}>
        <thead>
          <tr>
            <th scope="col">{textos.categoria}</th>
            <th scope="col" className={estilos.numero}>
              {textos.cantidad}
            </th>
          </tr>
        </thead>
        <tbody>
          {datos.map((d) => (
            <tr key={d.clave}>
              <th scope="row">{d.etiqueta}</th>
              <td className={`${estilos.numero} num`}>{formatearNumero(d.valor)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
