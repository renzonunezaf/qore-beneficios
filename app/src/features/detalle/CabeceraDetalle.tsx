/**
 * Cabecera de la ficha: volver, imagen, nombre, ciudades, estilo de cocina (editable)
 * y enlace a la ficha original del BCP.
 */
import { useState } from 'react';
import { ArrowLeft, BadgeCheck, ExternalLink, MapPin, Pencil, Sparkles } from 'lucide-react';
import { Link } from 'react-router';
import { ESTILOS_COCINA, TEXTOS_COCINA } from '@/config/cocinas';
import { TEXTOS_DETALLE as T } from '@/config/detalle';
import { RUTAS } from '@/config/rutas';
import { Chip } from '@/components/Chip/Chip';
import { ImagenComercio } from '@/components/ImagenComercio/ImagenComercio';
import { Insignia } from '@/components/Insignia/Insignia';
import { useComparar } from '@/hooks/useComparar';
import { busquedaRecordada } from '@/hooks/useFiltros';
import { BotonComparar } from '@/features/listado/BotonComparar';
import { BotonesMarca } from '@/features/marcas/BotonesMarca';
import { InsigniaUso } from '@/features/marcas/InsigniaUso';
import { useMarcas } from '@/hooks/useMarcas';
import { TEXTOS_MARCAS } from '@/config/marcas';
import { hoyISO } from '@/lib/fechas';
import type { EstiloResuelto } from '@/lib/cocina';
import type { Beneficio } from '@/types/beneficio';
import estilos from './CabeceraDetalle.module.css';

interface Props {
  beneficio: Beneficio;
  estilo: EstiloResuelto;
  corregirEstilo: (ids: string[] | null) => void;
}

const ETIQUETAS = new Map(ESTILOS_COCINA.map((e) => [e.id, e.etiqueta]));

export function CabeceraDetalle({ beneficio: b, estilo, corregirEstilo }: Props) {
  const [editando, setEditando] = useState(false);
  const { accion: comparar } = useComparar();
  const { accion: marcas } = useMarcas();
  const inv = estilo.investigacion;
  const fechaUso = marcas.fechaUso(b.id);

  const alternar = (id: string) =>
    corregirEstilo(estilo.ids.includes(id) ? estilo.ids.filter((x) => x !== id) : [...estilo.ids, id]);

  return (
    <header className={estilos.cabecera}>
      <nav className={estilos.barra}>
        <Link to={{ pathname: RUTAS.beneficios, search: busquedaRecordada() }} className={estilos.volver} viewTransition>
          <ArrowLeft size={16} aria-hidden />
          {T.volver}
        </Link>
        <div className={estilos.accionesBarra}>
          <BotonComparar id={b.id} comparar={comparar} />
          <a href={b.urlFicha} target="_blank" rel="noreferrer" className={estilos.bcp} aria-label={T.verEnBcp}>
            <span className={estilos.largo}>{T.verEnBcp}</span>
            <span className={estilos.corto} aria-hidden>
              {T.verEnBcpCorto}
            </span>
            <ExternalLink size={14} aria-hidden />
          </a>
        </div>
      </nav>

      <div className={estilos.portada}>
        {/* Nombre compartido con la foto de la tarjeta: la imagen "vuela" al abrir la ficha. */}
        <ImagenComercio url={b.urlImagen} nombre={b.comercio} variante="portada" nombreTransicion="portada" />
      </div>

      <div className={estilos.identidad}>
        <h1 className={estilos.nombre}>{b.comercio}</h1>
        <p className={estilos.meta}>
          <span className={estilos.ciudades}>
            <MapPin size={14} aria-hidden />
            {b.ciudades.join(' · ')}
          </span>
          {b.exclusividad.cuentaSueldo && (
            <Insignia tono="info" icono={<BadgeCheck size={12} aria-hidden />}>
              Exclusivo Cuenta Sueldo
            </Insignia>
          )}
        </p>

        <div className={estilos.cocina}>
          {estilo.origen === 'sugerido' && (
            <Sparkles size={14} aria-label={TEXTOS_COCINA.sugerido} className={estilos.iconoCocina} />
          )}
          {estilo.origen === 'usuario' && <span className={estilos.asignado}>{T.cocina.asignado}:</span>}
          {inv?.esRestaurante === false && estilo.origen !== 'usuario' ? (
            <Insignia tono="peligro">{TEXTOS_COCINA.noEsRestaurante}</Insignia>
          ) : (
            <span>
              {estilo.ids.length ? estilo.ids.map((id) => ETIQUETAS.get(id) ?? id).join(' · ') : T.cocina.sinEstilo}
            </span>
          )}
          {inv && inv.confianza !== 'alta' && estilo.origen === 'investigado' && (
            <Insignia tono="sutil">{T.cocina.confianza(inv.confianza)}</Insignia>
          )}
          <button type="button" className={estilos.editar} onClick={() => setEditando(!editando)} aria-expanded={editando}>
            <Pencil size={12} aria-hidden />
            {editando ? T.cocina.listo : T.cocina.editar}
          </button>
        </div>

        {/* Lo que dice la investigación sobre el tipo de comida, con sus fuentes. */}
        {inv?.descripcionBreve && (
          <p className={estilos.investigacion}>
            {inv.descripcionBreve}
            {inv.fuentes.length > 0 && (
              <span className={estilos.fuentes}>
                {' '}
                · {TEXTOS_COCINA.fuentes}:{' '}
                {inv.fuentes.map((f, i) => (
                  <span key={f.url}>
                    {i > 0 && ', '}
                    <a href={f.url} target="_blank" rel="noreferrer">
                      {f.titulo}
                    </a>
                  </span>
                ))}
              </span>
            )}
          </p>
        )}
        {inv?.notas && (
          <details className={estilos.notasInvestigacion}>
            <summary>{T.cocina.notas}</summary>
            <p>{inv.notas}</p>
          </details>
        )}

        <div className={estilos.marcas}>
          <BotonesMarca id={b.id} marcas={marcas} variante="completo" />
          {fechaUso && (
            <label className={estilos.fechaUso}>
              {TEXTOS_MARCAS.fechaUso}
              <input
                type="date"
                value={fechaUso}
                max={hoyISO()}
                onChange={(e) => e.target.value && marcas.marcarUsado(b.id, e.target.value)}
              />
            </label>
          )}
          <InsigniaUso beneficio={b} marcas={marcas} variante="nota" />
        </div>

        {editando && (
          <div className={estilos.editor}>
            <div className={estilos.chips}>
              {ESTILOS_COCINA.map((e) => (
                <Chip key={e.id} activo={estilo.ids.includes(e.id)} alCambiar={() => alternar(e.id)}>
                  {e.etiqueta}
                </Chip>
              ))}
            </div>
            {estilo.origen === 'usuario' && (
              <button type="button" className={estilos.restablecer} onClick={() => corregirEstilo(null)}>
                {inv ? T.cocina.restablecerInvestigado : T.cocina.restablecer}
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
