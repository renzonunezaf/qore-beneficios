/**
 * Panel con todos los filtros del listado. Se usa en la barra lateral (escritorio)
 * y dentro del cajón (celular).
 */
import type { ReactNode } from 'react';
import { CalendarDays, Circle, CircleCheck, Heart, X } from 'lucide-react';
import { TEXTOS_MARCAS } from '@/config/marcas';
import { UMBRALES } from '@/config/app';
import { ESTILOS_COCINA, SIN_ESTILO, TEXTOS_COCINA } from '@/config/cocinas';
import { NOMBRES_DIAS, TEXTOS_DIA } from '@/config/dias';
import {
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
import type { Facetas } from '@/lib/facetas';
import { diaDeSemana } from '@/lib/dias';
import { proximoDiaDeSemana, sumarDias } from '@/lib/fechas';
import { formatearPorcentaje } from '@/lib/formato';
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
}

/** Alterna un valor dentro de una lista. */
const alternar = <T,>(lista: readonly T[], valor: T): T[] =>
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

function Grupo({ titulo, ayuda, children }: { titulo: string; ayuda?: string; children: ReactNode }) {
  return (
    <fieldset className={estilos.grupo}>
      <legend className={estilos.titulo}>{titulo}</legend>
      {children}
      {ayuda && <p className={estilos.ayuda}>{ayuda}</p>}
    </fieldset>
  );
}

export function PanelFiltros({ filtros: f, actualizar, facetas, hoy, conteoMarcas }: Props) {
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

  const cocinas = [...ESTILOS_COCINA, SIN_ESTILO].filter((e) => (facetas.cocinas.get(e.id) ?? 0) > 0);

  return (
    <div className={estilos.panel}>
      <Grupo titulo={TEXTOS_MARCAS.filtro} ayuda={TEXTOS_MARCAS.guardadoLocal}>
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
      </Grupo>

      <Grupo titulo={TEXTOS_DIA.filtro} ayuda={TEXTOS_DIA.ayuda}>
        <div className={estilos.chips}>
          {atajos.map((a) => (
            <Chip
              key={a.fecha}
              activo={f.fecha === a.fecha}
              alCambiar={() => actualizar({ fecha: f.fecha === a.fecha ? null : a.fecha })}
            >
              {a.etiqueta}
            </Chip>
          ))}
        </div>
        <div className={estilos.fecha}>
          <CalendarDays size={16} aria-hidden />
          <input
            type="date"
            min={hoy}
            value={f.fecha ?? ''}
            aria-label={TEXTOS_DIA.filtro}
            onChange={(e) => actualizar({ fecha: e.target.value || null })}
          />
          {f.fecha && (
            <button type="button" className={estilos.quitar} onClick={() => actualizar({ fecha: null })}>
              <X size={14} aria-hidden />
              {TEXTOS_DIA.limpiar}
            </button>
          )}
        </div>
      </Grupo>

      <Grupo titulo={TEXTOS_COCINA.filtro} ayuda={TEXTOS_COCINA.ayuda}>
        <div className={estilos.chips}>
          {cocinas.map((e) => (
            <Chip
              key={e.id}
              activo={f.cocinas.includes(e.id)}
              cantidad={facetas.cocinas.get(e.id)}
              alCambiar={() => actualizar({ cocinas: alternar(f.cocinas, e.id) })}
            >
              {e.etiqueta}
            </Chip>
          ))}
        </div>
      </Grupo>

      <Grupo titulo={T.ciudad}>
        <div className={estilos.chips}>
          {facetas.ciudades.map(([ciudad, n]) => (
            <Chip
              key={ciudad}
              activo={f.ciudades.includes(ciudad)}
              cantidad={n}
              alCambiar={() => actualizar({ ciudades: alternar(f.ciudades, ciudad) })}
            >
              {ciudad}
            </Chip>
          ))}
        </div>
      </Grupo>

      <Grupo titulo={T.modalidad} ayuda={T.modalidadAyuda}>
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
      </Grupo>

      <Grupo titulo={T.tipo}>
        <div className={estilos.chips}>
          {TIPOS_ORDEN.filter((t) => facetas.tipos.has(t)).map((t) => (
            <Chip
              key={t}
              activo={f.tipos.includes(t)}
              cantidad={facetas.tipos.get(t)}
              alCambiar={() => actualizar({ tipos: alternar(f.tipos, t) })}
            >
              {TIPOS_DESCUENTO[t]}
            </Chip>
          ))}
        </div>
      </Grupo>

      <Grupo titulo={T.porcentaje} ayuda={T.porcentajeAyuda}>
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
      </Grupo>

      <Grupo titulo={T.uso}>
        <Segmentado opciones={OPCIONES_USO} valor={f.uso} alCambiar={(uso) => actualizar({ uso })} etiqueta={T.uso} completo />
      </Grupo>

      <Grupo titulo={T.cuentaSueldo} ayuda={T.cuentaSueldoAyuda}>
        <Segmentado
          opciones={OPCIONES_CUENTA_SUELDO}
          valor={f.cuentaSueldo}
          alCambiar={(cuentaSueldo) => actualizar({ cuentaSueldo })}
          etiqueta={T.cuentaSueldo}
          completo
        />
      </Grupo>

      <Grupo titulo={T.ficha}>
        <Segmentado
          opciones={OPCIONES_FICHA}
          valor={f.ficha}
          alCambiar={(ficha) => actualizar({ ficha })}
          etiqueta={T.ficha}
          completo
        />
      </Grupo>

      <div className={estilos.grupo}>
        <Interruptor
          etiqueta={T.vigentes}
          activo={f.soloVigentes}
          alCambiar={(soloVigentes) => actualizar({ soloVigentes })}
        />
      </div>
    </div>
  );
}
