/**
 * Resumen: indicadores, beneficios por ciudad y por estilo de cocina, distribución de
 * descuentos y próximos a vencer. Respeta el nivel elegido y el alcance (vigentes / todos).
 * Cada barra lleva al listado con el filtro correspondiente.
 */
import { useMemo, useState } from 'react';
import { CalendarClock } from 'lucide-react';
import { Link } from 'react-router';
import { UMBRALES } from '@/config/app';
import { ESTILOS_COCINA, SIN_ESTILO } from '@/config/cocinas';
import { RANGOS_PORCENTAJE, MAX_NOMBRES_POR_FECHA, TEXTOS_RESUMEN as T } from '@/config/resumen';
import { RUTAS, rutaDetalle } from '@/config/rutas';
import { TIPOS_DESCUENTO } from '@/config/textos';
import { BarrasHorizontales } from '@/components/Grafico/BarrasHorizontales';
import { Columnas } from '@/components/Grafico/Columnas';
import { NumeroAnimado } from '@/components/NumeroAnimado/NumeroAnimado';
import { TablaDatos } from '@/components/Grafico/TablaDatos';
import type { Dato } from '@/components/Grafico/tipos';
import { Segmentado } from '@/components/Segmentado/Segmentado';
import { PanelEstadoDatos } from '@/features/estado-datos/PanelEstadoDatos';
import { useCocinas } from '@/hooks/useCocinas';
import { useNivel } from '@/hooks/useNivel';
import { contarPor } from '@/lib/agrupar';
import { cumpleNivel } from '@/lib/filtros';
import { enlaceListado } from '@/lib/filtrosUrl';
import { estaVigente, hoyISO } from '@/lib/fechas';
import { formatearFecha, formatearNumero, formatearPorcentaje } from '@/lib/formato';
import { conteoNoPorcentuales, histogramaPorcentajes, mediana, porcentajes, proximosAVencerPorFecha } from '@/lib/resumen';
import type { DatasetBeneficios } from '@/types/beneficio';
import estilos from './PaginaResumen.module.css';

type Alcance = 'vigentes' | 'todos';

/** Orden del listado al que lleva "Ver en el listado" de vencimientos. */
const ORDEN_VENCIMIENTO = { campo: 'vencimiento', direccion: 'asc' } as const;

const OPCIONES_ALCANCE: ReadonlyArray<{ valor: Alcance; etiqueta: string }> = [
  { valor: 'vigentes', etiqueta: T.alcance.vigentes },
  { valor: 'todos', etiqueta: T.alcance.todos },
];

const ETIQUETA_COCINA = new Map<string, string>([
  ...ESTILOS_COCINA.map((e) => [e.id, e.etiqueta] as [string, string]),
  [SIN_ESTILO.id, SIN_ESTILO.etiqueta],
]);

function Tarjeta({ titulo, ayuda, children, ancha }: { titulo: string; ayuda?: string; children: React.ReactNode; ancha?: boolean }) {
  return (
    <section className={`${estilos.tarjeta} aparece`} data-ancha={ancha}>
      <header className={estilos.cabeceraTarjeta}>
        <h2>{titulo}</h2>
        {ayuda && <p>{ayuda}</p>}
      </header>
      {children}
    </section>
  );
}

