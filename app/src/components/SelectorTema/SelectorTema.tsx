/**
 * Control segmentado para elegir tema claro, oscuro o el del sistema.
 */
import { Monitor, Moon, Sun, type LucideIcon } from 'lucide-react';
import { TEMA } from '@/config/textos';
import { OPCIONES_TEMA, type OpcionTema } from '@/hooks/useTema';
import estilos from './SelectorTema.module.css';

const ICONOS: Record<OpcionTema, LucideIcon> = { claro: Sun, oscuro: Moon, sistema: Monitor };

interface Props {
  valor: OpcionTema;
  alCambiar: (opcion: OpcionTema) => void;
}

export function SelectorTema({ valor, alCambiar }: Props) {
  return (
    <div className={estilos.grupo} role="radiogroup" aria-label={TEMA.cambiar}>
      {OPCIONES_TEMA.map((opcion) => {
        const Icono = ICONOS[opcion];
        const activo = opcion === valor;
        return (
          <button
            key={opcion}
            type="button"
            role="radio"
            aria-checked={activo}
            title={TEMA[opcion]}
            className={estilos.opcion}
            data-activo={activo}
            onClick={() => alCambiar(opcion)}
          >
            <Icono size={16} strokeWidth={2} aria-hidden />
            <span className="sr-only">{TEMA[opcion]}</span>
          </button>
        );
      })}
    </div>
  );
}
