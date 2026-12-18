// =============================================================
// Exportación: escribe el dataset en JSON (estructura completa)
// y en CSV plano (una fila por beneficio, listas unidas con " | ").
// =============================================================

import fs from 'node:fs/promises';
import path from 'node:path';
import { CONFIG } from './config.js';

const SEP_LISTA = ' | ';

/** Une listas en texto y deja los escalares tal cual. */
const plano = (v) => (Array.isArray(v) ? v.join(SEP_LISTA) : v ?? '');

/** Escapa un valor para CSV (RFC 4180). */
const celda = (v) => {
  const s = String(plano(v));
  return /[",\r\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Booleano tri-estado a texto legible para la hoja. */
const tri = (b) => (b === true ? 'Sí' : b === false ? 'No' : 'No indica');

// Definición de columnas del CSV: [encabezado, función que obtiene el valor].
const COLUMNAS = [
  ['id', (r) => r.id],
  ['comercio', (r) => r.comercio],
  ['ficha_publicada', (r) => (r.fichaPublicada ? 'Sí' : 'No')],
  ['niveles', (r) => r.niveles.join(',')],
  ['ciudades', (r) => r.ciudades],
  ['descuento_texto', (r) => r.descuento.texto],
  ['descuento_tipo', (r) => r.descuento.tipo],
  ['descuento_valor', (r) => r.descuento.valor],
  ['descuento_segun_ficha', (r) => r.descuento.textoFicha],
  ['tope_soles', (r) => r.tope.monto],
  ['tope_alcance', (r) => r.tope.alcance],
  ['vigencia_desde', (r) => r.vigencia.desde],
  ['vigencia_hasta', (r) => r.vigencia.hasta],
  ['vigencia_hasta_efectiva', (r) => r.vigencia.hastaEfectiva],
  ['vigente', (r) => tri(r.vigencia.vigente)],
  ['uso', (r) => r.vigencia.uso],
  ['uso_segun_condiciones', (r) => r.vigencia.usoSegunCondiciones],
  ['salon', (r) => tri(r.modalidad.salon)],
  ['para_llevar', (r) => tri(r.modalidad.paraLlevar)],
  ['delivery', (r) => tri(r.modalidad.delivery)],
  ['exclusivo_cuenta_sueldo', (r) => (r.exclusividad.cuentaSueldo ? 'Sí' : 'No')],
  ['exclusividad_catalogo', (r) => r.exclusividad.segunCatalogo],
  ['menciona_cuenta_sueldo', (r) => r.exclusividad.mencionaCuentaSueldo],
  ['pago_debito_bcp', (r) => tri(r.medioPago.debitoBcp)],
  ['pago_credito_bcp', (r) => tri(r.medioPago.creditoBcp)],
  ['solo_tarjetas_qore', (r) => tri(r.medioPago.soloTarjetasQore)],
  ['puntos_qore', (r) => tri(r.medioPago.puntosQore)],
  ['dni_fisico', (r) => tri(r.requisitos.dniFisico)],
  ['fechas_excluidas', (r) => r.restricciones.fechasExcluidas],
  ['dias_y_horarios', (r) => r.restricciones.diasYHorarios],
  ['restricciones_locales', (r) => r.restricciones.locales],
  ['alcance_consumo', (r) => r.restricciones.alcanceConsumo],
  ['reserva', (r) => r.restricciones.reserva],
  ['frecuencia', (r) => r.restricciones.frecuencia],
  ['limite_por_mesa', (r) => r.restricciones.limitePorMesa],
  ['comensales', (r) => r.restricciones.comensales],
  ['contacto', (r) => r.contacto],
  ['codigo_descuento', (r) => r.codigoDescuento],
  ['descripcion', (r) => r.descripcion],
  ['condiciones_especificas', (r) => r.condicionesEspecificas],
  ['condiciones_completas', (r) => r.condiciones],
  ['alertas', (r) => r.alertas],
  ['nota_ficha', (r) => r.notaFicha],
  ['url_ficha', (r) => r.urlFicha],
];

/**
 * Escribe el JSON (con metadatos) y el CSV.
 * @param {object[]} registros
 * @param {object} meta metadatos de la extracción
 * @returns {Promise<{json: string, csv: string}>} rutas escritas
 */
export async function exportar(registros, meta) {
  const rutaJson = path.join(CONFIG.carpetaDatos, CONFIG.archivoJson);
  const rutaCsv = path.join(CONFIG.carpetaDatos, CONFIG.archivoCsv);

  await fs.writeFile(rutaJson, JSON.stringify({ meta, beneficios: registros }, null, 2), 'utf8');

  const filas = [COLUMNAS.map(([h]) => h).join(',')];
  for (const r of registros) filas.push(COLUMNAS.map(([, f]) => celda(f(r))).join(','));
  // BOM UTF-8 para que Excel muestre bien tildes y la ñ.
  await fs.writeFile(rutaCsv, '\uFEFF' + filas.join('\r\n'), 'utf8');

  return { json: rutaJson, csv: rutaCsv };
}
