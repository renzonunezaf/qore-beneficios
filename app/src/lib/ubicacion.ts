/**
 * Ubicación de un beneficio para el listado: los distritos donde quedan sus locales de Lima
 * (según los locales investigados) y las demás ciudades del catálogo.
 *
 * El distrito se busca en la dirección de cada local, empezando por el final ("Av. X 123,
 * San Isidro") porque ahí suele ir el distrito; si la dirección no lo trae, en el nombre de la
 * sede ("San Isidro - Conquistadores"). Si no se reconoce, ese local no aporta distrito: no
 * se adivina.
 */
import { REGION } from '@/config/app';
import { DISTRITOS } from '@/config/distritos';
import { investigadoDe } from '@/lib/contactoInvestigado';
import type { Beneficio } from '@/types/beneficio';
import type { ContactoInvestigado, SedeInvestigada } from '@/types/contactos';

const normalizar = (t: string) =>
  t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

const escapar = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Patrones de búsqueda, del más largo al más corto ("san juan de miraflores" antes que "miraflores"). */
const PATRONES = DISTRITOS.flatMap((d) => d.buscar.map((b) => ({ nombre: d.nombre, b })))
  .sort((a, z) => z.b.length - a.b.length)
  .map(({ nombre, b }) => ({ nombre, re: new RegExp(`(^|[^a-z0-9])${escapar(b)}([^a-z0-9]|$)`) }));

/** Distrito mencionado en un texto (el primero que coincide, del patrón más largo al más corto). */
export function distritoEnTexto(texto: string): string | null {
  const t = normalizar(texto);
  return PATRONES.find((p) => p.re.test(t))?.nombre ?? null;
}

/** Distrito de una sede: dirección (del último tramo al primero) y luego nombre de la sede. */
export function distritoDeSede(sede: SedeInvestigada): string | null {
  const tramos = (sede.direccion ?? '').split(',').reverse();
  for (const tramo of tramos) {
    const d = distritoEnTexto(tramo);
    if (d) return d;
  }
  return sede.nombre ? distritoEnTexto(sede.nombre) : null;
}

/** Distritos únicos de los locales, en el orden en que aparecen. */
export function distritosDe(contacto: ContactoInvestigado | null): string[] {
  const vistos = new Set<string>();
  for (const s of contacto?.sedesLima ?? []) {
    const d = distritoDeSede(s);
    if (d) vistos.add(d);
  }
  return [...vistos];
}

export interface Ubicacion {
  /** Distritos de Lima donde hay locales (vacío si no se conocen). */
  distritos: string[];
  /** Ciudades del catálogo que no se reemplazaron por distritos. */
  ciudades: string[];
}

/**
 * Ubicación para mostrar: si hay distritos de Lima, reemplazan a "Lima"; las demás ciudades
 * se mantienen. Sin distritos conocidos, quedan las ciudades del catálogo tal cual.
 */
export function ubicacionDe(b: Beneficio, contacto = investigadoDe(b).contacto): Ubicacion {
  const ciudadLocal = REGION.ciudadPreferida;
  const distritos = b.ciudades.includes(ciudadLocal) ? distritosDe(contacto) : [];
  return {
    distritos,
    ciudades: distritos.length ? b.ciudades.filter((c) => c !== ciudadLocal) : [...b.ciudades],
  };
}

/** Texto corto: "San Isidro, Miraflores +3 · Cusco" y el texto completo para el título. */
export function textoUbicacion(u: Ubicacion, maxDistritos: number): { corto: string; completo: string } {
  const visibles = u.distritos.slice(0, maxDistritos);
  const resto = u.distritos.length - visibles.length;
  const distritos = visibles.length ? `${visibles.join(', ')}${resto > 0 ? ` +${resto}` : ''}` : '';
  const ciudades = u.ciudades.length ? `${u.ciudades.slice(0, 2).join(', ')}${u.ciudades.length > 2 ? ` +${u.ciudades.length - 2}` : ''}` : '';
  return {
    corto: [distritos, ciudades].filter(Boolean).join(' · '),
    completo: [u.distritos.join(', '), u.ciudades.join(', ')].filter(Boolean).join(' · '),
  };
}
