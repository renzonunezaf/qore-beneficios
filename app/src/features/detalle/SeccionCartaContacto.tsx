/**
 * "Carta y contacto": todo lo necesario para coordinar la salida.
 *
 *  1. Carta: enlace a la carta del restaurante (oficial o, si no hay, de delivery, marcada
 *     como no oficial), su copia local con fecha y aviso si cambió, y en desarrollo un botón
 *     para volver a revisarla.
 *  2. Acciones rápidas: WhatsApp, llamar, reservar en línea, sitio web, redes y correo.
 *  3. Teléfonos (con uso y sede) y locales de Lima con su dirección y enlace a Maps.
 *  4. El contacto que publica la ficha del BCP, tal cual.
 *
 * Cada dato investigado enlaza su fuente. Si no hay nada investigado, se muestra lo del BCP
 * y la búsqueda de la carta en Google.
 */
import { useState } from 'react';
import {
  AtSign,
  BookOpen,
  CalendarCheck,
  FileText,
  Globe,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Search,
} from 'lucide-react';
import { TEXTOS_DETALLE } from '@/config/detalle';
import { IconoWhatsapp } from '@/components/IconoWhatsapp/IconoWhatsapp';
import { Insignia } from '@/components/Insignia/Insignia';
import { NoIndica } from '@/components/NoIndica/NoIndica';
import {
  dominio,
  enlaceLlamada,
  enlaceWhatsapp,
  esCopiable,
  formatearBytes,
  formatearTelefono,
  investigadoDe,
  tieneDatos,
  ultimaCopia,
  urlCopia,
  urlMapsSede,
  whatsappPrincipal,
} from '@/lib/contactoInvestigado';
import { segmentarContacto } from '@/lib/contacto';
import { urlCarta } from '@/lib/enlaces';
import { formatearFecha } from '@/lib/formato';
import type { Beneficio } from '@/types/beneficio';
import type { ContactoInvestigado, CopiaCarta } from '@/types/contactos';
import { Seccion } from './Seccion';
import detalle from './Detalle.module.css';
import estilos from './SeccionCartaContacto.module.css';

const T = TEXTOS_DETALLE.contacto;
const fechaDe = (iso: string) => formatearFecha(iso.slice(0, 10));

/** Texto libre (notas) con sus URLs, teléfonos y correos convertidos en enlaces. */
function TextoConEnlaces({ texto }: { texto: string }) {
  return (
    <>
      {segmentarContacto(texto).map((s, i) => {
        if (s.tipo === 'texto') return <span key={i}>{s.texto}</span>;
        const href = s.tipo === 'telefono' ? s.tel : s.href;
        // Enlaces largos: solo el dominio (la URL completa queda en el título).
        const conRuta = s.tipo === 'enlace' && s.href.replace(/^https?:\/\/[^/]+\/?/, '') !== '';
        const corto = s.tipo === 'enlace' ? dominio(s.href) + (conRuta ? '/…' : '') : s.texto;
        return (
          <a key={i} href={href} target={s.tipo === 'enlace' ? '_blank' : undefined} rel="noreferrer" title={s.texto}>
            {corto}
          </a>
        );
      })}
    </>
  );
}

/** Lista que muestra los primeros elementos y un botón para ver el resto. */
function ListaPlegable({ total, className, children }: { total: number; className?: string; children: React.ReactNode[] }) {
  const [abierta, setAbierta] = useState(false);
  const visibles = abierta ? children : children.slice(0, T.visiblesPorLista);
  return (
    <>
      <ul className={className}>{visibles}</ul>
      {total > T.visiblesPorLista && (
        <button type="button" className={estilos.verTodos} onClick={() => setAbierta(!abierta)} aria-expanded={abierta}>
          {abierta ? T.verMenos : T.verTodos(total)}
        </button>
      )}
    </>
  );
}

/** Enlace pequeño a la fuente de un dato. */
function Fuente({ url }: { url: string }) {
  return (
    <a className={estilos.fuente} href={url} target="_blank" rel="noreferrer" title={`${T.fuentesTitulo}: ${dominio(url)}`}>
      {T.fuente}
    </a>
  );
}

/**
 * Traduce el resumen de scripts/cartas-descargar.mjs ("Nuevas: 0 · cambiadas: 1 · …")
 * a un mensaje claro. Si hubo error, muestra la línea del error ("✗ Comercio: motivo").
 */
function textoRevision(ok: boolean, datos: { resumen?: string; detalle?: string[]; error?: string }): string {
  const R = T.resultadoRevision;
  const n = (etiqueta: string) => Number(datos.resumen?.match(new RegExp(`${etiqueta}: (\\d+)`, 'i'))?.[1] ?? 0);
  if (ok && n('errores') === 0) {
    if (n('cambiadas')) return R.cambiada;
    if (n('nuevas')) return R.nueva;
    if (n('solo enlace')) return R.soloEnlace;
    return R.igual;
  }
  const error = datos.detalle?.find((l) => l.startsWith('✗'))?.replace(/^✗\s*[^:]+:\s*/, '') ?? datos.error;
  return error ? `${R.error} ${error}` : R.error;
}

