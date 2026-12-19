/**
 * Pantalla principal: búsqueda, calculadora, filtros, orden y resultados en tarjetas o tabla.
 *
 * Con un monto en la calculadora, los beneficios porcentuales muestran su ahorro y se pueden
 * ordenar por él; los de precio fijo, soles de descuento y cortesía se listan aparte.
 */
import { lazy, Suspense, useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ID_RANURA_ENCABEZADO } from '@/components/Encabezado/Encabezado';
import { distritosDeBeneficio } from '@/lib/ubicacion';
import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  LayoutGrid,
  Menu,
  Rows3,
  Search,
  SlidersHorizontal,
  X,
  type LucideIcon,
} from 'lucide-react';
import { TEXTOS_CALCULADORA } from '@/config/calculadora';
import { TEXTOS_UBICACION } from '@/config/ubicacion';
import { FILTROS_INICIALES, OPCIONES_ORDEN, ORDEN_INICIAL, TEXTOS_FILTROS as T } from '@/config/filtros';
import { RENDIMIENTO_LISTADO, TEXTOS_LISTADO as L } from '@/config/listado';
import { Aviso } from '@/components/Aviso/Aviso';
import { Boton } from '@/components/Boton/Boton';
import { Cajon } from '@/components/Cajon/Cajon';
import { SelectorTema } from '@/components/SelectorTema/SelectorTema';
import { useTema } from '@/hooks/useTema';
import { Vacio } from '@/components/Vacio/Vacio';
import { BarraCalculadora } from '@/features/calculadora/BarraCalculadora';
import { BandejaComparar } from '@/features/comparar/BandejaComparar';
import { useBusquedaFluida } from '@/hooks/useBusquedaFluida';
import { useCalculadora } from '@/hooks/useCalculadora';
import { useCocinas } from '@/hooks/useCocinas';
import { useComparar } from '@/hooks/useComparar';
import { useCercania } from '@/hooks/useCercania';
import { useFiltros } from '@/hooks/useFiltros';
import { useMarcas } from '@/hooks/useMarcas';
import { useNivel } from '@/hooks/useNivel';
import { useTandas } from '@/hooks/useTandas';
import { useVista, type Vista } from '@/hooks/useVista';
import { ahorroParaOrden, esCalculable } from '@/lib/ahorro';
import { evaluarDia } from '@/lib/dias';
import { calcularFacetas } from '@/lib/facetas';
import { contarFiltrosActivos, cumpleNivel, filtrarBeneficios } from '@/lib/filtros';
import { diasParaVencer, estadoVigencia, estaVigente, hoyISO } from '@/lib/fechas';
import { formatearLista } from '@/lib/formato';
import { ordenarBeneficios } from '@/lib/orden';
import type { Beneficio } from '@/types/beneficio';
import type { CampoOrden, Orden } from '@/types/filtros';
import { FiltrosActivos } from './FiltrosActivos';
import { PanelFiltros } from './PanelFiltros';
import { TablaBeneficios } from './TablaBeneficios';
import { TarjetaBeneficio } from './TarjetaBeneficio';
import type { ItemListado } from './tipos';
import estilos from './PaginaBeneficios.module.css';

