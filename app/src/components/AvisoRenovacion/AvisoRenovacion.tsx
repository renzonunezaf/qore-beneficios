/**
 * Aviso global de renovación: aparece cuando faltan pocos días para el fin del periodo
 * (calculado desde los datos) o cuando el periodo ya terminó.
 *
 * Se puede cerrar. Se recuerda qué aviso se cerró (estado + fin del periodo), así que
 * vuelve a aparecer si cambia: cuando los beneficios ya vencieron o con un periodo nuevo.
 */
import { useMemo } from 'react';
import { ExternalLink } from 'lucide-react';
import { ALMACENAMIENTO, RENOVACION } from '@/config/app';
import { TEXTOS_RENOVACION as T } from '@/config/textos';
import { Aviso } from '@/components/Aviso/Aviso';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { hoyISO } from '@/lib/fechas';
import { formatearFecha } from '@/lib/formato';
import { estadoRenovacion } from '@/lib/renovacion';
import type { Beneficio } from '@/types/beneficio';
import estilos from './AvisoRenovacion.module.css';

const esTexto = (v: unknown): v is string => typeof v === 'string';

export function AvisoRenovacion({ beneficios }: { beneficios: readonly Beneficio[] }) {
  const estado = useMemo(() => estadoRenovacion(beneficios, hoyISO(), RENOVACION.diasAviso), [beneficios]);
  const [cerrado, setCerrado] = useLocalStorage(ALMACENAMIENTO.avisoRenovacionCerrado, '', esTexto);
  if (estado.estado !== 'proxima' && estado.estado !== 'vencida') return null;

  const id = `${estado.estado}:${estado.fin}`;
  if (cerrado === id) return null;
  const cerrar = { alCerrar: () => setCerrado(id), etiqueta: T.cerrar };

  const enlace = (
    <a href={RENOVACION.urlFuente} target="_blank" rel="noreferrer" className={estilos.enlace}>
      {T.enlace}
      <ExternalLink size={12} aria-hidden />
    </a>
  );

  return (
    <div className={estilos.contenedor}>
      {estado.estado === 'proxima' ? (
        <Aviso tono="alerta" titulo={T.proxima.titulo(estado.dias, formatearFecha(estado.fin))} accion={enlace} cerrar={cerrar}>
          {T.proxima.texto(formatearFecha(RENOVACION.inicioSiguienteEstimado))}
        </Aviso>
      ) : (
        <Aviso tono="alerta" titulo={T.vencida.titulo(formatearFecha(estado.fin))} accion={enlace} cerrar={cerrar}>
          {T.vencida.texto}
        </Aviso>
      )}
    </div>
  );
}