/** Botón para volver a revisar la copia de la carta (solo en desarrollo: lo atiende Vite). */
function ActualizarCopia({ clave }: { clave: string }) {
  const [estado, setEstado] = useState<{ tipo: 'listo' | 'revisando' | 'ok' | 'error'; texto?: string }>({ tipo: 'listo' });
  const actualizar = async () => {
    setEstado({ tipo: 'revisando' });
    try {
      const r = await fetch(`${import.meta.env.BASE_URL}copias-cartas/actualizar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clave }),
      });
      const datos = (await r.json()) as { ok?: boolean; resumen?: string; detalle?: string[]; error?: string };
      setEstado({ tipo: r.ok ? 'ok' : 'error', texto: textoRevision(r.ok, datos) });
    } catch (e) {
      setEstado({ tipo: 'error', texto: (e as Error).message });
    }
  };
  return (
    <div className={estilos.actualizar}>
      <button type="button" onClick={actualizar} disabled={estado.tipo === 'revisando'} data-girando={estado.tipo === 'revisando'}>
        <RefreshCw size={13} aria-hidden />
        {estado.tipo === 'revisando' ? T.actualizando : T.actualizar}
      </button>
      {estado.texto && (
        <span className={estilos.resultado} data-tipo={estado.tipo} role="status">
          {estado.texto}
        </span>
      )}
    </div>
  );
}

function BloqueCarta({ b, contacto, copia, clave }: { b: Beneficio; contacto: ContactoInvestigado | null; copia: CopiaCarta | null; clave: string }) {
  const carta = contacto?.carta ?? null;
  const ultima = ultimaCopia(copia);
  const anterior = copia && copia.versiones.length > 1 ? copia.versiones.at(-2) : null;

  if (!carta) {
    return (
      <div className={estilos.carta}>
        {contacto && <NoIndica texto={T.sinCarta} />}
        <a className={estilos.botonSecundario} href={urlCarta(b.comercio, null)} target="_blank" rel="noreferrer">
          <Search size={15} aria-hidden />
          {T.buscarCarta}
        </a>
      </div>
    );
  }

  return (
    <div className={estilos.carta}>
      <div className={estilos.botonesCarta}>
        <a className={estilos.botonCarta} href={carta.url} target="_blank" rel="noreferrer">
          <BookOpen size={16} aria-hidden />
          {T.verCarta[carta.tipo]}
        </a>
        {ultima && (
          <a className={estilos.botonSecundario} href={urlCopia(ultima)} target="_blank" rel="noreferrer">
            <FileText size={15} aria-hidden />
            {T.copia}
          </a>
        )}
      </div>

      <div className={estilos.cartaDatos}>
        {!carta.oficial && <Insignia tono="alerta">{T.noOficial(dominio(carta.url))}</Insignia>}
        {copia?.cambioDetectadoEn && <Insignia tono="info">{T.copiaCambio(fechaDe(copia.cambioDetectadoEn))}</Insignia>}
        <p>
          {ultima && <span>{T.copiaDetalle(fechaDe(ultima.descargadaEn), formatearBytes(ultima.bytes))}</span>}
          {ultima && copia?.verificadaEn && copia.verificadaEn.slice(0, 10) !== ultima.descargadaEn.slice(0, 10) && (
            <span> · {T.copiaVerificada(fechaDe(copia.verificadaEn))}</span>
          )}
          {anterior && (
            <>
              {' · '}
              <a href={urlCopia(anterior)} target="_blank" rel="noreferrer">
                {T.copiaAnterior}
              </a>
            </>
          )}
          {ultima && ' · '}
          <Fuente url={carta.fuente} />
        </p>
        {copia?.estado === 'error' && copia.error && <p className={estilos.error}>{T.copiaError(copia.error)}</p>}
        {copia?.estado === 'no-descargable' && <p>{T.copiaNoDescargable}</p>}
        {carta.notas && (
          <p>
            <TextoConEnlaces texto={carta.notas} />
          </p>
        )}
      </div>
      {import.meta.env.DEV && esCopiable(carta.tipo) && <ActualizarCopia clave={clave} />}
    </div>
  );
}

function AccionesRapidas({ c }: { c: ContactoInvestigado }) {
  const wsp = whatsappPrincipal(c.telefonos);
  const llamar = c.telefonos.find((t) => t.uso === 'reservas') ?? c.telefonos[0] ?? null;
  const redes = (Object.keys(T.redes) as Array<keyof typeof T.redes>).filter((r) => c.redes[r]);
  return (
    <div className={estilos.acciones}>
      {wsp && (
        <a className={estilos.accionWhatsapp} href={enlaceWhatsapp(wsp.numero)} target="_blank" rel="noreferrer">
          <IconoWhatsapp size={16} />
          {T.whatsappReservas}
        </a>
      )}
      {llamar && (
        <a href={enlaceLlamada(llamar.numero)}>
          <Phone size={15} aria-hidden />
          {T.llamar}
        </a>
      )}
      {c.reservas && (
        <a href={c.reservas.url} target="_blank" rel="noreferrer">
          <CalendarCheck size={15} aria-hidden />
          {T.reservar}
        </a>
      )}
      {c.sitioWeb && (
        <a href={c.sitioWeb.url} target="_blank" rel="noreferrer">
          <Globe size={15} aria-hidden />
          {T.sitioWeb}
        </a>
      )}
      {redes.map((r) => (
        <a key={r} href={c.redes[r]} target="_blank" rel="noreferrer">
          <AtSign size={15} aria-hidden />
          {T.redes[r]}
        </a>
      ))}
      {c.correo && (
        <a href={`mailto:${c.correo.valor}`}>
          <Mail size={15} aria-hidden />
          {T.correo}
        </a>
      )}
    </div>
  );
}

function ContactoBcp({ b }: { b: Beneficio }) {
  if (b.contacto.length === 0) return <NoIndica texto={b.fichaPublicada ? T.vacio : TEXTOS_DETALLE.fichaNoPublicada} />;
  return (
    <ul className={detalle.oraciones}>
      {b.contacto.map((oracion, i) => (
        <li key={i}>
          {segmentarContacto(oracion).map((s, j) => {
            if (s.tipo === 'texto') return <span key={j}>{s.texto}</span>;
            if (s.tipo === 'telefono')
              return (
                <span key={j} className={detalle.telefono}>
                  <a href={s.tel}>{s.texto}</a>
                  {s.whatsapp && (
                    <a href={s.whatsapp} target="_blank" rel="noreferrer" className={detalle.whatsapp} title={T.whatsapp}>
                      <IconoWhatsapp size={13} />
                      <span className="sr-only">{T.whatsapp}</span>
                    </a>
                  )}
                </span>
              );
            return (
              <a key={j} href={s.href} target={s.tipo === 'enlace' ? '_blank' : undefined} rel="noreferrer">
                {s.texto}
              </a>
            );
          })}
        </li>
      ))}
    </ul>
  );
}

export function SeccionCartaContacto({ beneficio: b, orden }: { beneficio: Beneficio; orden: number }) {
  const { clave, contacto, copia } = investigadoDe(b);
  const c = tieneDatos(contacto) ? contacto : null;

  return (
    <Seccion titulo={T.titulo} Icono={BookOpen} orden={orden}>
      <BloqueCarta b={b} contacto={c} copia={copia} clave={clave} />

      {c && (
        <>
          <AccionesRapidas c={c} />

          {c.telefonos.length > 0 && (
            <div className={estilos.bloque}>
              <h3>{T.telefonos}</h3>
              <ListaPlegable total={c.telefonos.length} className={estilos.telefonos}>
                {c.telefonos.map((t) => (
                  <li key={t.numero}>
                    <span className={estilos.lineaNumero}>
                      <a className={`${estilos.numero} num`} href={enlaceLlamada(t.numero)}>
                        {formatearTelefono(t.numero)}
                      </a>
                      {t.whatsapp && (
                        <a href={enlaceWhatsapp(t.numero)} target="_blank" rel="noreferrer" className={detalle.whatsapp} title={T.whatsapp}>
                          <IconoWhatsapp size={13} />
                          <span className="sr-only">{T.whatsapp}</span>
                        </a>
                      )}
                    </span>
                    <Fuente url={t.fuente} />
                    <span className={estilos.etiquetas}>{[T.usos[t.uso], t.sede].filter(Boolean).join(' · ')}</span>
                  </li>
                ))}
              </ListaPlegable>
            </div>
          )}

          {c.sedesLima.length > 0 && (
            <div className={estilos.bloque}>
              <h3>{T.sedes}</h3>
              <ListaPlegable total={c.sedesLima.length} className={estilos.sedes}>
                {c.sedesLima.map((s) => (
                  <li key={`${s.nombre}-${s.direccion}`}>
                    <MapPin size={14} aria-hidden />
                    <div>
                      {s.nombre && <strong>{s.nombre}</strong>}
                      {s.direccion && <span>{s.direccion}</span>}
                    </div>
                    <a href={urlMapsSede(b.comercio, s)} target="_blank" rel="noreferrer">
                      {T.verEnMaps}
                    </a>
                  </li>
                ))}
              </ListaPlegable>
            </div>
          )}

          {c.notas && (
            <details className={estilos.notas}>
              <summary>{T.notas}</summary>
              <p>
                <TextoConEnlaces texto={c.notas} />
              </p>
            </details>
          )}
          <p className={estilos.origen}>{T.investigado}</p>
        </>
      )}

      <div className={estilos.bloque}>
        <h3>{T.segunBcp}</h3>
        <ContactoBcp b={b} />
      </div>
    </Seccion>
  );
}
