/**
 * Panel con todos los filtros del listado. Se usa en la barra lateral (escritorio) y dentro
 * del cajón (celular).
 *
 * Ordenado por las preguntas de quien planea una salida: nivel, cuándo, dónde, qué se le
 * antoja, el descuento, sus marcas y, al final, opciones menos usadas. Cada sección se pliega,
 * muestra un resumen de lo elegido y se puede limpiar sola. Las listas largas (distritos,
 * cocinas) muestran las opciones con más beneficios y un "Ver todos"; lo elegido siempre se ve.
 */
import { useState, type ReactNode } from 'react';
import { CalendarDays, ChevronDown, Circle, CircleCheck, Heart, X } from 'lucide-react';
import { TEXTOS_MARCAS } from '@/config/marcas';
import { NIVELES_QORE, UMBRALES, type NivelQore } from '@/config/app';
import { ESTILOS_COCINA, SIN_ESTILO, TEXTOS_COCINA } from '@/config/cocinas';
import { NOMBRES_DIAS, TEXTOS_DIA } from '@/config/dias';
import {
  FILTROS_INICIALES,
  OPCIONES_CUENTA_SUELDO,
  OPCIONES_FICHA,
  OPCIONES_MARCA,
  OPCIONES_USO,
  TEXTOS_FILTROS as T,
} from '@/config/filtros';
import { MODALIDADES, TIPOS_DESCUENTO } from '@/config/textos';
import { Chip } from '@/components/Chip/Chip';
import { ICONOS_MODALIDAD } from '@/components/IndicadorModalidad/IndicadorModalidad';
import { Interruptor } from '@/components/Interruptor/Interruptor';
import { RangoDoble } from '@/components/RangoDoble/RangoDoble';
import { Segmentado } from '@/components/Segmentado/Segmentado';
import { TEXTOS_NIVEL } from '@/components/SelectorNivel/SelectorNivel';
import type { Facetas } from '@/lib/facetas';
import { diaDeSemana } from '@/lib/dias';
import { proximoDiaDeSemana, sumarDias } from '@/lib/fechas';
import { rangoPorcentajeActivo } from '@/lib/filtros';
import { formatearFecha, formatearPorcentaje } from '@/lib/formato';
import type { FechaISO, TipoDescuento } from '@/types/beneficio';
import type { ClaveModalidad, FiltroMarca, Filtros } from '@/types/filtros';
import estilos from './PanelFiltros.module.css';

interface Props {
  filtros: Filtros;
  actualizar: (cambios: Partial<Filtros>) => void;
  facetas: Facetas;
  hoy: FechaISO;
  /** Cantidad por opción de "Mis marcas" (dentro de la base visible). */
  conteoMarcas: Record<Exclude<FiltroMarca, 'todos'>, number>;
  /** Nivel Qore (se guarda aparte de los filtros, en el navegador). */
  nivel: NivelQore | null;
  setNivel: (nivel: NivelQore | null) => void;
}

/** Alterna un valor dentro de una lista. */
const alternar = <V,>(lista: readonly V[], valor: V): V[] =>
  lista.includes(valor) ? lista.filter((v) => v !== valor) : [...lista, valor];

const MODALIDADES_ORDEN: readonly ClaveModalidad[] = ['salon', 'paraLlevar', 'delivery'];
const TIPOS_ORDEN: readonly TipoDescuento[] = ['porcentaje', 'precio_fijo_soles', 'soles_de_descuento', 'cortesia', 'otro'];
const ICONOS_MARCA: Record<Exclude<FiltroMarca, 'todos'>, ReactNode> = {
  favoritos: <Heart size={14} aria-hidden />,
  noUsados: <Circle size={14} aria-hidden />,
  usados: <CircleCheck size={14} aria-hidden />,
};

/** Viernes, sábado y domingo: atajos para planificar el fin de semana. */
const DIAS_ATAJO = [5, 6, 0] as const;

interface SeccionProps {
  titulo: string;
  /** Resumen de lo elegido (se ve con la sección plegada). */
  resumen?: string | null;
  abiertaInicial: boolean;
  /** Limpia solo esta sección (aparece si hay algo elegido). */
  quitar?: () => void;
  children: ReactNode;
}

