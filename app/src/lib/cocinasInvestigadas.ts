/**
 * Carga y validación de data/enriquecido/cocinas.json (estilos investigados).
 * Las entradas con formato inesperado se descartan; la app sigue funcionando con la
 * sugerencia por palabras clave para esos restaurantes.
 */
import crudo from '@datos-cocinas';
import type { CocinaInvestigada, Confianza, DatosCocinas } from '@/types/cocinas';

const CONFIANZAS: readonly Confianza[] = ['alta', 'media', 'baja'];

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function validarEntrada(v: unknown): CocinaInvestigada | null {
  if (!esObjeto(v)) return null;
  const estilos = Array.isArray(v.estilos) ? v.estilos.filter((e): e is string => typeof e === 'string') : [];
  const esRestaurante = v.esRestaurante !== false;
  // Sin estilos solo es válido cuando se determinó que no es un restaurante.
  if ((esRestaurante && !estilos.length) || typeof v.comercio !== 'string') return null;
  const fuentes = Array.isArray(v.fuentes)
    ? v.fuentes.flatMap((f) =>
        esObjeto(f) && typeof f.url === 'string' && /^https?:\/\//.test(f.url)
          ? [{ titulo: typeof f.titulo === 'string' ? f.titulo : f.url, url: f.url }]
          : [],
      )
    : [];
  return {
    comercio: v.comercio,
    estilos,
    confianza: CONFIANZAS.includes(v.confianza as Confianza) ? (v.confianza as Confianza) : 'baja',
    descripcionBreve: typeof v.descripcionBreve === 'string' ? v.descripcionBreve : null,
    fuentes,
    notas: typeof v.notas === 'string' ? v.notas : null,
    esRestaurante,
  };
}

export function validarCocinas(v: unknown): DatosCocinas {
  if (!esObjeto(v) || !esObjeto(v.restaurantes)) return { generadoEn: null, metodo: null, restaurantes: {} };
  const restaurantes: Record<string, CocinaInvestigada> = {};
  for (const [clave, entrada] of Object.entries(v.restaurantes)) {
    const valida = validarEntrada(entrada);
    if (valida) restaurantes[clave] = valida;
  }
  return {
    generadoEn: typeof v.generadoEn === 'string' ? v.generadoEn : null,
    metodo: typeof v.metodo === 'string' ? v.metodo : null,
    restaurantes,
  };
}

/** Estilos investigados disponibles en la app. */
export const COCINAS_INVESTIGADAS: DatosCocinas = validarCocinas(crudo);
