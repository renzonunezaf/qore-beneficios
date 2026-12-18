/**
 * Tipos de data/enriquecido/cocinas.json: estilo de cocina de cada restaurante,
 * investigado en internet (no viene del BCP).
 */

export type Confianza = 'alta' | 'media' | 'baja';

export interface FuenteCocina {
  titulo: string;
  url: string;
}

export interface CocinaInvestigada {
  comercio: string;
  /** Ids de estilo (ver config/cocinas.ts); el primero es el principal. */
  estilos: string[];
  confianza: Confianza;
  /** Qué tipo de comida sirve, en pocas palabras. */
  descripcionBreve: string | null;
  fuentes: FuenteCocina[];
  notas: string | null;
  /** `false` si la investigación encontró que el comercio no es un restaurante (error del catálogo). */
  esRestaurante: boolean;
}

export interface DatosCocinas {
  generadoEn: string | null;
  metodo: string | null;
  /** Clave: nombre del comercio normalizado (lib/cocina.ts → claveRestaurante). */
  restaurantes: Record<string, CocinaInvestigada>;
}
