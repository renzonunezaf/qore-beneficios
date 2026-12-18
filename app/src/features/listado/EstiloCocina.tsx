/**
 * Etiquetas de estilo de cocina; si son sugeridas, se indica con discreción.
 */
import { Sparkles } from 'lucide-react';
import { ESTILOS_COCINA, TEXTOS_COCINA } from '@/config/cocinas';
import type { EstiloResuelto } from '@/lib/cocina';
import estilos from './EstiloCocina.module.css';

const ETIQUETAS = new Map(ESTILOS_COCINA.map((e) => [e.id, e.etiqueta]));

export function EstiloCocina({ estilo }: { estilo: EstiloResuelto }) {
  if (!estilo.ids.length) return null;
  return (
    <p className={estilos.estilo} title={estilo.sugerido ? TEXTOS_COCINA.ayuda : undefined}>
      {estilo.sugerido && <Sparkles size={12} aria-label={TEXTOS_COCINA.sugerido} />}
      {estilo.ids.map((id) => ETIQUETAS.get(id) ?? id).join(' · ')}
    </p>
  );
}
