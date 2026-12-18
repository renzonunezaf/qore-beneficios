/**
 * ¿El beneficio vale en una fecha concreta?
 *
 * Usa solo lo que el dataset trae:
 * - `restricciones.fechasExcluidas` (fechas puntuales, ya estructuradas por el procesador),
 * - el rango de vigencia,
 * - las oraciones de `restricciones.diasYHorarios`, de las que se reconocen patrones simples
 *   ("de lunes a viernes", "únicamente los martes", "no válido domingos").
 * Lo que no se puede interpretar con seguridad se marca "revisar" y se muestra el texto original.
 * Nunca se oculta un beneficio por una interpretación dudosa.
 */
import { DIAS_SEMANA, NOMBRES_DIAS, TEXTOS_DIA } from '@/config/dias';
import type { Beneficio, FechaISO } from '@/types/beneficio';
import { normalizar } from './texto';

export type EstadoDia =
  /** La ficha está publicada y no restringe días. */
  | 'aplica'
  /** Vale ese día de la semana, pero con horario acotado. */
  | 'horario'
  /** Hay restricciones de días que no se pudieron interpretar con seguridad. */
  | 'revisar'
  /** Sin ficha publicada: no se sabe. */
  | 'noIndica'
  /** No vale ese día. */
  | 'excluida';

export interface EvaluacionDia {
  estado: EstadoDia;
  /** Motivos legibles (explicación de la app). */
  motivos: string[];
  /** Oraciones originales de las condiciones que respaldan el resultado. */
  textos: string[];
}

const NOMBRE = `(${DIAS_SEMANA.join('|')})`;
const RE_RANGO = new RegExp(`de ${NOMBRE} a ${NOMBRE}`, 'g');
const RE_UNICO = new RegExp(`(?:unicamente|solo|exclusivamente) (?:los |el )?(?:dias )?${NOMBRE}`, 'g');
const RE_EXCLUIDO = new RegExp(`no (?:es )?valid[oa] (?:los |el )?(?:dias )?${NOMBRE}`, 'g');
const RE_DIA = new RegExp(NOMBRE, 'g');
const RE_NEGACION = /\bno (?:es )?valid[oa]\b|\bno aplica\b/;
const RE_AFIRMA = /valid|dcto|descuento|promocion|aplica/;
const RE_HORA = /\d{1,2}(?::\d{2})?\s*(?:am|pm|hrs?|horas)\b|a partir de las?\s*\d/;
const RE_FECHA_EN_TEXTO = /\d{1,2}[./-]\d{1,2}[./-]\d{2,4}/;
const RE_NO_FERIADOS =/no (?:es )?valid[oa][^.]*feriad|feriados? no (?:es |son )?valid/;

const indiceDia = (nombre: string) => DIAS_SEMANA.indexOf(nombre as (typeof DIAS_SEMANA)[number]);

/** Días (0-6) de un rango "de lunes a viernes"; admite rangos que cruzan el domingo. */
function diasDeRango(desde: number, hasta: number): number[] {
  const dias: number[] = [];
  for (let d = desde; ; d = (d + 1) % 7) {
    dias.push(d);
    if (d === hasta || dias.length > 7) break;
  }
  return dias;
}

/** Día de la semana (0 = domingo) de una fecha ISO. */
export function diaDeSemana(fecha: FechaISO): number {
  const [a, m, d] = fecha.split('-').map(Number);
  return new Date(Date.UTC(a ?? 0, (m ?? 1) - 1, d ?? 1)).getUTCDay();
}

interface Interpretacion {
  /** Días permitidos según las oraciones afirmativas (null = no se reconoció ninguno). */
  permitidos: Set<number> | null;
  excluidos: Set<number>;
  conHorario: boolean;
  /** Hay oraciones de días que no se pudieron interpretar. */
  dudosas: boolean;
}

/** Interpreta las oraciones de días y horarios de un beneficio. */
export function interpretarDias(oraciones: readonly string[]): Interpretacion {
  let permitidos: Set<number> | null = null;
  const excluidos = new Set<number>();
  let conHorario = false;
  let dudosas = false;

  for (const original of oraciones) {
    const o = normalizar(original);
    const tieneDia = RE_DIA.test(o);
    RE_DIA.lastIndex = 0;
    if (RE_HORA.test(o)) conHorario = true;
    if (!tieneDia) continue;

    let reconocida = false;
    for (const m of o.matchAll(RE_EXCLUIDO)) {
      excluidos.add(indiceDia(m[1]!));
      reconocida = true;
    }

    // Rangos y "únicamente los X" solo cuentan en oraciones afirmativas sobre el beneficio;
    // en listas de exclusiones ("no es válido para la carta de lunes a viernes") se ignoran.
    if (!RE_NEGACION.test(o) && RE_AFIRMA.test(o)) {
      const dias = new Set<number>();
      for (const m of o.matchAll(RE_RANGO)) diasDeRango(indiceDia(m[1]!), indiceDia(m[2]!)).forEach((d) => dias.add(d));
      for (const m of o.matchAll(RE_UNICO)) dias.add(indiceDia(m[1]!));
      if (dias.size) {
        // Si varias oraciones acotan días, valen solo los días comunes a todas.
        const previos: Set<number> | null = permitidos;
        permitidos = previos ? new Set([...previos].filter((d: number) => dias.has(d))) : dias;
        reconocida = true;
      }
    }

    if (!reconocida) dudosas = true;
  }
  return { permitidos, excluidos, conHorario, dudosas };
}

/** Evalúa si el beneficio vale en `fecha`. */
export function evaluarDia(b: Beneficio, fecha: FechaISO): EvaluacionDia {
  const textosDias = b.restricciones.diasYHorarios;
  const { desde, hastaEfectiva } = b.vigencia;

  if (b.restricciones.fechasExcluidas.includes(fecha)) {
    return { estado: 'excluida', motivos: [TEXTOS_DIA.motivos.fechaExcluida], textos: [] };
  }
  if ((hastaEfectiva && fecha > hastaEfectiva) || (desde && fecha < desde)) {
    return { estado: 'excluida', motivos: [TEXTOS_DIA.motivos.fueraDeVigencia], textos: [] };
  }
  if (!b.fichaPublicada) return { estado: 'noIndica', motivos: [], textos: [] };

  const dia = diaDeSemana(fecha);
  const nombreDia = NOMBRES_DIAS[dia]!;
  const { permitidos, excluidos, conHorario, dudosas } = interpretarDias(textosDias);

  if (excluidos.has(dia) || (permitidos && !permitidos.has(dia))) {
    return { estado: 'excluida', motivos: [TEXTOS_DIA.motivos.diaNoValido(nombreDia)], textos: textosDias };
  }

  // Avisos de feriados sin fechas concretas: no se sabe qué días son, hay que revisar.
  // Si la oración trae fechas, ya están en `fechasExcluidas` y se evaluaron arriba.
  const feriados = b.condiciones.filter((c) => RE_NO_FERIADOS.test(normalizar(c)) && !RE_FECHA_EN_TEXTO.test(c));
  const motivos = feriados.length ? [TEXTOS_DIA.motivos.feriados] : [];
  const textos = [...textosDias, ...feriados];

  if (dudosas || feriados.length) return { estado: 'revisar', motivos, textos };
  if (conHorario) return { estado: 'horario', motivos, textos };
  return { estado: 'aplica', motivos, textos };
}
