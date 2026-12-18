/**
 * Etiquetas de estilo de cocina. Según el origen:
 * - investigado: sin marca (la descripción investigada aparece al pasar el puntero),
 * - sugerido por palabras clave: ✨ discreto,
 * - corregido por el usuario: ✎ discreto.
 */
import { PenLine, Sparkles } from 'lucide-react';
import { ESTILOS_COCINA, TEXTOS_COCINA } from '@/config/cocinas';
import { TEXTOS_DETALLE } from '@/config/detalle';
import type { EstiloResuelto } from '@/lib/cocina';
import estilos from './EstiloCocina.module.css';

const ETIQUETAS = new Map(ESTILOS_COCINA.map((e) => [e.id, e.etiqueta]));

export function EstiloCocina({ estilo }: { estilo: EstiloResuelto }) {
  if (!estilo.ids.length) return null;
  const titulo =
    estilo.origen === 'sugerido'
      ? TEXTOS_COCINA.sugerido
      : estilo.origen === 'usuario'
        ? TEXTOS_DETALLE.cocina.asignado
        : (estilo.investigacion?.descripcionBreve ?? TEXTOS_COCINA.investigado);
  return (
    <p className={estilos.estilo} title={titulo}>
      {estilo.origen === 'sugerido' && <Sparkles size={12} aria-label={TEXTOS_COCINA.sugerido} />}
      {estilo.origen === 'usuario' && <PenLine size={12} aria-label={TEXTOS_DETALLE.cocina.asignado} />}
      {estilo.ids.map((id) => ETIQUETAS.get(id) ?? id).join(' · ')}
    </p>
  );
}
