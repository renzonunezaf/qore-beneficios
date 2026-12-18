/**
 * Resultado de "¿vale el día elegido?" en una tarjeta o fila.
 * Solo se muestra cuando hay una fecha elegida y el resultado merece atención.
 */
import { CalendarCheck, CalendarClock, CalendarSearch } from 'lucide-react';
import { TEXTOS_DIA } from '@/config/dias';
import { Insignia, type TonoInsignia } from '@/components/Insignia/Insignia';
import type { EvaluacionDia } from '@/lib/dias';

const TONOS: Partial<Record<EvaluacionDia['estado'], TonoInsignia>> = {
  aplica: 'ahorro',
  horario: 'info',
  revisar: 'alerta',
};

export function EstadoDia({ evaluacion }: { evaluacion: EvaluacionDia }) {
  const tono = TONOS[evaluacion.estado];
  if (!tono) return null;
  const Icono = evaluacion.estado === 'aplica' ? CalendarCheck : evaluacion.estado === 'horario' ? CalendarClock : CalendarSearch;
  const detalle = [...evaluacion.motivos, ...evaluacion.textos].join('\n');
  return (
    <Insignia tono={tono} icono={<Icono size={12} aria-hidden />} titulo={detalle || undefined}>
      {TEXTOS_DIA.estados[evaluacion.estado]}
    </Insignia>
  );
}
