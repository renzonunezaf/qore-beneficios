/**
 * Descuentos confirmados por nivel (data/enriquecido/descuentos-por-nivel.json).
 *
 * La web pública del BCP a veces publica un solo descuento para todos los niveles aunque su
 * app muestre otro según el nivel del cliente. Lo que se confirma en la app del BCP se guarda
 * aparte y aquí se separa el beneficio en dos: el confirmado (solo para sus niveles) y el
 * publicado (para los demás). El dataset original no se modifica.
 *
 * Una corrección se ignora si el catálogo cambió (otro descuento u otra fecha de fin): así no
 * sobrevive a la renovación trimestral.
 */
import { TEXTOS_POR_NIVEL as T } from '@/config/textos';
import type { Beneficio, FechaISO, Tope } from '@/types/beneficio';
import { formatearLista } from './formato';
import { normalizar } from './texto';

export interface DescuentoConfirmado {
  niveles: number[];
  porcentaje: number;
  /** `null` = la app del BCP no se revisó o no lo indica. */
  tope: Tope | null;
  /** Día en que se vio en la app del BCP. */
  fecha: FechaISO;
}

export interface CorreccionPorNivel {
  id: string;
  comercio: string;
  descuentoPublicado: string;
  vigenteHasta: FechaISO;
  confirmados: DescuentoConfirmado[];
  publicado?: {
    /** Niveles que menciona la ficha para el descuento publicado. */
    nivelesSegunFicha?: number[];
    tope?: Tope;
  };
}

const SIN_TOPE: Tope = { monto: null, alcance: null, texto: null };

/** Correcciones del archivo con la forma esperada (las demás se descartan). */
export function leerCorrecciones(crudo: unknown): CorreccionPorNivel[] {
  const lista = (crudo as { correcciones?: unknown } | null)?.correcciones;
  if (!Array.isArray(lista)) return [];
  return (lista as Array<Partial<CorreccionPorNivel>>).filter(
    (c): c is CorreccionPorNivel =>
      typeof c?.id === 'string' &&
      typeof c.descuentoPublicado === 'string' &&
      typeof c.vigenteHasta === 'string' &&
      Array.isArray(c.confirmados) &&
      c.confirmados.length > 0 &&
      c.confirmados.every(
        (d) => Array.isArray(d?.niveles) && d.niveles.length > 0 && typeof d.porcentaje === 'number' && typeof d.fecha === 'string',
      ),
  );
}

/** Niveles que nombra una oración ("de nivel 1 y 2" → [1, 2]); vacío si no nombra ninguno. */
export function nivelesMencionados(oracion: string): number[] {
  const m = normalizar(oracion).match(/\bnivel(?:es)?\s+([1-5](?:\s*(?:,|y|e|o|al?|-)\s*[1-5])*)(?!\d)/);
  if (!m) return [];
  const numeros = [...m[1]!.matchAll(/[1-5]/g)].map(Number);
  // "1 al 3" es un rango.
  if (numeros.length === 2 && /al?|-/.test(m[1]!)) {
    return Array.from({ length: numeros[1]! - numeros[0]! + 1 }, (_, i) => numeros[0]! + i);
  }
  return numeros;
}

/** ¿La oración vale para alguno de estos niveles? (Las que no nombran niveles valen para todos). */
const aplicaA = (niveles: readonly number[]) => (oracion: string) => {
  const mencionados = nivelesMencionados(oracion);
  return !mencionados.length || mencionados.some((n) => niveles.includes(n));
};

const vigente = (b: Beneficio, c: CorreccionPorNivel) =>
  b.descuento.texto === c.descuentoPublicado && b.vigencia.hastaEfectiva === c.vigenteHasta;

function separar(b: Beneficio, c: CorreccionPorNivel): Beneficio[] {
  const variantes = c.confirmados.map((d): Beneficio => {
    const vale = aplicaA(d.niveles);
    return {
      ...b,
      // Id propio y estable: favoritos y "ya usado" no se mezclan con los del otro descuento.
      id: `${b.id}-n${d.niveles.join('')}`,
      niveles: d.niveles,
      nivelesEnAlcance: b.nivelesEnAlcance.filter((n) => d.niveles.includes(n)),
      descuento: { texto: `${d.porcentaje}% de dscto.`, tipo: 'porcentaje', valor: d.porcentaje, textoFicha: null },
      tope: d.tope ?? SIN_TOPE,
      descripcion: b.descripcion && vale(b.descripcion) ? b.descripcion : null,
      // En `condiciones` queda el texto completo del BCP; la letra pequeña, solo lo de su nivel.
      condicionesEspecificas: b.condicionesEspecificas.filter(vale),
      alertas: [T.alertaConfirmado(b.descuento.texto), ...(d.tope ? [] : [T.alertaTope]), ...b.alertas],
      confirmado: { niveles: d.niveles, fecha: d.fecha },
    };
  });

  const cubiertos = new Set(c.confirmados.flatMap((d) => d.niveles));
  const niveles = b.niveles.filter((n) => !cubiertos.has(n));
  if (!niveles.length) return variantes;
  const segunFicha = c.publicado?.nivelesSegunFicha ?? [];
  const dudosos = segunFicha.length ? niveles.filter((n) => !segunFicha.includes(n)) : [];
  const publicado: Beneficio = {
    ...b,
    niveles,
    nivelesEnAlcance: b.nivelesEnAlcance.filter((n) => niveles.includes(n)),
    tope: b.tope.monto === null && c.publicado?.tope ? c.publicado.tope : b.tope,
    alertas: dudosos.length
      ? [T.alertaDudosos(formatearLista(segunFicha), formatearLista(dudosos)), ...b.alertas]
      : b.alertas,
  };
  return [...variantes, publicado];
}

/** Lista de beneficios con los descuentos confirmados por nivel ya separados. */
export function aplicarDescuentosPorNivel(
  beneficios: readonly Beneficio[],
  correcciones: readonly CorreccionPorNivel[],
): Beneficio[] {
  const porId = new Map(correcciones.map((c) => [c.id, c]));
  return beneficios.flatMap((b) => {
    const c = porId.get(b.id);
    return c && vigente(b, c) ? separar(b, c) : [b];
  });
}
