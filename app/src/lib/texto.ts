/**
 * Normalización de texto para búsquedas: sin tildes, sin mayúsculas y con espacios simples.
 */

/** "Cevichería ÁGIL" → "cevicheria agil". */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Divide una consulta en términos normalizados (vacío si no hay nada que buscar). */
export function terminosDeBusqueda(consulta: string): string[] {
  const n = normalizar(consulta);
  return n ? n.split(' ') : [];
}
