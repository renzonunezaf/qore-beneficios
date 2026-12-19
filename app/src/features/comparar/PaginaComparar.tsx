/**
 * Comparación lado a lado de 2 o 3 beneficios, con el ahorro para el mismo monto.
 * Es una tabla: filas = atributos, columnas = beneficios. En el celular se desplaza
 * horizontalmente con la columna de etiquetas fija.
 */
import { useMemo, type ReactNode } from 'react';
import { Trophy, X } from 'lucide-react';
import { Link } from 'react-router';
import { UMBRALES } from '@/config/app';
import { TEXTOS_COMPARAR as T, TEXTOS_CALCULADORA } from '@/config/calculadora';
import { TEXTOS_DETALLE } from '@/config/detalle';
import { RUTAS, rutaDetalle } from '@/config/rutas';
import { SIN_DATO, TIPOS_USO } from '@/config/textos';
import { ImagenComercio } from '@/components/ImagenComercio/ImagenComercio';
import { IndicadorModalidad } from '@/components/IndicadorModalidad/IndicadorModalidad';
import { Insignia } from '@/components/Insignia/Insignia';
import { NoIndica } from '@/components/NoIndica/NoIndica';
import { Vacio } from '@/components/Vacio/Vacio';
import { ValorTriEstado } from '@/components/ValorTriEstado/ValorTriEstado';
import { BarraCalculadora } from '@/features/calculadora/BarraCalculadora';
import { ResumenAhorro } from '@/features/calculadora/ResumenAhorro';
import { Vencimiento } from '@/features/listado/Vencimiento';
import type { ItemListado } from '@/features/listado/tipos';
import { useCalculadora } from '@/hooks/useCalculadora';
import { useCocinas } from '@/hooks/useCocinas';
import { useComparar } from '@/hooks/useComparar';
import { BENEFICIOS_POR_ID } from '@/lib/datos';
import { diasParaVencer, estadoVigencia, hoyISO } from '@/lib/fechas';
import { textoDescuento, textoTope } from '@/lib/presentacion';
import { cuentaSueldoTriEstado } from '@/lib/triEstado';
import estilos from './PaginaComparar.module.css';

/** Lista de oraciones o "No indica" / "Ficha no publicada". */
function Oraciones({ lista, conFicha }: { lista: string[]; conFicha: boolean }) {
  if (!lista.length) return <NoIndica texto={conFicha ? SIN_DATO.noIndica : SIN_DATO.fichaNoPublicada} />;
  return (
    <ul className={estilos.oraciones}>
      {lista.map((o, i) => (
        <li key={i}>{o}</li>
      ))}
    </ul>
  );
}

