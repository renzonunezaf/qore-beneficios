/**
 * Texto de vencimiento y uso ("Vence 31 dic · Uso único"), con énfasis si vence pronto.
 */
import { UMBRALES } from '@/config/app';
import { SIN_DATO, TIPOS_USO } from '@/config/textos';
import { NoIndica } from '@/components/NoIndica/NoIndica';
import { formatearFecha } from '@/lib/formato';
import type { ItemListado } from './tipos';
import estilos from './Vencimiento.module.css';

export function Vencimiento({ item, mostrarUso = true }: { item: ItemListado; mostrarUso?: boolean }) {
  const { beneficio: b, vigencia, diasParaVencer } = item;
  const pronto = vigencia === 'vigente' && diasParaVencer !== null && diasParaVencer <= UMBRALES.diasProximoAVencer;

  let texto;
  if (vigencia === 'sinFecha') texto = <NoIndica texto={SIN_DATO.sinFecha} />;
  else if (vigencia === 'vencido') texto = <>Venció {formatearFecha(b.vigencia.hastaEfectiva)}</>;
  else if (vigencia === 'porIniciar') texto = <>Desde {formatearFecha(b.vigencia.desde)}</>;
  else if (diasParaVencer === 0) texto = <>Vence hoy</>;
  else texto = <>Vence {formatearFecha(b.vigencia.hastaEfectiva)}</>;

  return (
    <span className={estilos.vencimiento} data-estado={pronto ? 'pronto' : vigencia}>
      {texto}
      {pronto && diasParaVencer! > 0 && (
        <span className={estilos.dias}>
          {' '}
          ({diasParaVencer} {diasParaVencer === 1 ? 'día' : 'días'})
        </span>
      )}
      {mostrarUso && (
        <>
          <span className={estilos.separador} aria-hidden>
            ·
          </span>
          {b.vigencia.uso ? TIPOS_USO[b.vigencia.uso] : <NoIndica texto={`Uso: ${SIN_DATO.noIndica.toLowerCase()}`} />}
        </>
      )}
    </span>
  );
}
