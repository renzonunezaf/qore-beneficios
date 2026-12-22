/**
 * Insignia de un descuento confirmado en la app del BCP para ciertos niveles
 * (lib/descuentosPorNivel.ts). No muestra nada en los demás beneficios.
 */
import { BadgeCheck } from 'lucide-react';
import { TEXTOS_POR_NIVEL as T } from '@/config/textos';
import { Insignia } from '@/components/Insignia/Insignia';
import { formatearFecha, formatearLista } from '@/lib/formato';
import type { Beneficio } from '@/types/beneficio';

export function InsigniaNivel({ beneficio: b }: { beneficio: Beneficio }) {
  if (!b.confirmado) return null;
  return (
    <Insignia tono="info" icono={<BadgeCheck size={12} aria-hidden />} titulo={T.insigniaAyuda(formatearFecha(b.confirmado.fecha))}>
      {T.insignia(formatearLista(b.confirmado.niveles))}
    </Insignia>
  );
}
