/**
 * Tarjeta de un beneficio en el listado.
 * Jerarquía: comercio → descuento y tope → modalidad y estilo → vencimiento y avisos.
 */
import { memo, useRef } from 'react';
import { BadgeCheck } from 'lucide-react';
import { Link } from 'react-router';
import { NOMBRE_TRANSICION_PORTADA, rutaDetalle } from '@/config/rutas';
import { ImagenComercio } from '@/components/ImagenComercio/ImagenComercio';
import { IndicadorModalidad } from '@/components/IndicadorModalidad/IndicadorModalidad';
import { Insignia } from '@/components/Insignia/Insignia';
import { NoIndica } from '@/components/NoIndica/NoIndica';
import { textoDescuento, textoSinTope, textoTope } from '@/lib/presentacion';
import { formatearDistancia } from '@/lib/distancia';
import { TEXTOS_FILTROS as T_FILTROS } from '@/config/filtros';
import { AccesosRapidos } from './AccesosRapidos';
import { Avisos } from './Avisos';
import { InsigniaNivel } from './InsigniaNivel';
import { EstadoDia } from './EstadoDia';
import { EstiloCocina } from './EstiloCocina';
import { TEXTOS_MARCAS } from '@/config/marcas';
import { BotonesMarca } from '@/features/marcas/BotonesMarca';
import { InsigniaUso } from '@/features/marcas/InsigniaUso';
import type { AccionMarcas } from '@/hooks/useMarcas';
import { BotonComparar } from './BotonComparar';
import type { AccionComparar, ItemListado } from './tipos';
import { UbicacionTarjeta } from './UbicacionTarjeta';
import { Vencimiento } from './Vencimiento';
import estilos from './TarjetaBeneficio.module.css';

interface Props {
  item: ItemListado;
  comparar: AccionComparar;
  marcas: AccionMarcas;
}

/**
 * Memorizada: al buscar o filtrar, las tarjetas que siguen en la lista no se vuelven a dibujar
 * (sus props son las mismas). Clave para que el buscador responda en el celular.
 */
export const TarjetaBeneficio = memo(function TarjetaBeneficio({ item, comparar, marcas }: Props) {
  const { beneficio: b, estilo, dia } = item;
  const descuento = textoDescuento(b);
  const tope = textoTope(b);
  // Uso único ya usado: la tarjeta se atenúa (sigue visible y se puede desmarcar).
  const agotado = marcas.estado(b) === 'agotado';
  const destino = rutaDetalle(b.id);
  const portada = useRef<HTMLDivElement>(null);

  /**
   * Al abrir la ficha, la foto de ESTA tarjeta toma el nombre compartido "portada" para
   * "volar" hasta la ficha. Se asigna en el clic (y no con useViewTransitionState) porque ese
   * hook redibujaba todas las tarjetas en cada cambio de la URL.
   */
  const marcarPortada = () => {
    const marco = portada.current?.firstElementChild as HTMLElement | null | undefined;
    if (marco) marco.style.viewTransitionName = NOMBRE_TRANSICION_PORTADA;
  };

  /** Brillo que sigue al puntero sobre la tarjeta (variables CSS --x / --y). */
  const seguirPuntero = (e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--x', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--y', `${e.clientY - r.top}px`);
  };

  return (
    <article
      className={estilos.tarjeta}
      data-comparando={comparar.seleccionado(b.id)}
      data-agotado={agotado}
      onPointerMove={seguirPuntero}
    >
      <div className={estilos.portada} ref={portada}>
        <ImagenComercio url={b.urlImagen} nombre={b.comercio} variante="portada" />
        {agotado && <span className={estilos.sello}>{TEXTOS_MARCAS.yaUsado}</span>}
      </div>
      <div className={estilos.marcas}>
        <BotonesMarca id={b.id} marcas={marcas} variante="flotante" />
      </div>
      <div className={estilos.comparar}>
        <BotonComparar id={b.id} comparar={comparar} />
      </div>
      <header className={estilos.cabecera}>
        <div className={estilos.identidad}>
          <h3 className={estilos.comercio}>
            {/* Enlace "estirado": toda la tarjeta lleva al detalle (ver CSS). */}
            <Link to={destino} className={estilos.enlace} viewTransition onClick={marcarPortada}>
              {b.comercio}
            </Link>
          </h3>
          {/* Ubicación: distritos de los locales (botón que abre la lista de locales). */}
          <div className={estilos.lugar}>
            <UbicacionTarjeta beneficio={b} />
            {item.distancia !== null && (
              <span className={`${estilos.distancia} num`} data-ruta={item.distancia.segundos !== null}>
                {item.distancia.segundos !== null
                  ? T_FILTROS.cercania[item.distancia.modo === 'WALK' ? 'aPie' : 'enAuto'](
                      Math.max(1, Math.round(item.distancia.segundos / 60)),
                      formatearDistancia(item.distancia.metros),
                    )
                  : T_FILTROS.cercania.enLineaRecta(formatearDistancia(item.distancia.metros))}
              </span>
            )}
          </div>
        </div>
      </header>

      <div className={estilos.cifras}>
        <div className={estilos.descuento} data-tipo={b.descuento.tipo}>
          <span className={`${estilos.principal} num`}>{descuento.principal}</span>
          <span className={estilos.secundario}>{descuento.secundario}</span>
        </div>
        {/* El tope solo es relevante en descuentos porcentuales (o si el dataset trae uno). */}
        {(tope || b.descuento.tipo === 'porcentaje') && (
          <div className={estilos.tope}>
            <span className={estilos.etiquetaTope}>Tope</span>
            {tope ? (
              <>
                <span className={`${estilos.montoTope} num`}>{tope}</span>
                {b.tope.alcance && <span className={estilos.alcance}>{b.tope.alcance}</span>}
              </>
            ) : (
              <NoIndica texto={textoSinTope(b)} />
            )}
          </div>
        )}
      </div>

      <div className={estilos.detalles}>
        <IndicadorModalidad modalidad={b.modalidad} />
        <EstiloCocina estilo={estilo} />
      </div>

      <AccesosRapidos beneficio={b} />

      <footer className={estilos.pie}>
        <Vencimiento item={item} />
        <div className={estilos.insignias}>
          <InsigniaNivel beneficio={b} />
          {b.exclusividad.cuentaSueldo && (
            <Insignia tono="info" icono={<BadgeCheck size={12} aria-hidden />}>
              Cuenta Sueldo
            </Insignia>
          )}
          {dia && <EstadoDia evaluacion={dia} />}
          <InsigniaUso beneficio={b} marcas={marcas} />
          <Avisos beneficio={b} />
        </div>
      </footer>
    </article>
  );
});
