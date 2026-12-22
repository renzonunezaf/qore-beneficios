/**
 * Vista de tabla: más densa, ideal para comparar muchos beneficios en escritorio.
 * Los encabezados de las columnas ordenables cambian el orden del listado.
 */
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { Link } from 'react-router';
import { rutaDetalle } from '@/config/rutas';
import { OPCIONES_ORDEN } from '@/config/filtros';
import { ImagenComercio } from '@/components/ImagenComercio/ImagenComercio';
import { IndicadorModalidad } from '@/components/IndicadorModalidad/IndicadorModalidad';
import { NoIndica } from '@/components/NoIndica/NoIndica';
import { MAX_DISTRITOS_TARJETA } from '@/config/distritos';
import { textoDescuento, textoSinTope, textoTope } from '@/lib/presentacion';
import { textoUbicacion, ubicacionDe } from '@/lib/ubicacion';
import type { CampoOrden, Orden } from '@/types/filtros';
import { Avisos } from './Avisos';
import { InsigniaNivel } from './InsigniaNivel';
import { EstadoDia } from './EstadoDia';
import { EstiloCocina } from './EstiloCocina';
import { TEXTOS_LISTADO } from '@/config/listado';
import { ResumenAhorro } from '@/features/calculadora/ResumenAhorro';
import { BotonesMarca } from '@/features/marcas/BotonesMarca';
import { InsigniaUso } from '@/features/marcas/InsigniaUso';
import type { AccionMarcas } from '@/hooks/useMarcas';
import { BotonComparar } from './BotonComparar';
import type { AccionComparar, ItemListado } from './tipos';
import { Vencimiento } from './Vencimiento';
import estilos from './TablaBeneficios.module.css';

interface Props {
  items: ItemListado[];
  orden: Orden;
  ordenar: (orden: Orden) => void;
  /** Muestra la columna del día elegido. */
  conDia: boolean;
  /** Muestra la columna de ahorro (calculadora con monto). */
  conAhorro: boolean;
  comparar: AccionComparar;
  marcas: AccionMarcas;
}

const C = TEXTOS_LISTADO.columnas;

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

export function TablaBeneficios({ items, orden, ordenar, conDia, conAhorro, comparar, marcas }: Props) {
  const p = { orden, ordenar };
  return (
    <div className={estilos.contenedor}>
      <table className={estilos.tabla}>
        <thead>
          <tr>
            <th className={estilos.columnaComparar}>
              <span className="sr-only">{C.comparar}</span>
            </th>
            <Encabezado campo="nombre" etiqueta={C.comercio} {...p} />
            <Encabezado campo="descuento" etiqueta={C.descuento} {...p} />
            <Encabezado campo="tope" etiqueta={C.tope} {...p} />
            {conAhorro && <Encabezado campo="ahorro" etiqueta={C.ahorro} {...p} />}
            <th>{C.modalidad}</th>
            <Encabezado campo="vencimiento" etiqueta={C.vigencia} {...p} />
            {conDia && <th>{C.dia}</th>}
            <th>{C.avisos}</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const { beneficio: b } = item;
            const descuento = textoDescuento(b);
            const tope = textoTope(b);
            return (
              <tr key={b.id} data-comparando={comparar.seleccionado(b.id)} data-agotado={marcas.estado(b) === 'agotado'}>
                <td className={estilos.columnaComparar}>
                  <div className={estilos.acciones}>
                    <BotonComparar id={b.id} comparar={comparar} compacto />
                    <BotonesMarca id={b.id} marcas={marcas} variante="compacto" />
                  </div>
                </td>
                <td>
                  <div className={estilos.comercio}>
                    <ImagenComercio url={b.urlImagen} nombre={b.comercio} variante="miniatura" />
                    <div className={estilos.identidad}>
                      <Link to={rutaDetalle(b.id)} className={estilos.nombre} viewTransition>
                        {b.comercio}
                      </Link>
                      <span className={estilos.ciudades}>{textoUbicacion(ubicacionDe(b), MAX_DISTRITOS_TARJETA).completo}</span>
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
                    <NoIndica texto={textoSinTope(b)} />
                  ) : (
                    <span className={estilos.sub} aria-hidden>
                      —
                    </span>
                  )}
                </td>
                {conAhorro && (
                  <td>
                    <ResumenAhorro resultado={item.ahorro} variante="compacto" />
                  </td>
                )}
                <td>
                  <IndicadorModalidad modalidad={b.modalidad} compacto />
                </td>
                <td>
                  <Vencimiento item={item} />
                </td>
                {conDia && <td>{item.dia && <EstadoDia evaluacion={item.dia} />}</td>}
                <td>
                  <div className={estilos.avisos}>
                    <InsigniaUso beneficio={b} marcas={marcas} />
                    <InsigniaNivel beneficio={b} />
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
