/**
 * Aviso global de renovación: aparece cuando faltan pocos días para el fin del periodo
 * (calculado desde los datos) o cuando el periodo ya terminó.
 */
import { useMemo } from 'react';
import { ExternalLink } from 'lucide-react';
import { RENOVACION } from '@/config/app';
import { TEXTOS_RENOVACION as T } from '@/config/textos';
import { Aviso } from '@/components/Aviso/Aviso';
import { hoyISO } from '@/lib/fechas';
import { formatearFecha } from '@/lib/formato';
import { estadoRenovacion } from '@/lib/renovacion';
import type { Beneficio } from '@/types/beneficio';
import estilos from './AvisoRenovacion.module.css';

export function AvisoRenovacion({ beneficios }: { beneficios: readonly Beneficio[] }) {
  const estado = useMemo(() => estadoRenovacion(beneficios, hoyISO(), RENOVACION.diasAviso), [beneficios]);
  if (estado.estado !== 'proxima' && estado.estado !== 'vencida') return null;

  const enlace = (
    <a href={RENOVACION.urlFuente} target="_blank" rel="noreferrer" className={estilos.enlace}>
      {T.enlace}
      <ExternalLink size={12} aria-hidden />
    </a>
  );

  return (
    <div className={estilos.contenedor}>
      {estado.estado === 'proxima' ? (
        <Aviso tono="alerta" titulo={T.proxima.titulo(estado.dias, formatearFecha(estado.fin))} accion={enlace}>
          {T.proxima.texto(formatearFecha(RENOVACION.inicioSiguienteEstimado))}
        </Aviso>
      ) : (
        <Aviso tono="alerta" titulo={T.vencida.titulo(formatearFecha(estado.fin))} accion={enlace}>
          {T.vencida.texto}
        </Aviso>
      )}
    </div>
  );
}
