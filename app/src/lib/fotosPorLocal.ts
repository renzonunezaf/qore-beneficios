/**
 * Todas las fotos de cada local (data/enriquecido/fotos-locales.json), publicadas en Cloud
 * Storage. El índice guarda por restaurante: la carpeta del bucket, cuántas fotos tiene cada
 * local, el nombre del local y su mejor foto de exterior e interior. "Local N" es el N-ésimo
 * place_id del restaurante en lugares.json. Lo que no tenga la forma esperada se descarta.
 */
import crudo from '@datos-fotos-locales';
import { FOTOS_POR_LOCAL } from '@/config/fotosPorLocal';
import { claveRestaurante } from '@/lib/cocina';
import type { Beneficio } from '@/types/beneficio';

export interface FotoDeLocal {
  url: string;
  miniatura: string;
  /** Si es la mejor foto de exterior o interior del local (va primero). */
  portada: 'exterior' | 'interior' | null;
}

export interface FotosDeLocal {
  /** Número del local (1 = primer place_id del restaurante). */
  numero: number;
  nombre: string | null;
  fotos: FotoDeLocal[];
}

interface Restaurante {
  carpeta: string;
  locales: Record<string, number>;
  nombres: Record<string, string>;
  portadas: Record<string, { exterior?: string; interior?: string }>;
}

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const CARPETA = /^[a-z0-9-]+$/;
const RUTA = /^\d+\/\d{3}\.webp$/;

export function validarFotosPorLocal(v: unknown): Record<string, Restaurante> {
  if (!esObjeto(v) || !esObjeto(v.restaurantes)) return {};
  const salida: Record<string, Restaurante> = {};
  for (const [clave, r] of Object.entries(v.restaurantes)) {
    if (!esObjeto(r) || typeof r.carpeta !== 'string' || !CARPETA.test(r.carpeta) || !esObjeto(r.locales)) continue;
    const locales: Record<string, number> = {};
    for (const [n, c] of Object.entries(r.locales)) {
      if (/^\d+$/.test(n) && Number.isInteger(c) && (c as number) > 0) locales[n] = c as number;
    }
    if (!Object.keys(locales).length) continue;
    const nombres: Record<string, string> = {};
    if (esObjeto(r.nombres)) {
      for (const [n, t] of Object.entries(r.nombres)) if (typeof t === 'string' && t.trim()) nombres[n] = t.trim();
    }
    const portadas: Restaurante['portadas'] = {};
    if (esObjeto(r.portadas)) {
      for (const [n, p] of Object.entries(r.portadas)) {
        if (!esObjeto(p)) continue;
        const e = typeof p.exterior === 'string' && RUTA.test(p.exterior) ? p.exterior : undefined;
        const i = typeof p.interior === 'string' && RUTA.test(p.interior) ? p.interior : undefined;
        if (e || i) portadas[n] = { exterior: e, interior: i };
      }
    }
    salida[clave] = { carpeta: r.carpeta, locales, nombres, portadas };
  }
  return salida;
}

const INDICE = validarFotosPorLocal(crudo);

/**
 * Fotos de un local (`numero` empieza en 1), con su exterior e interior primero.
 * `null` si ese local no tiene fotos publicadas.
 */
export function fotosDeLocal(
  b: Beneficio,
  numero: number,
  indice = INDICE,
  base: string = FOTOS_POR_LOCAL.base,
): FotosDeLocal | null {
  const r = indice[claveRestaurante(b)];
  const cantidad = r?.locales[String(numero)];
  if (!r || !cantidad) return null;
  const portadas = r.portadas[String(numero)] ?? {};
  const orden: { ruta: string; portada: FotoDeLocal['portada'] }[] = [];
  for (const t of ['exterior', 'interior'] as const) {
    const ruta = portadas[t];
    if (ruta) orden.push({ ruta, portada: t });
  }
  const usadas = new Set(orden.map((o) => o.ruta));
  for (let i = 1; i <= cantidad; i++) {
    const ruta = `${numero}/${String(i).padStart(3, '0')}.webp`;
    if (!usadas.has(ruta)) orden.push({ ruta, portada: null });
  }
  return {
    numero,
    nombre: r.nombres[String(numero)] ?? null,
    fotos: orden.map(({ ruta, portada }) => {
      const [n, archivo] = ruta.split('/');
      return { url: `${base}/${r.carpeta}/${ruta}`, miniatura: `${base}/${r.carpeta}/${n}/m/${archivo}`, portada };
    }),
  };
}

/** Todos los locales con fotos de un restaurante, en orden. */
export function localesConFotos(b: Beneficio, indice = INDICE, base: string = FOTOS_POR_LOCAL.base): FotosDeLocal[] {
  const r = indice[claveRestaurante(b)];
  if (!r) return [];
  return Object.keys(r.locales)
    .map(Number)
    .sort((a, z) => a - z)
    .flatMap((n) => fotosDeLocal(b, n, indice, base) ?? []);
}
