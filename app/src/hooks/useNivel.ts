/**
 * Nivel Qore del usuario, guardado en el navegador. `null` = ver todos los niveles.
 */
import { ALMACENAMIENTO, NIVELES_QORE, type NivelQore } from '@/config/app';
import { useLocalStorage } from './useLocalStorage';

const esNivel = (v: unknown): v is NivelQore | null => v === null || NIVELES_QORE.includes(v as NivelQore);

export function useNivel() {
  return useLocalStorage<NivelQore | null>(ALMACENAMIENTO.nivel, null, esNivel);
}
