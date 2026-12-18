/**
 * "Dónde y cuándo": locales en Google Maps (dirección, horario, calificación, si está
 * abierto y distancia), más enlaces a Maps y a la carta. Si el Worker no tiene clave
 * de Google o falla, quedan los enlaces.
 */
import { useMemo, useState } from 'react';
import { BookOpen, Globe, LocateFixed, MapPinned, Navigation, Phone, Star } from 'lucide-react';
import { REGION } from '@/config/app';
import { TEXTOS_DETALLE as T } from '@/config/detalle';
import { ENLACES } from '@/config/enlaces';
import { Chip } from '@/components/Chip/Chip';
import { Insignia } from '@/components/Insignia/Insignia';
import { NoIndica } from '@/components/NoIndica/NoIndica';
import { useLugares } from '@/hooks/useLugares';
import { useUbicacion } from '@/hooks/useUbicacion';
import { distanciaMetros, formatearDistancia } from '@/lib/distancia';
import { urlCarta, urlMaps, urlMapsCercaDeMi } from '@/lib/enlaces';
import { formatearNumero } from '@/lib/formato';
import type { Beneficio } from '@/types/beneficio';
import type { Lugar } from '@/types/lugares';
import { Seccion } from './Seccion';
import estilos from './SeccionDonde.module.css';

interface Props {
  beneficio: Beneficio;
  orden: number;
  /** Ciudad elegida en el listado (si aplica a este beneficio). */
  ciudadInicial: string | null;
}

function EstadoNegocio({ lugar }: { lugar: Lugar }) {
  if (lugar.estadoNegocio === 'CLOSED_PERMANENTLY') return <Insignia tono="peligro">{T.donde.cerradoDefinitivo}</Insignia>;
  if (lugar.estadoNegocio === 'CLOSED_TEMPORARILY') return <Insignia tono="alerta">{T.donde.cerradoTemporal}</Insignia>;
  if (lugar.abiertoAhora === true) return <Insignia tono="ahorro">{T.donde.abierto}</Insignia>;
  if (lugar.abiertoAhora === false) return <Insignia tono="neutro">{T.donde.cerrado}</Insignia>;
  return null;
}

