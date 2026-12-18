/**
 * Vista de tabla: más densa, ideal para comparar muchos beneficios en escritorio.
 * Los encabezados de las columnas ordenables cambian el orden del listado.
 */
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { Link } from 'react-router';
import { rutaDetalle } from '@/config/rutas';
import { OPCIONES_ORDEN } from '@/config/filtros';
import { SIN_DATO } from '@/config/textos';
import { ImagenComercio } from '@/components/ImagenComercio/ImagenComercio';
import { IndicadorModalidad } from '@/components/IndicadorModalidad/IndicadorModalidad';
import { NoIndica } from '@/components/NoIndica/NoIndica';
import { textoDescuento, textoTope } from '@/lib/presentacion';
import type { CampoOrden, Orden } from '@/types/filtros';
import { Avisos } from './Avisos';
import { EstadoDia } from './EstadoDia';
import { EstiloCocina } from './EstiloCocina';
import type { ItemListado } from './tipos';
import { Vencimiento } from './Vencimiento';
import estilos from './TablaBeneficios.module.css';

interface Props {
  items: ItemListado[];
  orden: Orden;
  ordenar: (orden: Orden) => void;
  /** Muestra la columna del día elegido. */
  conDia: boolean;
}

function Encabezado({ campo, etiqueta, orden, ordenar }: { campo: CampoOrden; etiqueta: string } & Pick<Props, 'orden' | 'ordenar'>) {
  const activo = orden.campo === campo;
  const inicial = OPCIONES_ORDEN.find((o) => o.campo === campo)?.direccionInicial ?? 'desc';
  const siguiente = activo ? (orden.direccion === 'asc' ? 'desc' : 'asc') : inicial;
  const Icono = !activo ? ArrowUpDown : orden.direccion === 'asc' ? ArrowUp : ArrowDown;
  return (
    <th aria-sort={activo ? (orden.direccion === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button type="button" className={estilos.ordenable} data-activo={activo} onClick={() => ordenar({ campo, direccion: siguiente })}>
        {etiqueta}
        <Icono size={13} aria-hidden />
      </button>
    </th>
  );
}

export function TablaBeneficios({ items, orden, ordenar, conDia }: Props) {
  const p = { orden, ordenar };
  return (
    <div className={estilos.contenedor}>
      <table className={estilos.tabla}>
        <thead>
          <tr>
            <Encabezado campo="nombre" etiqueta="Comercio" {...p} />
            <Encabezado campo="descuento" etiqueta="Descuento" {...p} />
            <Encabezado campo="tope" etiqueta="Tope" {...p} />
            <th>Modalidad</th>
            <Encabezado campo="vencimiento" etiqueta="Vigencia" {...p} />
            {conDia && <th>Día elegido</th>}
            <th>Avisos</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const { beneficio: b } = item;
            const descuento = textoDescuento(b);
            const tope = textoTope(b);
            return (
              <tr key={b.id}>
                <td>
                  <div className={estilos.comercio}>
                    <ImagenComercio url={b.urlImagen} nombre={b.comercio} variante="miniatura" />
                    <div className={estilos.identidad}>
                      <Link to={rutaDetalle(b.id)} className={estilos.nombre}>
                        {b.comercio}
                      </Link>
                      <span className={estilos.ciudades}>{b.ciudades.join(', ')}</span>
                      <EstiloCocina estilo={item.estilo} />
                    </div>
                  </div>
                </td>
                <td>
                  <span className={`${estilos.descuento} num`} data-tipo={b.descuento.tipo}>
                    {descuento.principal}
                  </span>
                  {b.descuento.tipo !== 'porcentaje' && <span className={estilos.sub}>{descuento.secundario}</span>}
                </td>
                <td>
                  {tope ? (
                    <>
                      <span className={`${estilos.tope} num`}>{tope}</span>
                      {b.tope.alcance && <span className={estilos.sub}>{b.tope.alcance}</span>}
                    </>
                  ) : b.descuento.tipo === 'porcentaje' ? (
                    <NoIndica texto={b.fichaPublicada ? SIN_DATO.sinTope : SIN_DATO.noIndica} />
                  ) : (
                    <span className={estilos.sub} aria-hidden>
                      —
                    </span>
                  )}
                </td>
                <td>
                  <IndicadorModalidad modalidad={b.modalidad} compacto />
                </td>
                <td>
                  <Vencimiento item={item} />
                </td>
                {conDia && <td>{item.dia && <EstadoDia evaluacion={item.dia} />}</td>}
                <td>
                  <div className={estilos.avisos}>
                    <Avisos beneficio={b} />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
