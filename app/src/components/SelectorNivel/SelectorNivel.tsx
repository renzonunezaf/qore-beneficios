/**
 * Selector del nivel Qore del usuario (se guarda en el navegador).
 */
import { ChevronDown } from 'lucide-react';
import { NIVELES_QORE, type NivelQore } from '@/config/app';
import estilos from './SelectorNivel.module.css';

export const TEXTOS_NIVEL = {
  etiqueta: 'Mi nivel Qore',
  todos: 'Todos',
  corto: (n: NivelQore) => `Nivel ${n}`,
} as const;

/** Valor del <select> para "todos los niveles". */
const TODOS = 'todos';

interface Props {
  valor: NivelQore | null;
  alCambiar: (nivel: NivelQore | null) => void;
}

export function SelectorNivel({ valor, alCambiar }: Props) {
  return (
    <label className={estilos.selector}>
      <span className={estilos.etiqueta}>{TEXTOS_NIVEL.etiqueta}</span>
      <select
        className={estilos.select}
        value={valor ?? TODOS}
        onChange={(e) => alCambiar(e.target.value === TODOS ? null : (Number(e.target.value) as NivelQore))}
      >
        <option value={TODOS}>{TEXTOS_NIVEL.todos}</option>
        {NIVELES_QORE.map((n) => (
          <option key={n} value={n}>
            {TEXTOS_NIVEL.corto(n)}
          </option>
        ))}
      </select>
      <ChevronDown size={14} className={estilos.flecha} aria-hidden />
    </label>
  );
}
