/**
 * Fotos del local (data/enriquecido/fotos.json): imágenes del sitio oficial de cada
 * restaurante, clasificadas en exterior, interior y plato. Se muestran enlazadas.
 * Solo se aceptan URLs https; lo que no tenga la forma esperada se descarta.
 */
import crudo from '@datos-fotos';
import { claveRestaurante } from '@/lib/cocina';
import type { Beneficio } from '@/types/beneficio';

export type TipoFoto = 'exterior' | 'interior' | 'plato';
export const TIPOS_FOTO: readonly TipoFoto[] = ['exterior', 'interior', 'plato'];

export interface FotoLocal {
  url: string;
  tipo: TipoFoto;
  descripcion: string | null;
  /** Página del sitio oficial donde aparece la foto. */
  pagina: string;
  sede: string | null;
}

export interface FotosRestaurante {
  sitioWeb: string;
  fotos: FotoLocal[];
}

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const https = (v: unknown): string | null => (typeof v === 'string' && /^https:\/\//i.test(v) ? v : null);
const texto = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v : null);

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
      const tipo = TIPOS_FOTO.find((t) => t === f.tipo);
      if (!url || !tipo) return [];
      return [{ url, tipo, descripcion: texto(f.descripcion), pagina: https(f.pagina) ?? sitioWeb, sede: texto(f.sede) }];
    });
    if (fotos.length) salida[clave] = { sitioWeb, fotos };
  }
  return salida;
}

const FOTOS = validarFotos(crudo);

/** Fotos del local de un beneficio (`null` si no hay). */
export const fotosDe = (b: Beneficio, fotos = FOTOS): FotosRestaurante | null => fotos[claveRestaurante(b)] ?? null;