function Seccion({ titulo, resumen, abiertaInicial, quitar, children }: SeccionProps) {
  const [abierta, setAbierta] = useState(abiertaInicial);
  return (
    <section className={estilos.seccion} data-abierta={abierta}>
      <div className={estilos.cabecera}>
        <button type="button" className={estilos.alternar} aria-expanded={abierta} onClick={() => setAbierta(!abierta)}>
          <span className={estilos.textos}>
            <span className={estilos.titulo}>{titulo}</span>
            {resumen && <span className={estilos.resumen}>{resumen}</span>}
          </span>
          <ChevronDown size={18} className={estilos.flecha} aria-hidden />
        </button>
        {resumen && quitar && (
          <button type="button" className={estilos.quitarSeccion} onClick={quitar} aria-label={`${T.quitarSeccion}: ${titulo}`}>
            <X size={14} aria-hidden />
          </button>
        )}
      </div>
      {abierta && <div className={estilos.cuerpo}>{children}</div>}
    </section>
  );
}

function Bloque({ titulo, ayuda, children }: { titulo?: string; ayuda?: string; children: ReactNode }) {
  return (
    <div className={estilos.bloque}>
      {titulo && <p className={estilos.subtitulo}>{titulo}</p>}
      {children}
      {ayuda && <p className={estilos.ayuda}>{ayuda}</p>}
    </div>
  );
}

/** Chips con "Ver todos": muestra primero las opciones con más beneficios y las elegidas. */
function ChipsLargos<V extends string>({
  opciones,
  elegidos,
  alCambiar,
}: {
  opciones: ReadonlyArray<{ valor: V; etiqueta: string; cantidad?: number }>;
  elegidos: readonly V[];
  alCambiar: (valor: V) => void;
}) {
  const [todos, setTodos] = useState(false);
  const limite = T.visiblesAntesDeVerTodos;
  const visibles = todos
    ? opciones
    : opciones.filter((o, i) => i < limite || elegidos.includes(o.valor));
  const ocultos = opciones.length - visibles.length;
  return (
    <div className={estilos.chips}>
      {visibles.map((o) => (
        <Chip key={o.valor} activo={elegidos.includes(o.valor)} cantidad={o.cantidad} alCambiar={() => alCambiar(o.valor)}>
          {o.etiqueta}
        </Chip>
      ))}
      {(ocultos > 0 || todos) && opciones.length > limite && (
        <button type="button" className={estilos.verTodos} onClick={() => setTodos(!todos)}>
          {todos ? T.verMenos : T.verTodos(opciones.length)}
        </button>
      )}
    </div>
  );
}

const lista = (v: readonly string[]) => (v.length ? v.join(', ') : null);

