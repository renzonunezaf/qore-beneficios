/**
 * Ficha de detalle de un beneficio (`/beneficio/:id`).
 *
 * En escritorio: contenido del beneficio a la izquierda y planificación a la derecha.
 * En el celular las secciones se intercalan por importancia (propiedad `orden`).
 */
import { useEffect, useMemo } from 'react';
import { FileX2 } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { TEXTOS_DETALLE as T } from '@/config/detalle';
import { RUTAS } from '@/config/rutas';
import { Aviso } from '@/components/Aviso/Aviso';
import { Vacio } from '@/components/Vacio/Vacio';
import { useCocinas } from '@/hooks/useCocinas';
import { busquedaRecordada } from '@/hooks/useFiltros';
import { BENEFICIOS_POR_ID } from '@/lib/datos';
import { hoyISO } from '@/lib/fechas';
import { leerFiltros } from '@/lib/filtrosUrl';
import { CabeceraDetalle } from './CabeceraDetalle';
import { SeccionDonde } from './SeccionDonde';
import { SeccionCondiciones, SeccionDescuento, SeccionLetraPequena, SeccionRestricciones } from './SeccionesCondiciones';
import { SeccionCartaContacto } from './SeccionCartaContacto';
import { SeccionFotosLocal } from './SeccionFotosLocal';
import { SeccionAlertas, SeccionPago, SeccionVigencia } from './SeccionesLaterales';
import estilos from './PaginaDetalle.module.css';

/** Orden de las secciones en el celular (de más a menos útil para planificar). */
const ORDEN = {
  descuento: 1,
  vigencia: 2,
  letraPequena: 3,
  fotos: 4,
  cartaContacto: 5,
  donde: 6,
  restricciones: 7,
  pago: 8,
  alertas: 9,
  condiciones: 10,
} as const;

export function PaginaDetalle() {
  const { id = '' } = useParams();
  const beneficio = BENEFICIOS_POR_ID.get(id);
  const { resolver, corregir } = useCocinas();
  const hoy = useMemo(() => hoyISO(), []);
  // Día y ciudad elegidos en el listado, para continuar la planificación.
  const filtrosListado = useMemo(() => leerFiltros(new URLSearchParams(busquedaRecordada())), []);

  // Llaves a propósito: scrollTo devuelve una Promise en navegadores recientes y React
  // trataría ese valor como función de limpieza.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  if (!beneficio) {
    return (
      <Vacio
        titulo={T.noEncontrado}
        texto={T.noEncontradoAyuda}
        accion={<Link to={RUTAS.beneficios}>{T.volver}</Link>}
      />
    );
  }

  const b = beneficio;
  const conFicha = b.fichaPublicada;

  return (
    <article className={estilos.pagina}>
      <CabeceraDetalle beneficio={b} estilo={resolver(b)} corregirEstilo={(ids) => corregir(b, ids)} />

      {!conFicha && (
        <Aviso titulo={T.fichaNoPublicada}>
          {T.fichaNoPublicadaAyuda} {b.notaFicha}
        </Aviso>
      )}

      <div className={estilos.columnas}>
        <div className={estilos.principal}>
          <SeccionDescuento beneficio={b} orden={ORDEN.descuento} />
          <SeccionFotosLocal beneficio={b} orden={ORDEN.fotos} />
          {conFicha && <SeccionLetraPequena beneficio={b} orden={ORDEN.letraPequena} />}
          {conFicha && <SeccionRestricciones beneficio={b} orden={ORDEN.restricciones} />}
          {conFicha && <SeccionCondiciones beneficio={b} orden={ORDEN.condiciones} />}
          {!conFicha && (
            <section className={estilos.sinFicha} style={{ order: ORDEN.letraPequena }}>
              <FileX2 size={20} aria-hidden />
              <p>{T.fichaNoPublicada}</p>
            </section>
          )}
        </div>
        <aside className={estilos.lateral}>
          <SeccionVigencia beneficio={b} orden={ORDEN.vigencia} hoy={hoy} fechaInicial={filtrosListado.fecha} />
          <SeccionCartaContacto beneficio={b} orden={ORDEN.cartaContacto} />
          <SeccionDonde beneficio={b} orden={ORDEN.donde} ciudadInicial={filtrosListado.ciudades[0] ?? null} />
          <SeccionPago beneficio={b} orden={ORDEN.pago} />
          <SeccionAlertas beneficio={b} orden={ORDEN.alertas} />
        </aside>
      </div>
    </article>
  );
}
