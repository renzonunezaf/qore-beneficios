/**
 * Locales de un restaurante, cada uno con su distrito (y su calle si en el distrito hay más
 * de uno). Al tocar uno se abre en Google Maps; en el celular, el enlace de Maps abre la app
 * de Google Maps si está instalada (lo decide el sistema, no la página).
 */
import { MapPin, Navigation } from 'lucide-react';
import { TEXTOS_FILTROS } from '@/config/filtros';
import { useTiemposLocales } from '@/hooks/useTiemposLocales';
import { urlMapsSede } from '@/lib/contactoInvestigado';
import { formatearDistancia } from '@/lib/distancia';
import type { LocalUbicado } from '@/lib/ubicacion';
import estilos from './ListaLocales.module.css';

interface Props {
  comercio: string;
  locales: readonly LocalUbicado[];
  /** Texto accesible del enlace ("Abrir en Google Maps"). */
  abrirEnMaps: string;
  /** Mostrar distancia y tiempo desde el punto de partida (si se conoce). */
  conTiempos?: boolean;
}

const C = TEXTOS_FILTROS.cercania;

export function ListaLocales({ comercio, locales, abrirEnMaps, conTiempos = false }: Props) {
  const tiempos = useTiemposLocales(
    locales.map((l) => l.sede.direccion ?? null),
    conTiempos,
  );
  return (
    <ul className={estilos.lista}>
      {locales.map((l) => (
        <li key={`${l.etiqueta}-${l.sede.direccion ?? l.sede.nombre}`}>
          <a href={urlMapsSede(comercio, l.sede)} target="_blank" rel="noreferrer" aria-label={`${l.etiqueta}: ${abrirEnMaps}`}>
            <MapPin size={18} aria-hidden className={estilos.pin} />
            <span className={estilos.texto}>
              <strong>{l.etiqueta}</strong>
              {l.sede.direccion && <span>{l.sede.direccion}</span>}
              {conTiempos && l.sede.direccion && (() => {
                const t = tiempos[l.sede.direccion];
                if (t === undefined) return null;
                if (!t) return null;
                const minutos = Math.max(1, Math.round(t.segundos / 60));
                const distancia = formatearDistancia(t.metros);
                return (
                  <span className={estilos.tiempo}>{t.modo === 'WALK' ? C.aPie(minutos, distancia) : C.enAuto(minutos, distancia)}</span>
                );
              })()}
            </span>
            <Navigation size={16} aria-hidden className={estilos.ir} />
          </a>
        </li>
      ))}
    </ul>
  );
}
