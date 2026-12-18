// =============================================================
// Catálogo: utilidades para interpretar y filtrar el JSON público
// de beneficios Qore según la configuración (categoría y niveles).
// =============================================================

import { CONFIG } from './config.js';

/** Convierte "Nivel 1,Nivel 2" en [1, 2]. */
export const parsearNiveles = (texto = '') =>
  [...String(texto).matchAll(/Nivel\s*(\d+)/gi)].map((m) => Number(m[1])).sort((a, b) => a - b);

/** Convierte "Arequipa,Cusco,Lima" en ["Arequipa", "Cusco", "Lima"]. */
export const parsearLista = (texto = '') =>
  String(texto).split(/[,;|]/).map((s) => s.trim()).filter(Boolean);

/**
 * Filtra el catálogo por las categorías y niveles configurados.
 * @param {object[]} catalogo
 * @returns {object[]}
 */
export function filtrarCatalogo(catalogo) {
  return catalogo.filter((b) => {
    const categoriaOk = parsearLista(b.categoria).some((c) => CONFIG.categorias.includes(c));
    const nivelOk = parsearNiveles(b.nivel).some((n) => CONFIG.niveles.includes(n));
    return categoriaOk && nivelOk;
  });
}
