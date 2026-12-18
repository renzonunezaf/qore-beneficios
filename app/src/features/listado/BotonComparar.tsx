/**
 * Botón para agregar o quitar un beneficio de la comparación.
 */
import { Check, Plus } from 'lucide-react';
import { UMBRALES } from '@/config/app';
import { TEXTOS_COMPARAR as T } from '@/config/calculadora';
import type { AccionComparar } from './tipos';
import estilos from './BotonComparar.module.css';

interface Props {
  id: string;
  comparar: AccionComparar;
  /** Solo ícono (tabla). */
  compacto?: boolean;
}

export function BotonComparar({ id, comparar, compacto }: Props) {
  const activo = comparar.seleccionado(id);
  const bloqueado = !activo && comparar.lleno;
  return (
    <button
      type="button"
      className={estilos.boton}
      data-compacto={compacto}
      aria-pressed={activo}
      disabled={bloqueado}
      title={bloqueado ? T.maximo(UMBRALES.maxComparar) : activo ? T.quitar : T.agregar}
      onClick={(e) => {
        e.stopPropagation();
        comparar.alternar(id);
      }}
    >
      {activo ? <Check size={14} aria-hidden /> : <Plus size={14} aria-hidden />}
      <span className={compacto ? 'sr-only' : undefined}>{T.agregar}</span>
    </button>
  );
}
