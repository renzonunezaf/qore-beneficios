/**
 * Estado de uso personal de un beneficio ya usado:
 * - `insignia` (tarjetas y tabla): "Ya usado · fecha" o "Usado el fecha".
 * - `nota` (ficha): explica qué implica según el tipo de uso, sin repetir la fecha.
 */
import { CircleCheck } from 'lucide-react';
import { TEXTOS_MARCAS as T } from '@/config/marcas';
import { Insignia, type TonoInsignia } from '@/components/Insignia/Insignia';
import type { AccionMarcas } from '@/hooks/useMarcas';
import { formatearFecha } from '@/lib/formato';
import type { EstadoUso } from '@/lib/marcas';
import type { Beneficio } from '@/types/beneficio';
import estilos from './InsigniaUso.module.css';

type EstadoUsado = Exclude<EstadoUso, 'disponible'>;

const TONOS: Record<EstadoUsado, TonoInsignia> = {
  agotado: 'neutro',
  reutilizable: 'ahorro',
  incierto: 'alerta',
};

const NOTAS: Record<EstadoUsado, string> = {
  agotado: T.agotadoDetalle,
  reutilizable: T.usadoIlimitado,
  incierto: T.usadoSinDato,
};

interface Props {
  beneficio: Beneficio;
  marcas: AccionMarcas;
  variante?: 'insignia' | 'nota';
}

export function InsigniaUso({ beneficio, marcas, variante = 'insignia' }: Props) {
  const estado = marcas.estado(beneficio);
  const fecha = marcas.fechaUso(beneficio.id);
  if (estado === 'disponible' || !fecha) return null;

  if (variante === 'nota') {
    return (
      <p className={estilos.nota} data-estado={estado}>
        {NOTAS[estado]}
      </p>
    );
  }
  return (
    <Insignia tono={TONOS[estado]} icono={<CircleCheck size={12} aria-hidden />} titulo={NOTAS[estado]}>
      {estado === 'agotado' ? `${T.yaUsado} · ${formatearFecha(fecha)}` : T.usadoEl(formatearFecha(fecha))}
    </Insignia>
  );
}
