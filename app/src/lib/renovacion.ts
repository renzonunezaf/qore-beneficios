/**
 * Renovación trimestral del catálogo (funciones puras).
 *
 * El fin del periodo vigente se deduce de los datos: es la fecha de fin (`hastaEfectiva`)
 * más frecuente del catálogo. Así no hay que actualizar ninguna fecha en el código.
 */
import type { Beneficio, FechaISO } from '@/types/beneficio';
import { diasEntre } from './fechas';

/** Fecha de fin más frecuente (`null` si ningún beneficio tiene fecha). Empate: la más tardía. */
export function finDelPeriodo(beneficios: readonly Beneficio[]): FechaISO | null {
  const conteo = new Map<FechaISO, number>();
  for (const b of beneficios) {
    const f = b.vigencia.hastaEfectiva;
    if (f) conteo.set(f, (conteo.get(f) ?? 0) + 1);
  }
  let mejor: FechaISO | null = null;
  let maximo = 0;
  for (const [fecha, n] of conteo) {
    if (n > maximo || (n === maximo && mejor !== null && fecha > mejor)) {
      mejor = fecha;
      maximo = n;
    }
  }
  return mejor;
}

export type EstadoRenovacion =
  | { estado: 'sinDatos' }
  /** Faltan más días que el umbral de aviso. */
  | { estado: 'normal'; fin: FechaISO; dias: number }
  /** Faltan `dias` (≤ umbral): conviene estar atento a la renovación. */
  | { estado: 'proxima'; fin: FechaISO; dias: number }
  /** El periodo ya terminó: los datos están desactualizados. */
  | { estado: 'vencida'; fin: FechaISO; dias: number };

export function estadoRenovacion(beneficios: readonly Beneficio[], hoy: FechaISO, diasAviso: number): EstadoRenovacion {
  const fin = finDelPeriodo(beneficios);
  if (!fin) return { estado: 'sinDatos' };
  const dias = diasEntre(hoy, fin);
  if (dias < 0) return { estado: 'vencida', fin, dias };
  if (dias <= diasAviso) return { estado: 'proxima', fin, dias };
  return { estado: 'normal', fin, dias };
}