// El mapa (Leaflet) se descarga solo al abrir el selector de ubicación.
const SelectorUbicacion = lazy(() => import('./SelectorUbicacion'));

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
  const [nivel, setNivel] = useNivel();
  // La barra de búsqueda y filtros va dentro del encabezado (portal a su ranura).
  const [ranura, setRanura] = useState<HTMLElement | null>(null);
  useEffect(() => setRanura(document.getElementById(ID_RANURA_ENCABEZADO)), []);
  const [vista, setVista] = useVista();
  const { resolver, estilosDe } = useCocinas();
  const calculadora = useCalculadora();
  const seleccion = useComparar();
  const { favoritos, usados, accion: marcas } = useMarcas();
  const [cajonAbierto, setCajonAbierto] = useState(false);
  const [mapaAbierto, setMapaAbierto] = useState(false);
  const [menuAbierto, setMenuAbierto] = useState(false);
  const M = TEXTOS_CALCULADORA.menu;
  // El tema se elige en el menú ☰ (Layout lo aplica; ambos comparten lo guardado).
  const tema = useTema();
  const hoy = useMemo(() => hoyISO(), []);

  // Ordenar por ahorro sin monto no tiene sentido: se usa el orden inicial.
  const ordenEfectivo: Orden = orden.campo === 'ahorro' && !calculadora.activa ? { ...ORDEN_INICIAL } : orden;
  // Cercanía: ubicación del usuario + coordenadas de los locales (solo al elegir ese orden).
  const porCercania = ordenEfectivo.campo === 'cercania';

  // Base para los contadores: nivel elegido y, si corresponde, solo vigentes.
  const base = useMemo(
    () => beneficios.filter((b) => cumpleNivel(b, nivel) && (!filtros.soloVigentes || estaVigente(b, hoy) === true)),
    [beneficios, nivel, filtros.soloVigentes, hoy],
  );
  const facetas = useMemo(() => calcularFacetas(base, estilosDe, distritosDeBeneficio), [base, estilosDe]);
  const conteoMarcas = useMemo(
    () => ({
      favoritos: base.filter((b) => favoritos.has(b.id)).length,
      usados: base.filter((b) => usados.has(b.id)).length,
      noUsados: base.filter((b) => !usados.has(b.id)).length,
    }),
    [base, favoritos, usados],
  );

  // Búsqueda: el campo responde al instante; la lista se filtra con el texto "diferido"
  // (React la recalcula sin bloquear las teclas) y la URL se actualiza al dejar de escribir.
  const escribirTexto = useCallback((texto: string) => actualizar({ texto }), [actualizar]);
  const [texto, setTexto] = useBusquedaFluida(filtros.texto, escribirTexto, RENDIMIENTO_LISTADO.esperaUrlBusquedaMs);
  const textoDiferido = useDeferredValue(texto);

  // Lo que se está viendo (filtros y búsqueda aplicados), antes de ordenar.
  const filtrados = useMemo(
    () =>
      filtrarBeneficios(beneficios, { ...filtros, texto: textoDiferido }, {
        hoy,
        nivel,
        estilosDe,
        distritosDe: distritosDeBeneficio,
        favoritos,
        usados,
      }),
    [beneficios, filtros, textoDiferido, hoy, nivel, estilosDe, favoritos, usados],
  );
  // Las rutas reales se piden para los más cercanos de lo que se está viendo.
  const cercania = useCercania(beneficios, porCercania, filtrados);

  // Un ítem por beneficio, estable mientras no cambie lo que muestra: así, al buscar o
  // filtrar, las tarjetas memorizadas que siguen en la lista no se vuelven a dibujar.
  const itemsPorId = useMemo(() => {
    const mapa = new Map<string, ItemListado>();
    for (const b of beneficios) {
      mapa.set(b.id, {
        beneficio: b,
        estilo: resolver(b),
        dia: filtros.fecha ? evaluarDia(b, filtros.fecha) : null,
        vigencia: estadoVigencia(b, hoy),
        diasParaVencer: diasParaVencer(b, hoy),
        ahorro: calculadora.calcular(b),
        distancia: porCercania ? cercania.cercania(b) : null,
      });
    }
    return mapa;
  }, [beneficios, resolver, filtros.fecha, hoy, calculadora.calcular, porCercania, cercania.cercania]);

  const { calculables, otros, total } = useMemo(() => {
    const ordenados = ordenarBeneficios(
      filtrados,
      ordenEfectivo,
      (b) => ahorroParaOrden(b, calculadora.monto),
      cercania.claveOrden,
    );
    const items = ordenados.map((b) => itemsPorId.get(b.id)!);
    // Con monto: los no porcentuales van aparte (no tienen ahorro calculable).
    return calculadora.activa
      ? {
          calculables: items.filter((i) => esCalculable(i.beneficio)),
          otros: items.filter((i) => !esCalculable(i.beneficio)),
          total: items.length,
        }
      : { calculables: items, otros: [], total: items.length };
    // Se listan campos sueltos (no objetos que cambian en cada render) para que useMemo sirva.
  }, [
    filtrados,
    ordenEfectivo.campo,
    ordenEfectivo.direccion,
    itemsPorId,
    calculadora.activa,
    calculadora.monto,
    cercania.claveOrden,
  ]);

  // Dibujo por tandas: la clave cambia con la búsqueda, los filtros, el orden o la vista.
  const claveLista = `${textoDiferido}|${JSON.stringify({ ...filtros, texto: '' })}|${ordenEfectivo.campo}|${ordenEfectivo.direccion}|${vista}|${nivel}|${calculadora.activa}`;
  const esTabla = vista === 'tabla';
  const tandas = useTandas(
    calculables.length + otros.length,
    esTabla ? RENDIMIENTO_LISTADO.filasIniciales : RENDIMIENTO_LISTADO.tarjetasIniciales,
    RENDIMIENTO_LISTADO.tanda,
    RENDIMIENTO_LISTADO.margenTanda,
    claveLista,
  );
  const calculablesVisibles = calculables.slice(0, tandas.cantidad);
  const otrosVisibles = otros.slice(0, Math.max(0, tandas.cantidad - calculables.length));

  const comparar = seleccion.accion;

  const activos = contarFiltrosActivos(filtros, FILTROS_INICIALES);
  const totalNivel = beneficios.filter((b) => cumpleNivel(b, nivel)).length;
  const nivelParcial = nivel !== null && !nivelesCompletos.includes(nivel);
  const conteo = L.conteo(total, totalNivel);

  const panel = (
    <PanelFiltros
      filtros={filtros}
      actualizar={actualizar}
      facetas={facetas}
      hoy={hoy}
      conteoMarcas={conteoMarcas}
      nivel={nivel}
      setNivel={setNivel}
    />
  );

  const cambiarOrden = (campo: CampoOrden) => {
    const opcion = OPCIONES_ORDEN.find((o) => o.campo === campo);
    if (opcion) ordenar({ campo, direccion: opcion.direccionInicial });
  };

  const renderLista = (lista: ItemListado[]) =>
    vista === 'tarjetas' ? (
      <ul className={estilos.rejilla}>
        {lista.map((item) => (
          <li key={item.beneficio.id}>
            <TarjetaBeneficio item={item} comparar={comparar} marcas={marcas} />
          </li>
        ))}
      </ul>
    ) : (
      <TablaBeneficios
        items={lista}
        orden={ordenEfectivo}
        ordenar={ordenar}
        conDia={filtros.fecha !== null}
        conAhorro={calculadora.activa && lista.some((i) => i.ahorro.tipo === 'calculado')}
        comparar={comparar}
        marcas={marcas}
      />
    );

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

      <section className={estilos.contenido} aria-label={L.region}>
        {/* El aviso de renovación / datos vencidos es global (Layout). */}
        {nivelParcial && (
          <Aviso titulo={L.nivelParcial.titulo(nivel)}>{L.nivelParcial.texto(formatearLista(nivelesCompletos), nivel)}</Aviso>
        )}

        {ranura && createPortal(
        <div className={estilos.barra}>
          <label className={estilos.busqueda}>
            <Search size={18} aria-hidden />
            <input
              type="search"
              placeholder={T.buscar}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              aria-label={T.buscar}
              enterKeyHint="search"
            />
            {texto && (
              <button type="button" onClick={() => setTexto('')} aria-label={L.borrarBusqueda}>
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
          {/* Menú hamburguesa: la calculadora de ahorro, para no ocupar espacio en el listado. */}
          <button
            type="button"
            className={estilos.botonMenu}
            onClick={() => setMenuAbierto(true)}
            aria-label={calculadora.activa ? M.abrirActiva : M.abrir}
            title={calculadora.activa ? M.abrirActiva : M.abrir}
            data-activa={calculadora.activa}
          >
            <Menu size={18} aria-hidden />
          </button>
        </div>,
        ranura,
        )}

        <div className={estilos.resumen}>
          <p className={estilos.conteo} aria-live="polite">
            <strong className="num">{conteo.n}</strong> {conteo.resto}
          </p>
          <div className={estilos.controles}>
            <label className={estilos.orden}>
              <span className="sr-only">{T.ordenar}</span>
              <select
                value={ordenEfectivo.campo}
                onChange={(e) => cambiarOrden(e.target.value as CampoOrden)}
                title={calculadora.activa ? undefined : TEXTOS_CALCULADORA.ordenRequiereMonto}
              >
                {OPCIONES_ORDEN.map((o) => (
                  <option key={o.campo} value={o.campo} disabled={o.requiereMonto && !calculadora.activa}>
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
              onClick={() => ordenar({ ...ordenEfectivo, direccion: ordenEfectivo.direccion === 'asc' ? 'desc' : 'asc' })}
            >
              {ordenEfectivo.direccion === 'asc' ? <ArrowUpNarrowWide size={16} /> : <ArrowDownWideNarrow size={16} />}
            </button>
            <div className={estilos.vista} role="radiogroup" aria-label={L.vista}>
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

        {porCercania && (
          <p className={estilos.estadoCercania} data-error={cercania.estado === 'error' || undefined}>
            {cercania.estado === 'buscando' && T.cercania.buscando}
            {cercania.estado === 'error' && (
              <>
                {cercania.mensaje ?? T.cercania.error}{' '}
                <button type="button" onClick={cercania.reintentar}>
                  {T.cercania.reintentar}
                </button>
                {' · '}
              </>
            )}
            {cercania.estado === 'lista' &&
              `${cercania.origen.modo === 'manual' ? TEXTOS_UBICACION.desdePunto : TEXTOS_UBICACION.desdeGps} · `}
            {cercania.estado !== 'buscando' && (
              <button type="button" onClick={() => setMapaAbierto(true)}>
                {cercania.estado === 'error' ? TEXTOS_UBICACION.elegirEnMapa : TEXTOS_UBICACION.cambiar}
              </button>
            )}
            {cercania.estado === 'buscando' && (
              <>
                {' · '}
                <button type="button" onClick={() => setMapaAbierto(true)}>
                  {TEXTOS_UBICACION.elegirEnMapa}
                </button>
              </>
            )}
          </p>
        )}
        {mapaAbierto && (
          <Suspense fallback={null}>
            <SelectorUbicacion
              abierto={mapaAbierto}
              alCerrar={() => setMapaAbierto(false)}
              inicial={cercania.desde}
              alElegir={cercania.elegirOrigen}
            />
          </Suspense>
        )}

        <FiltrosActivos filtros={filtros} actualizar={actualizar} limpiar={limpiar} />

        {total === 0 ? (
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
        ) : (
          <>
            {calculablesVisibles.length > 0 && renderLista(calculablesVisibles)}
            {otrosVisibles.length > 0 && (
              <section className={estilos.grupo} aria-labelledby="grupo-no-porcentual">
                <header>
                  <h2 id="grupo-no-porcentual">
                    {TEXTOS_CALCULADORA.grupoNoPorcentual} <span className="num">({otros.length})</span>
                  </h2>
                  <p>{TEXTOS_CALCULADORA.grupoNoPorcentualAyuda}</p>
                </header>
                {renderLista(otrosVisibles)}
              </section>
            )}
            {/* Centinela invisible: al acercarse, se dibuja la siguiente tanda. */}
            {tandas.hayMas && <div ref={tandas.centinela} className={estilos.centinela} aria-hidden />}
          </>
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
              {T.verResultados(total)}
            </Boton>
          </div>
        }
      >
        {panel}
      </Cajon>

      <Cajon
        abierto={menuAbierto}
        alCerrar={() => setMenuAbierto(false)}
        titulo={M.titulo}
        pie={
          <Boton variante="primario" completo onClick={() => setMenuAbierto(false)}>
            {M.listo}
          </Boton>
        }
      >
        <h3 className={estilos.tituloMenu}>{M.apariencia}</h3>
        <div className={estilos.temaMenu}>
          <SelectorTema valor={tema.opcion} alCambiar={tema.setOpcion} />
        </div>
        <h3 className={estilos.tituloMenu}>{M.calculadora}</h3>
        <p className={estilos.ayudaMenu}>{M.ayuda}</p>
        <BarraCalculadora
          monto={calculadora.monto}
          personas={calculadora.personas}
          setMonto={calculadora.setMonto}
          setPersonas={calculadora.setPersonas}
          limpiar={calculadora.limpiar}
          variante="menu"
        />
      </Cajon>

      <BandejaComparar />
    </div>
  );
}
