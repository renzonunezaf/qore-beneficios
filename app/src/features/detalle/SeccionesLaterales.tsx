/**
 * Secciones de la columna lateral: vigencia (y si vale el día de la salida),
 * pago y requisitos, y alertas de datos. La carta y el contacto están en
 * SeccionCartaContacto.
 */
import { useState } from 'react';
import { CalendarDays, CreditCard, TriangleAlert } from 'lucide-react';
import { TEXTOS_DETALLE as T } from '@/config/detalle';
import { NOMBRES_DIAS, TEXTOS_DIA } from '@/config/dias';
import { MEDIO_PAGO, REQUISITOS, SIN_DATO, TIPOS_USO } from '@/config/textos';
import { NoIndica } from '@/components/NoIndica/NoIndica';
import { ValorTriEstado } from '@/components/ValorTriEstado/ValorTriEstado';
import { diaDeSemana, evaluarDia } from '@/lib/dias';
import { diasParaVencer, estadoVigencia } from '@/lib/fechas';
import { formatearFecha } from '@/lib/formato';
import { cuentaSueldoTriEstado } from '@/lib/triEstado';
import type { Beneficio, FechaISO } from '@/types/beneficio';
import { sinAlertaDeFicha } from '@/features/listado/Avisos';
import { Seccion } from './Seccion';
import estilos from './Detalle.module.css';

interface PropsVigencia {
  beneficio: Beneficio;
  orden: number;
  hoy: FechaISO;
  /** Día elegido en el listado, si lo hay. */
  fechaInicial: FechaISO | null;
}

export function SeccionVigencia({ beneficio: b, orden, hoy, fechaInicial }: PropsVigencia) {
  const [fecha, setFecha] = useState<FechaISO>(fechaInicial ?? hoy);
  const estado = estadoVigencia(b, hoy);
  const dias = diasParaVencer(b, hoy);
  const evaluacion = evaluarDia(b, fecha);
  const v = b.vigencia;

  return (
    <Seccion titulo={T.vigencia.titulo} Icono={CalendarDays} orden={orden}>
      <dl className={estilos.filas}>
        <div>
          <dt>{T.vigencia.rango}</dt>
          <dd>
            {v.desde ? formatearFecha(v.desde) : <NoIndica />} – {v.hastaEfectiva ? formatearFecha(v.hastaEfectiva) : <NoIndica />}
            <span className={estilos.estadoVigencia} data-estado={estado}>
              {estado === 'vigente' && dias !== null
                ? T.vigencia.quedan(dias)
                : estado === 'vencido'
                  ? T.vigencia.vencido
                  : estado === 'porIniciar'
                    ? T.vigencia.porIniciar
                    : SIN_DATO.sinFecha}
            </span>
          </dd>
        </div>
        <div>
          <dt>{T.vigencia.uso}</dt>
          <dd>{v.uso ? TIPOS_USO[v.uso] : <NoIndica />}</dd>
        </div>
        {v.inconsistenciaUso && v.usoSegunCondiciones && (
          <div>
            <dt>{T.vigencia.usoCondiciones}</dt>
            <dd className={estilos.textoAlerta}>{TIPOS_USO[v.usoSegunCondiciones]}</dd>
          </div>
        )}
      </dl>

      <div className={estilos.dia}>
        <label className={estilos.diaEtiqueta}>
          {T.vigencia.dia}
          <input type="date" value={fecha} min={hoy} onChange={(e) => e.target.value && setFecha(e.target.value)} />
        </label>
        <p className={estilos.diaResultado} data-estado={evaluacion.estado}>
          <strong>
            {NOMBRES_DIAS[diaDeSemana(fecha)]} {formatearFecha(fecha)}:{' '}
            {evaluacion.estado === 'noIndica' ? T.vigencia.diaSinFicha : TEXTOS_DIA.estados[evaluacion.estado]}
          </strong>
        </p>
        {(evaluacion.motivos.length > 0 || evaluacion.textos.length > 0) && (
          <ul className={estilos.oraciones}>
            {evaluacion.motivos.map((m) => (
              <li key={m}>{m}</li>
            ))}
            {evaluacion.textos.map((t, i) => (
              <li key={i} className={estilos.cita}>
                “{t}”
              </li>
            ))}
          </ul>
        )}
      </div>
    </Seccion>
  );
}

export function SeccionPago({ beneficio: b, orden }: { beneficio: Beneficio; orden: number }) {
  const pago = Object.keys(MEDIO_PAGO) as Array<keyof typeof MEDIO_PAGO>;
  const requisitos = Object.keys(REQUISITOS) as Array<keyof typeof REQUISITOS>;
  return (
    <Seccion titulo={T.pago.titulo} Icono={CreditCard} orden={orden}>
      <dl className={estilos.filas}>
        {pago.map((k) => (
          <div key={k}>
            <dt>{MEDIO_PAGO[k]}</dt>
            <dd>
              <ValorTriEstado valor={b.medioPago[k]} textoFalso={T.pago.noMenciona} />
            </dd>
          </div>
        ))}
        {requisitos.map((k) => (
          <div key={k}>
            <dt>{REQUISITOS[k]}</dt>
            <dd>
              <ValorTriEstado valor={b.requisitos[k]} textoFalso={T.pago.noMenciona} />
            </dd>
          </div>
        ))}
        <div>
          <dt>{T.pago.cuentaSueldo}</dt>
          <dd>
            <ValorTriEstado valor={cuentaSueldoTriEstado(b)} />
          </dd>
        </div>
      </dl>
      {b.medioPago.texto.length > 0 && (
        <details className={estilos.plegable}>
          <summary>{T.pago.textoPago}</summary>
          <ul className={estilos.oraciones}>
            {b.medioPago.texto.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </details>
      )}
    </Seccion>
  );
}

export function SeccionAlertas({ beneficio: b, orden }: { beneficio: Beneficio; orden: number }) {
  // "Ficha no publicada" ya se dice una vez bajo la cabecera.
  const alertas = sinAlertaDeFicha(b);
  if (!alertas.length) return null;
  return (
    <Seccion titulo={T.alertas.titulo} Icono={TriangleAlert} orden={orden} ayuda={T.alertas.ayuda}>
      <ul className={estilos.alertas}>
        {alertas.map((a) => (
          <li key={a}>{a}</li>
        ))}
      </ul>
    </Seccion>
  );
}
