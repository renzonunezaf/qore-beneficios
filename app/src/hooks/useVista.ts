/**
 * Vista del listado (tarjetas o tabla), guardada en el navegador.
 */
import { ALMACENAMIENTO } from '@/config/app';
import { useLocalStorage } from './useLocalStorage';

export const VISTAS = ['tarjetas', 'tabla'] as const;
export type Vista = (typeof VISTAS)[number];

const esVista = (v: unknown): v is Vista => VISTAS.includes(v as Vista);

export function useVista() {
  return useLocalStorage<Vista>(ALMACENAMIENTO.vista, 'tarjetas', esVista);
}
