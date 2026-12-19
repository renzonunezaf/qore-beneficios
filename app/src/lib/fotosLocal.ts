/**
 * Fotos del local, de dos orígenes, clasificadas en exterior, interior, plato y bebida:
 *  - Elegidas (data/enriquecido/fotos-elegidas.json): las mejores tomas seleccionadas a mano,
 *    optimizadas en public/ por `npm run fotos:elegidas`. Van primero.
 *  - Oficiales (data/enriquecido/fotos.json): imágenes del sitio del restaurante, enlazadas.
 * Lo que no tenga la forma esperada se descarta.
 */
import crudo from '@datos-fotos';
import crudoElegidas from '@datos-fotos-elegidas';
import { claveRestaurante } from '@/lib/cocina';
import type { Beneficio } from '@/types/beneficio';

export type TipoFoto = 'exterior' | 'interior' | 'plato' | 'bebida';
export const TIPOS_FOTO: readonly TipoFoto[] = ['exterior', 'interior', 'plato', 'bebida'];

export interface FotoLocal {
  url: string;
  tipo: TipoFoto;
  descripcion: string | null;
  origen: 'elegida' | 'oficial';
  /** Página del sitio oficial donde aparece la foto (solo las oficiales). */
  pagina: string | null;
  sede: string | null;
}

export interface FotosRestaurante {
  /** Sitio oficial de donde vienen las fotos oficiales (`null` si solo hay elegidas). */
  sitioWeb: string | null;
  fotos: FotoLocal[];
}

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const https = (v: unknown): string | null => (typeof v === 'string' && /^https:\/\//i.test(v) ? v : null);
const texto = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v : null);
const tipoDe = (v: unknown): TipoFoto | undefined => TIPOS_FOTO.find((t) => t === v);

export function validarFotos(v: unknown): Record<string, FotosRestaurante> {
  if (!esObjeto(v) || !esObjeto(v.restaurantes)) return {};
  const salida: Record<string, FotosRestaurante> = {};
  for (const [clave, r] of Object.entries(v.restaurantes)) {
    if (!esObjeto(r)) continue;
    const sitioWeb = https(r.sitioWeb);
    if (!sitioWeb) continue;
    const fotos = (Array.isArray(r.fotos) ? r.fotos : []).flatMap((f): FotoLocal[] => {
      if (!esObjeto(f)) return [];
      const url = https(f.url);
      const tipo = tipoDe(f.tipo);
      if (!url || !tipo) return [];
      return [
        { url, tipo, descripcion: texto(f.descripcion), origen: 'oficial', pagina: https(f.pagina) ?? sitioWeb, sede: texto(f.sede) },
      ];
    });
    if (fotos.length) salida[clave] = { sitioWeb, fotos };
  }
  return salida;
}

/** Ruta de una foto elegida dentro de public/ ("fotos-elegidas/chifa-lung-fung/01.webp"). */
const RUTA_ELEGIDA = /^[a-z0-9-]+\/[a-z0-9-]+\/\d+\.webp$/;

/**
 * Fotos elegidas: solo las que ya tienen `ruta` (las preparó `npm run fotos:elegidas`).
 * @param base prefijo de la app publicada (import.meta.env.BASE_URL)
 */
export function validarFotosElegidas(v: unknown, base: string): Record<string, FotoLocal[]> {
  if (!esObjeto(v) || !esObjeto(v.restaurantes)) return {};
  const salida: Record<string, FotoLocal[]> = {};
  for (const [clave, r] of Object.entries(v.restaurantes)) {
    if (!esObjeto(r) || !Array.isArray(r.fotos)) continue;
    const fotos = r.fotos.flatMap((f): FotoLocal[] => {
      if (!esObjeto(f) || typeof f.ruta !== 'string' || !RUTA_ELEGIDA.test(f.ruta)) return [];
      const tipo = tipoDe(f.tipo);
      if (!tipo) return [];
      return [{ url: `${base}${f.ruta}`, tipo, descripcion: texto(f.descripcion), origen: 'elegida', pagina: null, sede: texto(f.sede) }];
    });
    if (fotos.length) salida[clave] = fotos;
  }
  return salida;
}

const OFICIALES = validarFotos(crudo);
const ELEGIDAS = validarFotosElegidas(crudoElegidas, import.meta.env.BASE_URL);

/** Fotos del local de un beneficio: primero las elegidas, luego las oficiales (`null` si no hay). */
export function fotosDe(b: Beneficio, oficiales = OFICIALES, elegidas = ELEGIDAS): FotosRestaurante | null {
  const clave = claveRestaurante(b);
  const propias = elegidas[clave] ?? [];
  const deSitio = oficiales[clave];
  const fotos = [...propias, ...(deSitio?.fotos ?? [])];
  return fotos.length ? { sitioWeb: deSitio?.sitioWeb ?? null, fotos } : null;
}
