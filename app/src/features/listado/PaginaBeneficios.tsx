/**
 * Pantalla principal: búsqueda, filtros, orden y resultados en tarjetas o tabla.
 */
import { useMemo, useState } from 'react';
import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  LayoutGrid,
  Rows3,
  Search,
  SlidersHorizontal,
  X,
  type LucideIcon,
} from 'lucide-react';
import { RENOVACION } from '@/config/app';
import { FILTROS_INICIALES, OPCIONES_ORDEN, TEXTOS_FILTROS as T } from '@/config/filtros';
import { Aviso } from '@/components/Aviso/Aviso';
import { Boton } from '@/components/Boton/Boton';
import { Cajon } from '@/components/Cajon/Cajon';
import { Vacio } from '@/components/Vacio/Vacio';
import { useCocinas } from '@/hooks/useCocinas';
import { useFiltros } from '@/hooks/useFiltros';
import { useNivel } from '@/hooks/useNivel';
import { useVista, type Vista } from '@/hooks/useVista';
import { evaluarDia } from '@/lib/dias';
import { calcularFacetas } from '@/lib/facetas';
import { contarFiltrosActivos, cumpleNivel, filtrarBeneficios } from '@/lib/filtros';
import { diasParaVencer, estadoVigencia, estaVigente, hoyISO } from '@/lib/fechas';
import { formatearFecha, formatearLista } from '@/lib/formato';
import { ordenarBeneficios } from '@/lib/orden';
import type { Beneficio } from '@/types/beneficio';
import type { CampoOrden } from '@/types/filtros';
import { FiltrosActivos } from './FiltrosActivos';
import { PanelFiltros } from './PanelFiltros';
import { TablaBeneficios } from './TablaBeneficios';
import { TarjetaBeneficio } from './TarjetaBeneficio';
import type { ItemListado } from './tipos';
import estilos from './PaginaBeneficios.module.css';

interface Props {
  beneficios: readonly Beneficio[];
  /** Niveles que el dataset cubre completos (meta.filtros.niveles). */
  nivelesCompletos: readonly number[];
}

const OPCIONES_VISTA: ReadonlyArray<{ valor: Vista; etiqueta: string; Icono: LucideIcon }> = [
  { valor: 'tarjetas', etiqueta: T.vistaTarjetas, Icono: LayoutGrid },
  { valor: 'tabla', etiqueta: T.vistaTabla, Icono: Rows3 },
];