export function PanelFiltros({ filtros: f, actualizar, facetas, hoy, conteoMarcas, nivel, setNivel }: Props) {
  const i = FILTROS_INICIALES;
  const manana = sumarDias(hoy, 1);
  const atajos: Array<{ fecha: FechaISO; etiqueta: string }> = [
    { fecha: hoy, etiqueta: 'Hoy' },
    { fecha: manana, etiqueta: 'Mañana' },
    // Próximo viernes, sábado y domingo (sin repetir hoy ni mañana).
    ...DIAS_ATAJO.map((d) => proximoDiaDeSemana(hoy, d))
      .filter((fecha) => fecha !== hoy && fecha !== manana)
      .map((fecha) => ({
        fecha,
        etiqueta: `${NOMBRES_DIAS[diaDeSemana(fecha)]!.slice(0, 3)} ${Number(fecha.slice(8))}`,
      })),
  ].sort((a, b) => a.fecha.localeCompare(b.fecha));

  const cocinas = [...ESTILOS_COCINA, SIN_ESTILO]
    .filter((e) => (facetas.cocinas.get(e.id) ?? 0) > 0)
    .map((e) => ({ valor: e.id, etiqueta: e.etiqueta, cantidad: facetas.cocinas.get(e.id) }))
    .sort((a, z) => (z.cantidad ?? 0) - (a.cantidad ?? 0));
  const etiquetaCocina = new Map(cocinas.map((c) => [c.valor, c.etiqueta]));
  const distritos = facetas.distritos.map(([d, n]) => ({ valor: d, etiqueta: d, cantidad: n }));

  // Resúmenes por sección (con la sección plegada se ve qué hay elegido).
  const resumenCuando = f.fecha ? formatearFecha(f.fecha) : null;
  const resumenDonde = lista([...f.distritos, ...f.ciudades]);
  const resumenAntojo = lista([
    ...f.cocinas.map((c) => etiquetaCocina.get(c) ?? c),
    ...f.modalidades.map((m) => MODALIDADES[m]),
  ]);
  const porcentaje = rangoPorcentajeActivo(f)
    ? `${formatearPorcentaje(f.porcentajeMin)}–${formatearPorcentaje(f.porcentajeMax)}`
    : null;
  const resumenDescuento = lista([
    ...(porcentaje ? [porcentaje] : []),
    ...f.tipos.map((t) => TIPOS_DESCUENTO[t]),
    ...(f.uso !== i.uso ? [OPCIONES_USO.find((o) => o.valor === f.uso)?.etiqueta ?? f.uso] : []),
  ]);
  const resumenMarcas = f.marca !== i.marca ? (OPCIONES_MARCA.find((o) => o.valor === f.marca)?.etiqueta ?? null) : null;
  const masActivo = f.cuentaSueldo !== i.cuentaSueldo || f.ficha !== i.ficha || f.soloVigentes !== i.soloVigentes;
  const resumenMas = masActivo
    ? lista([
        ...(f.cuentaSueldo !== i.cuentaSueldo ? [`${T.cuentaSueldo}: ${OPCIONES_CUENTA_SUELDO.find((o) => o.valor === f.cuentaSueldo)?.etiqueta}`] : []),
        ...(f.ficha !== i.ficha ? [OPCIONES_FICHA.find((o) => o.valor === f.ficha)?.etiqueta ?? ''] : []),
        ...(f.soloVigentes !== i.soloVigentes ? ['Incluye no vigentes'] : []),
      ])
    : null;

  return (
    <div className={estilos.panel}>
      <Seccion
        titulo={T.secciones.nivel}
        resumen={nivel === null ? TEXTOS_NIVEL.todos : TEXTOS_NIVEL.corto(nivel)}
        abiertaInicial
      >
        <Bloque ayuda={T.nivelAyuda}>
          <div className={estilos.chips} role="radiogroup" aria-label={T.secciones.nivel}>
            <Chip activo={nivel === null} alCambiar={() => setNivel(null)}>
              {TEXTOS_NIVEL.todos}
            </Chip>
            {NIVELES_QORE.map((n) => (
              <Chip key={n} activo={nivel === n} alCambiar={() => setNivel(nivel === n ? null : n)}>
                {TEXTOS_NIVEL.corto(n)}
              </Chip>
            ))}
          </div>
        </Bloque>
      </Seccion>

      <Seccion titulo={T.secciones.cuando} resumen={resumenCuando} abiertaInicial quitar={() => actualizar({ fecha: null })}>
        <Bloque ayuda={TEXTOS_DIA.ayuda}>
          <div className={estilos.chips}>
            {atajos.map((a) => (
              <Chip key={a.fecha} activo={f.fecha === a.fecha} alCambiar={() => actualizar({ fecha: f.fecha === a.fecha ? null : a.fecha })}>
                {a.etiqueta}
              </Chip>
            ))}
          </div>
          <label className={estilos.fecha}>
            <CalendarDays size={16} aria-hidden />
            <span className="sr-only">{TEXTOS_DIA.filtro}</span>
            <input type="date" min={hoy} value={f.fecha ?? ''} onChange={(e) => actualizar({ fecha: e.target.value || null })} />
          </label>
        </Bloque>
      </Seccion>

      <Seccion
        titulo={T.secciones.donde}
        resumen={resumenDonde}
        abiertaInicial
        quitar={() => actualizar({ distritos: [], ciudades: [] })}
      >
        {distritos.length > 0 && (
          <Bloque titulo={T.distrito} ayuda={T.distritoAyuda}>
            <ChipsLargos opciones={distritos} elegidos={f.distritos} alCambiar={(d) => actualizar({ distritos: alternar(f.distritos, d) })} />
          </Bloque>
        )}
        <Bloque titulo={T.ciudad}>
          <div className={estilos.chips}>
            {facetas.ciudades.map(([ciudad, n]) => (
              <Chip key={ciudad} activo={f.ciudades.includes(ciudad)} cantidad={n} alCambiar={() => actualizar({ ciudades: alternar(f.ciudades, ciudad) })}>
                {ciudad}
              </Chip>
            ))}
          </div>
        </Bloque>
      </Seccion>

      <Seccion
        titulo={T.secciones.antojo}
        resumen={resumenAntojo}
        abiertaInicial
        quitar={() => actualizar({ cocinas: [], modalidades: [], incluirModalidadNoIndica: false })}
      >
        <Bloque titulo={TEXTOS_COCINA.filtro} ayuda={TEXTOS_COCINA.ayuda}>
          <ChipsLargos opciones={cocinas} elegidos={f.cocinas} alCambiar={(c) => actualizar({ cocinas: alternar(f.cocinas, c) })} />
        </Bloque>
        <Bloque titulo={T.modalidad} ayuda={T.modalidadAyuda}>
          <div className={estilos.chips}>
            {MODALIDADES_ORDEN.map((m) => {
              const Icono = ICONOS_MODALIDAD[m];
              return (
                <Chip
                  key={m}
                  activo={f.modalidades.includes(m)}
                  cantidad={facetas.modalidades[m]}
                  icono={<Icono size={14} aria-hidden />}
                  alCambiar={() => actualizar({ modalidades: alternar(f.modalidades, m) })}
                >
                  {MODALIDADES[m]}
                </Chip>
              );
            })}
          </div>
          {f.modalidades.length > 0 && (
            <label className={estilos.casilla}>
              <input
                type="checkbox"
                checked={f.incluirModalidadNoIndica}
                onChange={(e) => actualizar({ incluirModalidadNoIndica: e.target.checked })}
              />
              {T.incluirNoIndica}
            </label>
          )}
        </Bloque>
      </Seccion>

      <Seccion
        titulo={T.secciones.descuento}
        resumen={resumenDescuento}
        abiertaInicial={resumenDescuento !== null}
        quitar={() =>
          actualizar({ tipos: [], porcentajeMin: i.porcentajeMin, porcentajeMax: i.porcentajeMax, uso: i.uso })
        }
      >
        <Bloque titulo={T.porcentaje} ayuda={T.porcentajeAyuda}>
          <RangoDoble
            min={UMBRALES.porcentajeMinimo}
            max={UMBRALES.porcentajeMaximo}
            paso={UMBRALES.porcentajePaso}
            desde={f.porcentajeMin}
            hasta={f.porcentajeMax}
            etiqueta={T.porcentaje}
            formato={formatearPorcentaje}
            alCambiar={(porcentajeMin, porcentajeMax) => actualizar({ porcentajeMin, porcentajeMax })}
          />
        </Bloque>
        <Bloque titulo={T.tipo}>
          <div className={estilos.chips}>
            {TIPOS_ORDEN.filter((t) => facetas.tipos.has(t)).map((t) => (
              <Chip key={t} activo={f.tipos.includes(t)} cantidad={facetas.tipos.get(t)} alCambiar={() => actualizar({ tipos: alternar(f.tipos, t) })}>
                {TIPOS_DESCUENTO[t]}
              </Chip>
            ))}
          </div>
        </Bloque>
        <Bloque titulo={T.uso}>
          <Segmentado opciones={OPCIONES_USO} valor={f.uso} alCambiar={(uso) => actualizar({ uso })} etiqueta={T.uso} completo />
        </Bloque>
      </Seccion>

      <Seccion
        titulo={T.secciones.marcas}
        resumen={resumenMarcas}
        abiertaInicial={resumenMarcas !== null}
        quitar={() => actualizar({ marca: 'todos' })}
      >
        <Bloque ayuda={TEXTOS_MARCAS.guardadoLocal}>
          <div className={estilos.chips}>
            {OPCIONES_MARCA.filter((o) => o.valor !== 'todos').map((o) => {
              const valor = o.valor as Exclude<FiltroMarca, 'todos'>;
              return (
                <Chip
                  key={valor}
                  activo={f.marca === valor}
                  cantidad={conteoMarcas[valor]}
                  icono={ICONOS_MARCA[valor]}
                  alCambiar={() => actualizar({ marca: f.marca === valor ? 'todos' : valor })}
                >
                  {o.etiqueta}
                </Chip>
              );
            })}
          </div>
        </Bloque>
      </Seccion>

      <Seccion
        titulo={T.secciones.mas}
        resumen={resumenMas}
        abiertaInicial={masActivo}
        quitar={() => actualizar({ cuentaSueldo: i.cuentaSueldo, ficha: i.ficha, soloVigentes: i.soloVigentes })}
      >
        <Bloque>
          <Interruptor etiqueta={T.vigentes} activo={f.soloVigentes} alCambiar={(soloVigentes) => actualizar({ soloVigentes })} />
        </Bloque>
        <Bloque titulo={T.cuentaSueldo} ayuda={T.cuentaSueldoAyuda}>
          <Segmentado
            opciones={OPCIONES_CUENTA_SUELDO}
            valor={f.cuentaSueldo}
            alCambiar={(cuentaSueldo) => actualizar({ cuentaSueldo })}
            etiqueta={T.cuentaSueldo}
            completo
          />
        </Bloque>
        <Bloque titulo={T.ficha}>
          <Segmentado opciones={OPCIONES_FICHA} valor={f.ficha} alCambiar={(ficha) => actualizar({ ficha })} etiqueta={T.ficha} completo />
        </Bloque>
      </Seccion>
    </div>
  );
}
