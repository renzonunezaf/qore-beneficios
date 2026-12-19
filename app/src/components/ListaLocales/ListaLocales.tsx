/**
 * Locales de un restaurante, cada uno con su distrito (y su calle si en el distrito hay más
 * de uno). Al tocar uno se abre en Google Maps; en el celular, el enlace de Maps abre la app
 * de Google Maps si está instalada (lo decide el sistema, no la página).
 */
import { MapPin, Navigation } from 'lucide-react';
import { urlMapsSede } from '@/lib/contactoInvestigado';
import type { LocalUbicado } from '@/lib/ubicacion';
import estilos from './ListaLocales.module.css';

interface Props {
  comercio: string;
  locales: readonly LocalUbicado[];
  /** Texto accesible del enlace ("Abrir en Google Maps"). */
  abrirEnMaps: string;
}

export function ListaLocales({ comercio, locales, abrirEnMaps }: Props) {
  return (
    <ul className={estilos.lista}>
      {locales.map((l) => (
        <li key={`${l.etiqueta}-${l.sede.direccion ?? l.sede.nombre}`}>
          <a href={urlMapsSede(comercio, l.sede)} target="_blank" rel="noreferrer" aria-label={`${l.etiqueta}: ${abrirEnMaps}`}>
            <MapPin size={18} aria-hidden className={estilos.pin} />
            <span className={estilos.texto}>
              <strong>{l.etiqueta}</strong>
              {l.sede.direccion && <span>{l.sede.direccion}</span>}
            </span>
            <Navigation size={16} aria-hidden className={estilos.ir} />
          </a>
        </li>
      ))}
    </ul>
  );
}
