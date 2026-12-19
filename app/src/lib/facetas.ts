/**
 * Contadores para las opciones de filtro ("Lima 169", "Delivery 9"…).
 * Se calculan sobre la base visible (nivel elegido y, si corresponde, solo vigentes)
 * para que los números se parezcan a lo que el usuario verá.
 */
import { SIN_ESTILO } from '@/config/cocinas';
import type { Beneficio, TipoDescuento } from '@/types/beneficio';
import type { ClaveModalidad } from '@/types/filtros';
import { contarPor } from './agrupar';

export interface Facetas {
  ciudades: Array<[string, number]>;
  /** Distritos de Lima con su cantidad de beneficios, de más a menos. */
  distritos: Array<[string, number]>;
  cocinas: Map<string, number>;
  tipos: Map<TipoDescuento, number>;
  modalidades: Record<ClaveModalidad, number>;
}

export function calcularFacetas(
  base: readonly Beneficio[],
  estilosDe: (b: Beneficio) => readonly string[],
  distritosDe: (b: Beneficio) => readonly string[] = () => [],
): Facetas {
  const modalidades: Record<ClaveModalidad, number> = { salon: 0, paraLlevar: 0, delivery: 0 };
  for (const b of base) {
    (Object.keys(modalidades) as ClaveModalidad[]).forEach((k) => {
      if (b.modalidad[k] === true) modalidades[k] += 1;
    });
  }
  return {
    ciudades: contarPor(base, (b) => b.ciudades),
    distritos: contarPor(base, (b) => distritosDe(b)),
    cocinas: new Map(
      contarPor(base, (b) => {
        const e = estilosDe(b);
        return e.length ? e : [SIN_ESTILO.id];
      }),
    ),
    tipos: new Map(contarPor(base, (b) => b.descuento.tipo)),
    modalidades,
  };
}