export function PaginaComparar() {
  const { ids, quitar } = useComparar();
  const calc = useCalculadora();
  const { resolver } = useCocinas();
  const hoy = useMemo(() => hoyISO(), []);

  const items: ItemListado[] = ids
    .map((id) => BENEFICIOS_POR_ID.get(id))
    .filter((b) => b !== undefined)
    .map((b) => ({
      beneficio: b,
      estilo: resolver(b),
      dia: null,
      vigencia: estadoVigencia(b, hoy),
      diasParaVencer: diasParaVencer(b, hoy),
      ahorro: calc.calcular(b),
      distancia: null,
    }));

  if (items.length < UMBRALES.minComparar) {
    return (
      <Vacio
        titulo={T.titulo}
        texto={T.minimo(UMBRALES.minComparar)}
        accion={<Link to={RUTAS.beneficios}>{TEXTOS_DETALLE.volver}</Link>}
      />
    );
  }

  // Mayor ahorro calculado (solo si hay al menos dos calculables, para que tenga sentido).
  const ahorros = items.map((i) => (i.ahorro.tipo === 'calculado' ? i.ahorro.ahorro : null));
  const calculados = ahorros.filter((a): a is number => a !== null);
  const mejor = calculados.length >= 2 ? Math.max(...calculados) : null;

  const filas: Array<{ clave: string; etiqueta: string; celda: (i: ItemListado, indice: number) => ReactNode }> = [
    {
      clave: 'descuento',
      etiqueta: T.filas.descuento,
      celda: ({ beneficio: b }) => {
        const d = textoDescuento(b);
        return (
          <>
            <strong className={`${estilos.descuento} num`} data-tipo={b.descuento.tipo}>
              {d.principal}
            </strong>
            <span className={estilos.sub}>{d.secundario}</span>
          </>
        );
      },
    },
    {
      clave: 'tope',
      etiqueta: T.filas.tope,
      celda: ({ beneficio: b }) => {
        const tope = textoTope(b);
        if (tope)
          return (
            <>
              <strong className="num">{tope}</strong>
              {b.tope.alcance && <span className={estilos.sub}>{b.tope.alcance}</span>}
            </>
          );
        return b.descuento.tipo === 'porcentaje' ? (
          <NoIndica texto={b.fichaPublicada ? SIN_DATO.sinTope : SIN_DATO.noIndica} />
        ) : (
          <span className={estilos.sub}>—</span>
        );
      },
    },
    {
      clave: 'ahorro',
      etiqueta: T.filas.ahorro,
      celda: (item, indice) =>
        item.ahorro.tipo === 'sinMonto' ? (
          <NoIndica texto={TEXTOS_CALCULADORA.calcularRequiereMonto} />
        ) : (
          <div className={estilos.ahorro}>
            {mejor !== null && ahorros[indice] === mejor && (
              <Insignia tono="ahorro" icono={<Trophy size={12} aria-hidden />}>
                {T.mejorAhorro}
              </Insignia>
            )}
            <ResumenAhorro resultado={item.ahorro} variante="compacto" />
          </div>
        ),
    },
    { clave: 'vigencia', etiqueta: T.filas.vigencia, celda: (i) => <Vencimiento item={i} mostrarUso={false} /> },
    {
      clave: 'uso',
      etiqueta: T.filas.uso,
      celda: ({ beneficio: b }) => (b.vigencia.uso ? TIPOS_USO[b.vigencia.uso] : <NoIndica />),
    },
    {
      clave: 'modalidad',
      etiqueta: T.filas.modalidad,
      celda: ({ beneficio: b }) => <IndicadorModalidad modalidad={b.modalidad} />,
    },
    {
      clave: 'dias',
      etiqueta: T.filas.dias,
      celda: ({ beneficio: b }) => <Oraciones lista={b.restricciones.diasYHorarios} conFicha={b.fichaPublicada} />,
    },
    {
      clave: 'consumo',
      etiqueta: T.filas.consumo,
      celda: ({ beneficio: b }) => <Oraciones lista={b.restricciones.alcanceConsumo} conFicha={b.fichaPublicada} />,
    },
    { clave: 'ciudades', etiqueta: T.filas.ciudades, celda: ({ beneficio: b }) => b.ciudades.join(', ') },
    {
      clave: 'cuentaSueldo',
      etiqueta: T.filas.cuentaSueldo,
      celda: ({ beneficio: b }) => <ValorTriEstado valor={cuentaSueldoTriEstado(b)} />,
    },
    {
      clave: 'ficha',
      etiqueta: T.filas.ficha,
      celda: ({ beneficio: b }) =>
        b.fichaPublicada ? <ValorTriEstado valor /> : <NoIndica texto={SIN_DATO.fichaNoPublicada} />,
    },
    {
      clave: 'alertas',
      etiqueta: T.filas.alertas,
      celda: ({ beneficio: b }) =>
        b.alertas.length ? (
          <ul className={estilos.alertas}>
            {b.alertas.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        ) : (
          <span className={estilos.sub}>—</span>
        ),
    },
    {
      clave: 'letraPequena',
      etiqueta: T.filas.letraPequena,
      celda: ({ beneficio: b }) => <Oraciones lista={b.condicionesEspecificas} conFicha={b.fichaPublicada} />,
    },
  ];

  return (
    <div className={estilos.pagina}>
      <header className={estilos.cabecera}>
        <h1>{T.titulo}</h1>
        <BarraCalculadora
          monto={calc.monto}
          personas={calc.personas}
          setMonto={calc.setMonto}
          setPersonas={calc.setPersonas}
          limpiar={calc.limpiar}
        />
      </header>

      <div className={estilos.contenedor}>
        <table className={estilos.tabla} style={{ ['--columnas' as string]: items.length }}>
          <thead>
            <tr>
              <td className={estilos.esquina} />
              {items.map(({ beneficio: b }) => (
                <th key={b.id} scope="col" className={estilos.columna}>
                  <div className={estilos.cabeceraColumna}>
                    <ImagenComercio url={b.urlImagen} nombre={b.comercio} variante="portada" />
                    <button type="button" className={estilos.quitar} onClick={() => quitar(b.id)} aria-label={`${T.quitar}: ${b.comercio}`}>
                      <X size={14} aria-hidden />
                    </button>
                    <Link to={rutaDetalle(b.id)} className={estilos.nombre} viewTransition>
                      {b.comercio}
                    </Link>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.clave} data-fila={f.clave}>
                <th scope="row" className={estilos.etiqueta}>
                  {f.etiqueta}
                </th>
                {items.map((item, i) => (
                  <td key={item.beneficio.id}>{f.celda(item, i)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
