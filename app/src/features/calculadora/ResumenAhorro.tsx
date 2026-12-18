/**
 * Resultado de la calculadora para un beneficio: cuánto ahorras y cuánto pagas,
 * si se alcanzó el tope, y el detalle por persona. Si no es calculable, lo dice
 * sin inventar un monto.
 */
import { PiggyBank } from 'lucide-react';
import { TEXTOS_CALCULADORA as T } from '@/config/calculadora';
import { Insignia } from '@/components/Insignia/Insignia';
import { NoIndica } from '@/components/NoIndica/NoIndica';
import type { ResultadoAhorro } from '@/lib/ahorro';
import { formatearPorcentaje, formatearSoles } from '@/lib/formato';
import estilos from './ResumenAhorro.module.css';

interface Props {
  resultado: ResultadoAhorro;
  /** `compacto` para la tabla. */
  variante?: 'normal' | 'compacto';
}

export function ResumenAhorro({ resultado: r, variante = 'normal' }: Props) {
  if (r.tipo === 'sinMonto') return null;
  if (r.tipo === 'noCalculable') {
    return (
      <p className={estilos.noCalculable} data-variante={variante}>
        <NoIndica texto={T.noCalculable[r.motivo]} />
      </p>
    );
  }

  return (
    <div className={estilos.resumen} data-variante={variante}>
      <div className={estilos.linea}>
        {variante === 'normal' && <PiggyBank size={16} aria-hidden className={estilos.icono} />}
        <span className={estilos.ahorro}>
          {variante === 'normal' && <span className={estilos.etiqueta}>{T.ahorras} </span>}
          <strong className="num">{formatearSoles(r.ahorro)}</strong>
        </span>
        <span className={estilos.pagas}>
          {T.pagas} <span className="num">{formatearSoles(r.pagas)}</span>
        </span>
      </div>
      {r.porPersona && (
        <p className={`${estilos.persona} num`}>
          {T.porPersona(formatearSoles(r.porPersona.ahorro), formatearSoles(r.porPersona.pagas))}
        </p>
      )}
      {r.topeAlcanzado && (
        <Insignia tono="alerta" titulo={T.porcentajeRealAyuda(formatearPorcentaje(r.porcentajeEfectivo))}>
          {T.topeAlcanzado} · {T.porcentajeReal(formatearPorcentaje(r.porcentajeEfectivo))}
        </Insignia>
      )}
    </div>
  );
}
