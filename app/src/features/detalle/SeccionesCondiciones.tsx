/**
 * Secciones sobre el contenido del beneficio: descuento, condiciones propias,
 * restricciones y condiciones completas. Todo el texto es el original del BCP.
 */
import {
  BookMarked,
  CalendarX2,
  CircleCheck,
  Clock,
  FileText,
  ListChecks,
  Percent,
  Repeat,
  ShieldAlert,
  Store,
  Users,
  UsersRound,
  Utensils,
  type LucideIcon,
} from 'lucide-react';
import { TEXTOS_CALCULADORA } from '@/config/calculadora';
import { TEXTOS_DETALLE as T } from '@/config/detalle';
import { BarraCalculadora } from '@/features/calculadora/BarraCalculadora';
import { ResumenAhorro } from '@/features/calculadora/ResumenAhorro';
import { useCalculadora } from '@/hooks/useCalculadora';
import { esCalculable } from '@/lib/ahorro';
import { NOMBRES_DIAS } from '@/config/dias';
import { RESTRICCIONES, SIN_DATO } from '@/config/textos';
import { NoIndica } from '@/components/NoIndica/NoIndica';
import { diaDeSemana } from '@/lib/dias';
import { formatearFecha } from '@/lib/formato';
import { textoDescuento, textoTope } from '@/lib/presentacion';
import type { Beneficio, Restricciones } from '@/types/beneficio';
import { Seccion } from './Seccion';
import estilos from './Detalle.module.css';

type ClaveRestriccion = keyof Restricciones;

const ICONOS_RESTRICCION: Record<ClaveRestriccion, LucideIcon> = {
  fechasExcluidas: CalendarX2,
  diasYHorarios: Clock,
  locales: Store,
  alcanceConsumo: Utensils,
  reserva: BookMarked,
  frecuencia: Repeat,
  limitePorMesa: Users,
  comensales: UsersRound,
};

const ORDEN_RESTRICCIONES: readonly ClaveRestriccion[] = [
  'diasYHorarios',
  'fechasExcluidas',
  'alcanceConsumo',
  'locales',
  'reserva',
  'limitePorMesa',
  'comensales',
  'frecuencia',
];

/** "jue 24 dic". */
const fechaCorta = (iso: string) =>
  `${NOMBRES_DIAS[diaDeSemana(iso)]!.slice(0, 3).toLowerCase()} ${formatearFecha(iso).replace(/\s\d{4}$/, '')}`;

export function SeccionDescuento({ beneficio: b, orden }: { beneficio: Beneficio; orden: number }) {
  const d = textoDescuento(b);
  const tope = textoTope(b);
  const textoFichaDistinto = b.descuento.textoFicha && b.descuento.textoFicha !== b.descuento.texto;
  const calc = useCalculadora();
  return (
    <Seccion titulo={T.descuento.titulo} Icono={Percent} orden={orden}>
      <div className={estilos.cifras}>
        <div>
          <p className={`${estilos.cifraPrincipal} num`} data-tipo={b.descuento.tipo}>
            {d.principal}
          </p>
          <p className={estilos.cifraEtiqueta}>{d.secundario}</p>
        </div>
        {(tope || b.descuento.tipo === 'porcentaje') && (
          <div className={estilos.cifraTope}>
            <p className={estilos.cifraEtiqueta}>Tope</p>
            {tope ? (
              <>
                <p className={`${estilos.cifraSecundaria} num`}>{tope}</p>
                {b.tope.alcance && <p className={estilos.cifraEtiqueta}>{b.tope.alcance}</p>}
              </>
            ) : (
              <NoIndica texto={b.fichaPublicada ? SIN_DATO.sinTope : SIN_DATO.noIndica} />
            )}
          </div>
        )}
      </div>
      {esCalculable(b) ? (
        <div className={estilos.calculadora}>
          <BarraCalculadora
            monto={calc.monto}
            personas={calc.personas}
            setMonto={calc.setMonto}
            setPersonas={calc.setPersonas}
            limpiar={calc.limpiar}
          />
          <ResumenAhorro resultado={calc.calcular(b)} />
        </div>
      ) : (
        <p className={estilos.ausentes}>
          <NoIndica texto={TEXTOS_CALCULADORA.noCalculable.tipoNoPorcentual} />
        </p>
      )}
      {(b.tope.texto || textoFichaDistinto) && (
        <dl className={estilos.notas}>
          {b.tope.texto && (
            <div>
              <dt>{T.descuento.topeTexto}</dt>
              <dd>“{b.tope.texto}”</dd>
            </div>
          )}
          {textoFichaDistinto && (
            <>
              <div>
                <dt>{T.descuento.textoCatalogo}</dt>
                <dd>{b.descuento.texto}</dd>
              </div>
              <div>
                <dt>{T.descuento.textoFicha}</dt>
                <dd>{b.descuento.textoFicha}</dd>
              </div>
            </>
          )}
        </dl>
      )}
    </Seccion>
  );
}

export function SeccionLetraPequena({ beneficio: b, orden }: { beneficio: Beneficio; orden: number }) {
  return (
    <Seccion titulo={T.letraPequena.titulo} Icono={ListChecks} orden={orden} ayuda={T.letraPequena.ayuda} destacada>
      {b.condicionesEspecificas.length ? (
        <ul className={estilos.listaMarcada}>
          {b.condicionesEspecificas.map((c, i) => (
            <li key={i}>
              <CircleCheck size={16} aria-hidden />
              <span>{c}</span>
            </li>
          ))}
        </ul>
      ) : (
        <NoIndica texto={T.letraPequena.vacio} />
      )}
    </Seccion>
  );
}

export function SeccionRestricciones({ beneficio: b, orden }: { beneficio: Beneficio; orden: number }) {
  const r = b.restricciones;
  const presentes = ORDEN_RESTRICCIONES.filter((k) => r[k].length > 0);
  const ausentes = ORDEN_RESTRICCIONES.filter((k) => r[k].length === 0);

  return (
    <Seccion titulo={T.restricciones.titulo} Icono={ShieldAlert} orden={orden}>
      <div className={estilos.grupos}>
        {presentes.map((k) => {
          const Icono = ICONOS_RESTRICCION[k];
          return (
            <div key={k} className={estilos.grupo}>
              <h3 className={estilos.grupoTitulo}>
                <Icono size={15} aria-hidden />
                {RESTRICCIONES[k]}
              </h3>
              {k === 'fechasExcluidas' ? (
                <ul className={estilos.fechas}>
                  {r.fechasExcluidas.map((f) => (
                    <li key={f}>{fechaCorta(f)}</li>
                  ))}
                </ul>
              ) : (
                <ul className={estilos.oraciones}>
                  {r[k].map((o, i) => (
                    <li key={i}>{o}</li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
      {ausentes.length > 0 && (
        <p className={estilos.ausentes}>
          <NoIndica texto={`${T.restricciones.sinMenciones}: ${ausentes.map((k) => RESTRICCIONES[k].toLowerCase()).join(', ')}.`} />
        </p>
      )}
    </Seccion>
  );
}

export function SeccionCondiciones({ beneficio: b, orden }: { beneficio: Beneficio; orden: number }) {
  return (
    <Seccion titulo={T.condiciones.titulo} Icono={FileText} orden={orden}>
      <details className={estilos.plegable}>
        <summary>{T.condiciones.ver(b.condiciones.length)}</summary>
        <ol className={estilos.numeradas}>
          {b.condiciones.map((c, i) => (
            <li key={i}>{c}</li>
          ))}
        </ol>
      </details>
    </Seccion>
  );
}
