/**
 * Muestra salón / para llevar / delivery respetando los tres estados:
 * - true: permitido (marca normal),
 * - false: excluido (tachado y atenuado),
 * - null: no indica (contorno punteado).
 */
import { Bike, ShoppingBag, UtensilsCrossed, type LucideIcon } from 'lucide-react';
import { MODALIDADES } from '@/config/textos';
import { textoTriEstado } from '@/lib/triEstado';
import type { Modalidad } from '@/types/beneficio';
import type { ClaveModalidad } from '@/types/filtros';
import estilos from './IndicadorModalidad.module.css';

export const ICONOS_MODALIDAD: Record<ClaveModalidad, LucideIcon> = {
  salon: UtensilsCrossed,
  paraLlevar: ShoppingBag,
  delivery: Bike,
};

const CLAVES: readonly ClaveModalidad[] = ['salon', 'paraLlevar', 'delivery'];

interface Props {
  modalidad: Modalidad;
  /** Solo íconos (para la tabla). */
  compacto?: boolean;
}

export function IndicadorModalidad({ modalidad, compacto }: Props) {
  return (
    <ul className={estilos.lista} data-compacto={compacto}>
      {CLAVES.map((clave) => {
        const valor = modalidad[clave];
        const Icono = ICONOS_MODALIDAD[clave];
        const descripcion = `${MODALIDADES[clave]}: ${textoTriEstado(valor)}`;
        return (
          <li
            key={clave}
            className={estilos.item}
            data-estado={valor === null ? 'nulo' : String(valor)}
            title={descripcion}
          >
            <Icono size={13} strokeWidth={2.2} aria-hidden />
            {compacto ? <span className="sr-only">{descripcion}</span> : <span>{MODALIDADES[clave]}</span>}
            {!compacto && valor === null && <span className="sr-only">: {textoTriEstado(null)}</span>}
            {!compacto && valor === false && <span className="sr-only">: {textoTriEstado(false)}</span>}
          </li>
        );
      })}
    </ul>
  );
}