export function PaginaResumen({ dataset }: { dataset: DatasetBeneficios }) {
  const [nivel] = useNivel();
  const { estilosDe } = useCocinas();
  const [alcance, setAlcance] = useState<Alcance>('vigentes');
  const hoy = useMemo(() => hoyISO(), []);
  const soloVigentes = alcance === 'vigentes';

  const lista = useMemo(
    () =>
      dataset.beneficios.filter((b) => cumpleNivel(b, nivel) && (!soloVigentes || estaVigente(b, hoy) === true)),
    [dataset.beneficios, nivel, soloVigentes, hoy],
  );

  // Los enlaces al listado reproducen el mismo alcance.
  const enlace = (cambios: Parameters<typeof enlaceListado>[1]) =>
    enlaceListado(RUTAS.beneficios, { soloVigentes, ...cambios });

  const datosCiudades: Dato[] = contarPor(lista, (b) => b.ciudades).map(([ciudad, n]) => ({
    clave: ciudad,
    etiqueta: ciudad,
    valor: n,
    enlace: enlace({ ciudades: [ciudad] }),
  }));

  const datosCocina: Dato[] = contarPor(lista, (b) => {
    const e = estilosDe(b);
    return e.length ? e : [SIN_ESTILO.id];
  })
    // "Sin clasificar" no es un estilo: va al final aunque sea el más numeroso.
    .sort(([a], [z]) => Number(a === SIN_ESTILO.id) - Number(z === SIN_ESTILO.id))
    .map(([id, n]) => ({
      clave: id,
      etiqueta: ETIQUETA_COCINA.get(id) ?? id,
      valor: n,
      enlace: enlace({ cocinas: [id] }),
    }));

  const datosRangos: Dato[] = histogramaPorcentajes(lista, RANGOS_PORCENTAJE).map((r) => ({
    clave: r.etiqueta,
    etiqueta: r.etiqueta,
    valor: r.cantidad,
    enlace: enlace({ porcentajeMin: r.desde, porcentajeMax: Math.min(r.hasta - 1, UMBRALES.porcentajeMaximo) }),
  }));

  const noPorcentuales = conteoNoPorcentuales(lista);
  const valores = porcentajes(lista);
  const maximo = valores.length ? Math.max(...valores) : null;
  const tipico = mediana(valores);
  const vencimientos = proximosAVencerPorFecha(lista, hoy, UMBRALES.diasProximoAVencer);
  const totalProximos = vencimientos.reduce((s, g) => s + g.beneficios.length, 0);
  const conAlertas = lista.filter((b) => b.alertas.length > 0).length;

  const kpis: Array<{ etiqueta: string; valor: number | null; formato: (n: number) => string }> = [
    { etiqueta: T.kpis.beneficios, valor: lista.length, formato: formatearNumero },
    { etiqueta: T.kpis.maximo, valor: maximo, formato: formatearPorcentaje },
    { etiqueta: T.kpis.mediana, valor: tipico, formato: formatearPorcentaje },
    { etiqueta: T.kpis.proximos(UMBRALES.diasProximoAVencer), valor: totalProximos, formato: formatearNumero },
    { etiqueta: T.kpis.conAlertas, valor: conAlertas, formato: formatearNumero },
  ];

  const nombreNivel = nivel === null ? T.todosLosNiveles : T.nivel(nivel);
  const textosTabla = { ver: T.tabla.ver, categoria: T.tabla.categoria, cantidad: T.tabla.cantidad };

  return (
    <div className={estilos.pagina}>
      <header className={estilos.cabecera}>
        <div>
          <h1>{T.titulo}</h1>
          <p className={estilos.subtitulo}>
            {T.subtitulo(nombreNivel, OPCIONES_ALCANCE.find((o) => o.valor === alcance)!.etiqueta)}
          </p>
        </div>
        {/* Una sola fila de filtros, arriba de todo lo que afecta. */}
        <Segmentado opciones={OPCIONES_ALCANCE} valor={alcance} alCambiar={setAlcance} etiqueta={T.titulo} />
      </header>

      <ul className={estilos.kpis}>
        {kpis.map((k, i) => (
          <li key={k.etiqueta} className={`${estilos.kpi} aparece`} style={{ ['--i' as string]: i }}>
            <span className={estilos.kpiValor}>
              {k.valor === null ? '—' : <NumeroAnimado valor={k.valor} formato={k.formato} />}
            </span>
            <span className={estilos.kpiEtiqueta}>{k.etiqueta}</span>
          </li>
        ))}
      </ul>

      <div className={estilos.rejilla}>
        <Tarjeta titulo={T.ciudades.titulo} ayuda={T.ciudades.ayuda}>
          <BarrasHorizontales datos={datosCiudades} textoValor={T.tooltip} titulo={T.ciudades.titulo} />
          <TablaDatos datos={datosCiudades} textos={textosTabla} />
        </Tarjeta>

        <div className={estilos.columna}>
          <Tarjeta titulo={T.descuentos.titulo} ayuda={T.descuentos.ayuda}>
            <Columnas datos={datosRangos} textoValor={T.tooltip} titulo={T.descuentos.titulo} />
            {noPorcentuales.length > 0 && (
              <p className={estilos.nota}>
                {T.descuentos.noPorcentuales}:{' '}
                {noPorcentuales.map(([tipo, n], i) => (
                  <span key={tipo}>
                    {i > 0 && ' · '}
                    <Link to={enlace({ tipos: [tipo] })}>
                      {TIPOS_DESCUENTO[tipo].toLowerCase()} <span className="num">({n})</span>
                    </Link>
                  </span>
                ))}
              </p>
            )}
            <TablaDatos datos={datosRangos} textos={textosTabla} />
          </Tarjeta>

          <Tarjeta titulo={T.vencimientos.titulo} ayuda={T.vencimientos.ayuda(UMBRALES.diasProximoAVencer)}>
            {vencimientos.length === 0 ? (
              <p className={estilos.nota}>{T.vencimientos.vacio(UMBRALES.diasProximoAVencer)}</p>
            ) : (
              <ol className={estilos.vencimientos}>
                {vencimientos.map((g) => (
                  <li key={g.fecha} className={estilos.grupoFecha}>
                    <div className={estilos.fecha}>
                      <CalendarClock size={16} aria-hidden />
                      <strong>{formatearFecha(g.fecha)}</strong>
                      <span className={estilos.dias}>
                        {g.dias === 0 ? T.vencimientos.hoy : T.vencimientos.quedan(g.dias)}
                      </span>
                      <span className={`${estilos.cantidad} num`}>{T.tooltip(g.beneficios.length)}</span>
                    </div>
                    <p className={estilos.nombres}>
                      {g.comercios.slice(0, MAX_NOMBRES_POR_FECHA).map((c, i) => (
                        <span key={c.primero.id}>
                          {i > 0 && ', '}
                          <Link to={rutaDetalle(c.primero.id)} viewTransition>
                            {c.nombre}
                          </Link>
                          {c.cantidad > 1 && <span className="num"> ({c.cantidad})</span>}
                        </span>
                      ))}
                      {g.comercios.length > MAX_NOMBRES_POR_FECHA && (
                        <>
                          {' '}
                          {T.vencimientos.yMas(g.comercios.length - MAX_NOMBRES_POR_FECHA)} ·{' '}
                          <Link to={enlaceListado(RUTAS.beneficios, { soloVigentes }, ORDEN_VENCIMIENTO)}>
                            {T.vencimientos.verTodos}
                          </Link>
                        </>
                      )}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </Tarjeta>
        </div>

        <Tarjeta titulo={T.cocina.titulo} ayuda={T.cocina.ayuda} ancha>
          <BarrasHorizontales datos={datosCocina} textoValor={T.tooltip} titulo={T.cocina.titulo} />
          <TablaDatos datos={datosCocina} textos={textosTabla} />
        </Tarjeta>
      </div>

      <PanelEstadoDatos dataset={dataset} />
    </div>
  );
}