export function PaginaBeneficios({ beneficios, nivelesCompletos }: Props) {
  const { filtros, orden, actualizar, ordenar, limpiar } = useFiltros();
  const [nivel] = useNivel();
  const [vista, setVista] = useVista();
  const { resolver, estilosDe } = useCocinas();
  const [cajonAbierto, setCajonAbierto] = useState(false);
  const hoy = useMemo(() => hoyISO(), []);

  // Base para los contadores: nivel elegido y, si corresponde, solo vigentes.
  const base = useMemo(
    () => beneficios.filter((b) => cumpleNivel(b, nivel) && (!filtros.soloVigentes || estaVigente(b, hoy) === true)),
    [beneficios, nivel, filtros.soloVigentes, hoy],
  );
  const facetas = useMemo(() => calcularFacetas(base, estilosDe), [base, estilosDe]);

  const items: ItemListado[] = useMemo(() => {
    const filtrados = filtrarBeneficios(beneficios, filtros, { hoy, nivel, estilosDe });
    return ordenarBeneficios(filtrados, orden).map((b) => ({
      beneficio: b,
      estilo: resolver(b),
      dia: filtros.fecha ? evaluarDia(b, filtros.fecha) : null,
      vigencia: estadoVigencia(b, hoy),
      diasParaVencer: diasParaVencer(b, hoy),
    }));
  }, [beneficios, filtros, orden, hoy, nivel, estilosDe, resolver]);

  const activos = contarFiltrosActivos(filtros, FILTROS_INICIALES);
  const totalNivel = beneficios.filter((b) => cumpleNivel(b, nivel)).length;
  const nivelParcial = nivel !== null && !nivelesCompletos.includes(nivel);
  const datosVencidos = hoy >= RENOVACION.proxima || !beneficios.some((b) => estaVigente(b, hoy) === true);

  const panel = <PanelFiltros filtros={filtros} actualizar={actualizar} facetas={facetas} hoy={hoy} />;

  const cambiarOrden = (campo: CampoOrden) => {
    const opcion = OPCIONES_ORDEN.find((o) => o.campo === campo);
    if (opcion) ordenar({ campo, direccion: opcion.direccionInicial });
  };

  return (
    <div className={estilos.pagina}>
      <aside className={estilos.lateral} aria-label={T.titulo}>
        <div className={estilos.lateralCabecera}>
          <h2>{T.titulo}</h2>
          {activos > 0 && (
            <button type="button" className={estilos.enlace} onClick={limpiar}>
              {T.limpiar}
            </button>
          )}
        </div>
        {panel}
      </aside>

      <section className={estilos.contenido} aria-label="Beneficios">
        {datosVencidos && (
          <Aviso tono="alerta" titulo="Los datos podrían estar desactualizados">
            El BCP renueva los beneficios cada trimestre (próxima renovación: {formatearFecha(RENOVACION.proxima)}).
            Descarga los nuevos lotes desde{' '}
            <a href={RENOVACION.urlFuente} target="_blank" rel="noreferrer">
              el sitio del BCP
            </a>{' '}
            y ejecuta <code>npm run actualizar-datos</code>.
          </Aviso>
        )}
        {nivelParcial && (
          <Aviso titulo={`Vista parcial para el nivel ${nivel}`}>
            El dataset solo incluye completos los niveles {formatearLista(nivelesCompletos)}. Aquí ves los beneficios del
            nivel {nivel} que también son de esos niveles.
          </Aviso>
        )}

        <div className={estilos.barra}>
          <label className={estilos.busqueda}>
            <Search size={18} aria-hidden />
            <input
              type="search"
              placeholder={T.buscar}
              value={filtros.texto}
              onChange={(e) => actualizar({ texto: e.target.value })}
              aria-label={T.buscar}
            />
            {filtros.texto && (
              <button type="button" onClick={() => actualizar({ texto: '' })} aria-label="Borrar búsqueda">
                <X size={16} aria-hidden />
              </button>
            )}
          </label>
          <Boton
            className={estilos.botonFiltros}
            icono={<SlidersHorizontal size={16} aria-hidden />}
            onClick={() => setCajonAbierto(true)}
          >
            <span className={estilos.textoBoton}>{T.titulo}</span>
            {activos > 0 && <span className={estilos.contador}>{activos}</span>}
          </Boton>
        </div>

        <div className={estilos.resumen}>
          <p className={estilos.conteo} aria-live="polite">
            <strong className="num">{items.length}</strong> de {totalNivel} beneficios
          </p>
          <div className={estilos.controles}>
            <label className={estilos.orden}>
              <span className="sr-only">{T.ordenar}</span>
              <select value={orden.campo} onChange={(e) => cambiarOrden(e.target.value as CampoOrden)}>
                {OPCIONES_ORDEN.map((o) => (
                  <option key={o.campo} value={o.campo} disabled={o.requiereMonto}>
                    {o.etiqueta}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className={estilos.direccion}
              title={T.invertir}
              aria-label={T.invertir}
              onClick={() => ordenar({ ...orden, direccion: orden.direccion === 'asc' ? 'desc' : 'asc' })}
            >
              {orden.direccion === 'asc' ? <ArrowUpNarrowWide size={16} /> : <ArrowDownWideNarrow size={16} />}
            </button>
            <div className={estilos.vista} role="radiogroup" aria-label="Vista">
              {OPCIONES_VISTA.map(({ valor, etiqueta, Icono }) => (
                <button
                  key={valor}
                  type="button"
                  role="radio"
                  aria-checked={vista === valor}
                  title={etiqueta}
                  onClick={() => setVista(valor)}
                >
                  <Icono size={16} aria-hidden />
                  <span className="sr-only">{etiqueta}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <FiltrosActivos filtros={filtros} actualizar={actualizar} limpiar={limpiar} />

        {items.length === 0 ? (
          <Vacio
            titulo={T.sinResultados}
            texto={T.sinResultadosAyuda}
            accion={
              activos > 0 && (
                <Boton variante="primario" onClick={limpiar}>
                  {T.limpiar}
                </Boton>
              )
            }
          />
        ) : vista === 'tarjetas' ? (
          <ul className={estilos.rejilla}>
            {items.map((item) => (
              <li key={item.beneficio.id}>
                <TarjetaBeneficio item={item} />
              </li>
            ))}
          </ul>
        ) : (
          <TablaBeneficios items={items} orden={orden} ordenar={ordenar} conDia={filtros.fecha !== null} />
        )}
      </section>

      <Cajon
        abierto={cajonAbierto}
        alCerrar={() => setCajonAbierto(false)}
        titulo={T.titulo}
        pie={
          <div className={estilos.pieCajon}>
            {activos > 0 && (
              <Boton variante="fantasma" onClick={limpiar}>
                {T.limpiar}
              </Boton>
            )}
            <Boton variante="primario" completo onClick={() => setCajonAbierto(false)}>
              {T.verResultados(items.length)}
            </Boton>
          </div>
        }
      >
        {panel}
      </Cajon>
    </div>
  );
}
