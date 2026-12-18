/**
 * Tema claro / oscuro / según el sistema, guardado en el navegador.
 * Aplica el tema resuelto en `<html data-tema="...">`.
 */
import { useEffect, useSyncExternalStore } from 'react';
import { ALMACENAMIENTO } from '@/config/app';
import { useLocalStorage } from './useLocalStorage';

export const OPCIONES_TEMA = ['claro', 'oscuro', 'sistema'] as const;
export type OpcionTema = (typeof OPCIONES_TEMA)[number];
export type TemaResuelto = Exclude<OpcionTema, 'sistema'>;

const esOpcionTema = (v: unknown): v is OpcionTema => OPCIONES_TEMA.includes(v as OpcionTema);

const CONSULTA_OSCURO = '(prefers-color-scheme: dark)';

/** Suscripción a la preferencia de color del sistema operativo. */
function suscribirSistema(aviso: () => void) {
  const mq = window.matchMedia(CONSULTA_OSCURO);
  mq.addEventListener('change', aviso);
  return () => mq.removeEventListener('change', aviso);
}
const sistemaEsOscuro = () => window.matchMedia(CONSULTA_OSCURO).matches;

export function useTema() {
  // Oscuro por defecto: es la estética de Qore. El usuario puede elegir claro o sistema.
  const [opcion, setOpcion] = useLocalStorage<OpcionTema>(ALMACENAMIENTO.tema, 'oscuro', esOpcionTema);
  const oscuroSistema = useSyncExternalStore(suscribirSistema, sistemaEsOscuro);
  const resuelto: TemaResuelto = opcion === 'sistema' ? (oscuroSistema ? 'oscuro' : 'claro') : opcion;

  useEffect(() => {
    document.documentElement.dataset.tema = resuelto;
  }, [resuelto]);

  return { opcion, resuelto, setOpcion };
}
