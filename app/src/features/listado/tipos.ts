/**
 * Datos ya calculados de cada fila del listado (se calculan una vez en la página).
 */
import type { ResultadoAhorro } from '@/lib/ahorro';
import type { EstiloResuelto } from '@/lib/cocina';
import type { EvaluacionDia } from '@/lib/dias';
import type { EstadoVigencia } from '@/lib/fechas';
import type { Beneficio } from '@/types/beneficio';
import type { Cercania } from '@/hooks/useCercania';

export interface ItemListado {
  beneficio: Beneficio;
  estilo: EstiloResuelto;
  /** Evaluación del día elegido (`null` si no hay día elegido). */
  dia: EvaluacionDia | null;
  vigencia: EstadoVigencia;
  diasParaVencer: number | null;
  /** Resultado de la calculadora (`sinMonto` si no hay monto). */
  ahorro: ResultadoAhorro;
  /** Distancia al local más cercano (solo al ordenar por cercanía; `null` si no se sabe). */
  distancia: Cercania | null;
}

export type { AccionComparar } from '@/hooks/useComparar';