export function SeccionDonde({ beneficio: b, orden, ciudadInicial }: Props) {
  // Prioridad: ciudad filtrada en el listado → ciudad preferida → primera del beneficio.
  const [ciudad, setCiudad] = useState<string | null>(
    () =>
      [ciudadInicial, REGION.ciudadPreferida].find((c) => c && b.ciudades.includes(c)) ?? b.ciudades[0] ?? null,
  );
  const { ubicacion, pedir } = useUbicacion();
  const cerca = ubicacion.estado === 'ok' ? ubicacion.coordenadas : null;
  const consulta = [b.comercio, ciudad, ENLACES.pais].filter(Boolean).join(' ');
  const resultado = useLugares(consulta, cerca);

  // Con ubicación: se agrega la distancia y se ordena del más cercano al más lejano.
  const lugares = useMemo(() => {
    if (resultado.estado !== 'ok') return [];
    const conDistancia = resultado.lugares.map((l) => ({
      lugar: l,
      distancia: cerca && l.ubicacion ? distanciaMetros(cerca, l.ubicacion) : null,
    }));
    return cerca ? conDistancia.sort((a, z) => (a.distancia ?? Infinity) - (z.distancia ?? Infinity)) : conDistancia;
  }, [resultado, cerca]);

  return (
    <Seccion
      titulo={T.donde.titulo}
      Icono={MapPinned}
      orden={orden}
      accion={
        resultado.estado === 'ok' &&
        resultado.lugares.length > 1 && (
          <button type="button" className={estilos.ubicacion} onClick={pedir} disabled={ubicacion.estado === 'buscando'}>
            <LocateFixed size={14} aria-hidden />
            {ubicacion.estado === 'buscando' ? T.donde.buscandoUbicacion : T.donde.usarUbicacion}
          </button>
        )
      }
    >
      {b.ciudades.length > 1 && (
        <div className={estilos.ciudades} role="group" aria-label={T.donde.ciudad}>
          {b.ciudades.map((c) => (
            <Chip key={c} activo={c === ciudad} alCambiar={() => setCiudad(c)}>
              {c}
            </Chip>
          ))}
        </div>
      )}

      {ubicacion.estado === 'error' && <p className={estilos.mensaje}>{ubicacion.mensaje}</p>}

      {resultado.estado === 'cargando' && (
        <div className={estilos.cargando} aria-live="polite">
          <span className="sr-only">{T.donde.cargando}</span>
          <span />
          <span />
          <span />
        </div>
      )}
      {resultado.estado === 'sin-clave' && <p className={estilos.mensaje}>{T.donde.sinClave}</p>}
      {resultado.estado === 'error' && <p className={estilos.mensaje}>{resultado.mensaje}</p>}
      {resultado.estado === 'ok' && resultado.lugares.length === 0 && (
        <p className={estilos.mensaje}>{T.donde.sinResultados}</p>
      )}

      {lugares.length > 0 && (
        <>
          <ul className={estilos.lugares}>
            {lugares.map(({ lugar: l, distancia }) => (
              <li key={l.id} className={estilos.lugar}>
                <div className={estilos.lugarCabecera}>
                  <h3>{l.nombre}</h3>
                  {distancia !== null && <span className={`${estilos.distancia} num`}>{formatearDistancia(distancia)}</span>}
                </div>
                <p className={estilos.direccion}>{l.direccion ?? <NoIndica />}</p>
                <div className={estilos.datos}>
                  {l.calificacion !== null && (
                    <span className={estilos.calificacion}>
                      <Star size={13} aria-hidden />
                      <strong className="num">{formatearNumero(l.calificacion)}</strong>
                      {l.totalCalificaciones !== null && (
                        <span className="num">({formatearNumero(l.totalCalificaciones)})</span>
                      )}
                    </span>
                  )}
                  <EstadoNegocio lugar={l} />
                </div>
                {l.horarios.length > 0 && (
                  <details className={estilos.horarios}>
                    <summary>{T.donde.horarios}</summary>
                    <ul>
                      {l.horarios.map((h) => (
                        <li key={h}>{h}</li>
                      ))}
                    </ul>
                  </details>
                )}
                <div className={estilos.acciones}>
                  {l.urlMaps && (
                    <a href={l.urlMaps} target="_blank" rel="noreferrer">
                      <Navigation size={14} aria-hidden />
                      {T.donde.comoLlegar}
                    </a>
                  )}
                  {l.telefono && (
                    <a href={`tel:${l.telefono.replace(/\s/g, '')}`}>
                      <Phone size={14} aria-hidden />
                      {T.donde.llamar}
                    </a>
                  )}
                  {l.sitioWeb && (
                    <a href={l.sitioWeb} target="_blank" rel="noreferrer">
                      <Globe size={14} aria-hidden />
                      {T.donde.sitioWeb}
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <p className={estilos.atribucion}>
            {T.donde.atribucion} {T.donde.aviso}
          </p>
        </>
      )}

      <div className={estilos.enlaces}>
        <a href={urlMaps(b.comercio, ciudad)} target="_blank" rel="noreferrer">
          <MapPinned size={15} aria-hidden />
          {T.donde.buscarMaps}
        </a>
        <a href={urlMapsCercaDeMi(b.comercio)} target="_blank" rel="noreferrer">
          <LocateFixed size={15} aria-hidden />
          {T.donde.cercaDeMi}
        </a>
        <a href={urlCarta(b.comercio, ciudad)} target="_blank" rel="noreferrer">
          <BookOpen size={15} aria-hidden />
          {T.donde.carta}
        </a>
      </div>
    </Seccion>
  );
}
