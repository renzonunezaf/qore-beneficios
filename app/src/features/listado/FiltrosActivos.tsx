/**
 * Fila de "chips" con los filtros activos; cada uno se quita con un clic.
 */
import { X } from 'lucide-react';
import { UMBRALES } from '@/config/app';
import { ESTILOS_COCINA, SIN_ESTILO } from '@/config/cocinas';
import {
  FILTROS_INICIALES,
  OPCIONES_CUENTA_SUELDO,
  OPCIONES_FICHA,
  OPCIONES_MARCA,
  TEXTOS_FILTROS as T,
} from '@/config/filtros';
import { MODALIDADES, TIPOS_DESCUENTO, TIPOS_USO } from '@/config/textos';
import { diaDeSemana } from '@/lib/dias';
import { NOMBRES_DIAS } from '@/config/dias';
import { rangoPorcentajeActivo } from '@/lib/filtros';
import { formatearFecha, formatearPorcentaje } from '@/lib/formato';
import type { Filtros } from '@/types/filtros';
import estilos from './FiltrosActivos.module.css';

interface Props {
  filtros: Filtros;
  actualizar: (cambios: Partial<Filtros>) => void;
  limpiar: () => void;
}

const ETIQUETA_COCINA = new Map<string, string>([
  ...ESTILOS_COCINA.map((e) => [e.id, e.etiqueta] as [string, string]),
  [SIN_ESTILO.id, SIN_ESTILO.etiqueta],
]);

export function FiltrosActivos({ filtros: f, actualizar, limpiar }: Props) {
  const chips: Array<{ clave: string; etiqueta: string; quitar: Partial<Filtros> }> = [];

  if (f.fecha)
    chips.push({
      clave: 'fecha',
      etiqueta: `${NOMBRES_DIAS[diaDeSemana(f.fecha)]} ${formatearFecha(f.fecha)}`,
      quitar: { fecha: null },
    });
  f.distritos.forEach((d) =>
    chips.push({ clave: `distrito-${d}`, etiqueta: d, quitar: { distritos: f.distritos.filter((x) => x !== d) } }),
  );
  f.cocinas.forEach((c) =>
    chips.push({ clave: `cocina-${c}`, etiqueta: ETIQUETA_COCINA.get(c) ?? c, quitar: { cocinas: f.cocinas.filter((x) => x !== c) } }),
  );
  f.ciudades.forEach((c) => chips.push({ clave: `ciudad-${c}`, etiqueta: c, quitar: { ciudades: f.ciudades.filter((x) => x !== c) } }));
  f.modalidades.forEach((m) =>
    chips.push({
      clave: `modalidad-${m}`,
      etiqueta: MODALIDADES[m],
      quitar: { modalidades: f.modalidades.filter((x) => x !== m) },
    }),
  );
  f.tipos.forEach((t) => chips.push({ clave: `tipo-${t}`, etiqueta: TIPOS_DESCUENTO[t], quitar: { tipos: f.tipos.filter((x) => x !== t) } }));
  if (rangoPorcentajeActivo(f))
    chips.push({
      clave: 'porcentaje',
      etiqueta: `${formatearPorcentaje(f.porcentajeMin)} – ${formatearPorcentaje(f.porcentajeMax)}`,
      quitar: { porcentajeMin: UMBRALES.porcentajeMinimo, porcentajeMax: UMBRALES.porcentajeMaximo },
    });
  if (f.uso !== 'todos') chips.push({ clave: 'uso', etiqueta: TIPOS_USO[f.uso], quitar: { uso: 'todos' } });
  if (f.cuentaSueldo !== 'todos')
    chips.push({
      clave: 'sueldo',
      etiqueta: `Cuenta Sueldo: ${OPCIONES_CUENTA_SUELDO.find((o) => o.valor === f.cuentaSueldo)?.etiqueta}`,
      quitar: { cuentaSueldo: 'todos' },
    });
  if (f.ficha !== 'todas')
    chips.push({
      clave: 'ficha',
      etiqueta: `Fichas ${OPCIONES_FICHA.find((o) => o.valor === f.ficha)?.etiqueta.toLowerCase()}`,
      quitar: { ficha: 'todas' },
    });
  if (f.marca !== 'todos')
    chips.push({
      clave: 'marca',
      etiqueta: OPCIONES_MARCA.find((o) => o.valor === f.marca)?.etiqueta ?? f.marca,
      quitar: { marca: 'todos' },
    });
  if (f.soloVigentes !== FILTROS_INICIALES.soloVigentes)
    chips.push({ clave: 'vigentes', etiqueta: 'Incluye no vigentes', quitar: { soloVigentes: FILTROS_INICIALES.soloVigentes } });

  if (!chips.length) return null;

  return (
    <div className={estilos.fila}>
      {chips.map((c) => (
        <button key={c.clave} type="button" className={estilos.chip} onClick={() => actualizar(c.quitar)}>
          {c.etiqueta}
          <X size={13} aria-label="Quitar filtro" />
        </button>
      ))}
      <button type="button" className={estilos.limpiar} onClick={limpiar}>
        {T.limpiar}
      </button>
    </div>
  );
}
