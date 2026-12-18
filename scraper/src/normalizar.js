// =============================================================
// Normalización: combina el registro del catálogo con la ficha
// de detalle y deriva campos estructurados (descuento, tope,
// vigencia, modalidad salón/llevar/delivery, medios de pago...).
//
// Regla: los campos derivados son interpretaciones del texto;
// el texto original SIEMPRE se conserva en `condiciones` para
// poder verificar o corregir cualquier interpretación.
// =============================================================

import { CONFIG } from './config.js';
import { parsearNiveles, parsearLista } from './catalogo.js';
import { limpiar } from './detalle.js';

// ---------- Patrones reutilizables ----------
const RE = {
  porcentaje: /(\d+(?:[.,]\d+)?)\s*%/,
  soles: /S\/\.?\s*([\d.,]+)/i,
  rangoVigencia: /desde\s+(?:el\s+)?(\d{2})\/(\d{2})\/(\d{4})\s+(?:hasta|al)\s+(?:el\s+)?(\d{2})\/(\d{2})\/(\d{4})/i,
  usoUnico: /un\s+solo\s+uso|uso\s+[uú]nico/i,
  usoIlimitado: /uso\s+ilimitado/i,
  tope: /(?:descuento|dscto\.?)\s+m[aá]ximo\s+de\s+S\/\.?\s*([\d.,]+)\s*([^.]*)/i,
  fecha: /\b(\d{2})[./](\d{2})[./](\d{4})\b/g,
  feriados: /feriad|festiv|no\s+v[aá]lid|excepto|no\s+aplica/i,
  diasSemana: /\b(?:lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bados?|domingos?|fines?\s+de\s+semana)\b/i,
  horario: /\b\d{1,2}(?::\d{2})?\s*(?:a\.?\s?m\.?|p\.?\s?m\.?|hrs?\.?|horas)(?![a-z])|\bhorario\b/i,
  locales: /\blocal(?:es)?\b|\bsedes?\b|\bsucursal(?:es)?\b|\btiendas?\b|\baeropuerto\b|\bfood\s*court\b|\bpatio\s+de\s+comidas\b|\bmall\b|\bjockey\b|\blarcomar\b|\breal\s+plaza\b|\bplaza\s+norte\b|\bmega\s*plaza\b|\bopen\s+plaza\b/i,
  alcanceConsumo: /\bcarta\b|bebida|plato|men[uú]\b|combo|buffet|brunch|postre|licor|alcoh|vino|c[oó]ctel|entrada|piqueo|desayuno|almuerzo|cena|happy\s*hour|promoci[oó]n(?:es)?\s+vigentes|\bpizza|\bhamburguesa|\btorta|\bsushi|\bmakis?\b/i,
  reserva: /reserv/i,
  codigo: /c[oó]digo(?:\s+de\s+descuento)?\s*:?\s*["“]?([A-Z0-9]{4,})["”]?/,
  cuentaSueldo: /cuenta\s+sueldo/i,
  dni: /\bDNI\b/i,
  titular: /titular/i,
  noAcumulable: /no\s+acumulable/i,
  debito: /d[eé]bito/i,
  creditoBcp: /cr[eé]dito\s+del\s+BCP|d[eé]bito\s+o\s+cr[eé]dito|tarjetas?\s+de\s+cr[eé]dito\s+del\s+BCP/i,
  tarjetaQore: /tarjetas?\s+(?:de\s+cr[eé]dito\s+)?qore/i,
  puntosQore: /puntos\s+qore|canje\s+de\s+puntos/i,
  negacion: /\bno\b|\bexcepto\b|\bsalvo\b|\bexcluye\b|\bsin\s+incluir\b|\bni\b/i,
  exclusividad: /\bsolo\b|\bs[oó]lo\b|\b[uú]nicamente\b|\bexclusiv/i,
  // Frases sobre el costo del delivery (no indican si la modalidad aplica o no).
  recargoDelivery: /(?:recargo|costo|cargo|tarifa)\s+(?:de|por|del)\s+(?:el\s+)?delivery/gi,
  cortesia: /gratis|cortes[ií]a|\bfree\b/i,
  montoDescuento: /de\s+(?:dscto|descuento)/i,
  frecuencia: /(?:un|una|1)\s+(?:descuento|vez|uso|canje)\s+(?:al|por)\s+(?:d[ií]a|semana|mes|a[nñ]o)\b|por\s+(?:d[ií]a|semana|mes)\s+(?:por\s+)?(?:cliente|titular)\b|m[aá]ximo\s+\d+\s+(?:usos|canjes|veces)\b/i,
  porMesa: /(?:un|una|1)\s+(?:descuento|promoci[oó]n|cup[oó]n)\s+por\s+(?:mesa|cuenta|boleta|persona|cliente|tarjeta)\b/i,
  comensales: /comensales|personas|pax\b/i,
  contacto: /whats\s*app|tel[eé]fono|llamando|llamar|\b9\d{2}\s?\d{3}\s?\d{3}\b|\(01\)|@[\w.]+\.\w+|https?:\/\//i,
};

// Oraciones estándar del BCP que se repiten en casi todas las fichas.
// Se marcan como genéricas para que la app pueda mostrar solo las específicas.
const GENERICAS = [
  /^Aplica únicamente para clientes que cuenten con el descuento activo/i,
  /^El cliente deberá verificar su nivel/i,
  /^Descuento no acumulable ni válido con otras promociones/i,
  /^No acumulable ni válido con otras promociones/i,
  /^Indispensable presentar DNI/i,
  /^Beneficio no transferible/i,
  /^La tarjeta con la que se realice el pago/i,
  /^El BCP no se responsabiliza/i,
  /^Válido para (?:un solo uso|uso ilimitado|uso) desde/i,
  /^Válido para pagos con Tarjetas de Débito o Crédito del BCP\.?$/i,
  /^Imágenes referenciales/i,
  /^Para usar el beneficio el titular/i,
];

// Palabras clave de cada modalidad de consumo.
const MODALIDADES = {
  salon: /sal[oó]n|consumo\s+en\s+(?:el\s+)?(?:local|restaurante|tienda)|dine[\s-]?in|consumo\s+presencial/i,
  paraLlevar: /para\s+llevar|\b(?:y|o)\s+llevar\b|take\s*(?:away|out)|recojo\s+en\s+(?:tienda|local)|pick\s*up/i,
  delivery: /delivery|reparto\s+a\s+domicilio|a\s+domicilio|rappi|pedidos\s*ya|apps?\s+de\s+delivery/i,
};

/** Convierte "1.234,50" o "1,234.50" o "100" a número. */
function aNumero(t) {
  if (t == null) return null;
  let s = String(t).trim().replace(/\.$/, '');
  if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else s = s.replace(/,/g, '');
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Fecha dd/mm/aaaa -> "aaaa-mm-dd". */
const isoDe = (d, m, a) => `${a}-${m}-${d}`;

/**
 * Divide los bloques de texto en oraciones, sin duplicados.
 * Respeta abreviaturas frecuentes ("S/.", "Av.", "Jr.", "dcto.").
 */
export function aOraciones(bloques) {
  const vistas = new Set();
  const salida = [];
  for (const bloque of bloques) {
    const protegido = bloque
      .replace(/\b(Av|Jr|Ca|Calle|Urb|Mz|Lt|Sr|Sra|Nro|N°|dcto|Dcto|aprox|Ref|Psje|Prolong|Esq|Int|Dpto|Of|Km)\./g, '$1§')
      .replace(/S\/\./g, 'S/§')
      .replace(/(\d)\.(\d)/g, '$1§$2');
    const partes = protegido.split(/\s*\|\s*|(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¡¿0-9"“(])/);
    for (const p of partes) {
      const o = limpiar(p.replace(/§/g, '.'));
      if (!o) continue;
      const clave = o.toLowerCase().replace(/[.\s]+$/, '');
      if (vistas.has(clave)) continue;
      vistas.add(clave);
      salida.push(o);
    }
  }
  return salida;
}

/**
 * Interpreta el descuento:
 *  - porcentaje            "50% de dscto."
 *  - soles_de_descuento    "S/ 45.90 de dscto." (así lo redacta el BCP; ver condiciones)
 *  - precio_fijo_soles     "S/54.90", "2 x S/48"
 *  - cortesia              "Postre Gratis", "Descorche Gratis"
 */
function interpretarDescuento(texto) {
  const pct = texto.match(RE.porcentaje);
  if (pct) return { texto, tipo: 'porcentaje', valor: aNumero(pct[1]) };
  const sol = texto.match(RE.soles);
  if (sol) return { texto, tipo: RE.montoDescuento.test(texto) ? 'soles_de_descuento' : 'precio_fijo_soles', valor: aNumero(sol[1]) };
  if (RE.cortesia.test(texto)) return { texto, tipo: 'cortesia', valor: null };
  return { texto, tipo: 'otro', valor: null };
}

/** Interpreta la vigencia (rango de fechas y tipo de uso). */
function interpretarVigencia(textoEncabezado, oraciones, venceCatalogo) {
  const r = textoEncabezado.match(RE.rangoVigencia);
  const oracionVig = oraciones.find((o) => RE.rangoVigencia.test(o)) || '';
  const r2 = oracionVig.match(RE.rangoVigencia);
  const usoDe = (t) => (RE.usoUnico.test(t) ? 'unico' : RE.usoIlimitado.test(t) ? 'ilimitado' : null);
  const usoEncabezado = usoDe(textoEncabezado);
  const usoCondiciones = usoDe(oracionVig);
  return {
    texto: textoEncabezado,
    desde: r ? isoDe(r[1], r[2], r[3]) : r2 ? isoDe(r2[1], r2[2], r2[3]) : null,
    hasta: r ? isoDe(r[4], r[5], r[6]) : r2 ? isoDe(r2[4], r2[5], r2[6]) : null,
    venceSegunCatalogo: venceCatalogo ? String(venceCatalogo).slice(0, 10) : null,
    uso: usoEncabezado ?? usoCondiciones,
    usoSegunCondiciones: usoCondiciones,
    // Marca cuando el encabezado y las condiciones dicen cosas distintas (pasa en algunas fichas).
    inconsistenciaUso: Boolean(usoEncabezado && usoCondiciones && usoEncabezado !== usoCondiciones),
  };
}

/** Busca el tope de descuento en soles y su alcance (por mesa, por cuenta...). */
function interpretarTope(oraciones) {
  for (const o of oraciones) {
    const m = o.match(RE.tope);
    if (m) return { monto: aNumero(m[1]), alcance: limpiar(m[2]) || null, texto: o };
  }
  return { monto: null, alcance: null, texto: null };
}

/**
 * Determina si aplica en salón, para llevar y delivery.
 * true = el texto lo permite; false = el texto lo excluye; null = el texto no lo dice.
 */
function interpretarModalidad(oraciones) {
  const res = { salon: null, paraLlevar: null, delivery: null, texto: [] };
  const positivas = new Set();
  const negativas = new Set();
  let hayExclusividad = false;

  for (const original of oraciones) {
    // Se ignoran frases sobre el recargo del delivery: hablan del costo, no de si aplica.
    const o = original.replace(RE.recargoDelivery, '');
    const claves = Object.entries(MODALIDADES).filter(([, re]) => re.test(o)).map(([k]) => k);
    if (!claves.length) continue;
    res.texto.push(original);
    for (const k of claves) {
      // La negación cuenta si aparece antes de la palabra clave en la misma oración
      // (ignorando "no acumulable", que no se refiere a la modalidad).
      const antes = o.slice(0, o.search(MODALIDADES[k])).replace(/no\s+(?:es\s+)?acumulable/gi, '');
      if (RE.negacion.test(antes)) negativas.add(k);
      else {
        positivas.add(k);
        if (RE.exclusividad.test(antes)) hayExclusividad = true;
      }
    }
  }
  // Una mención positiva prevalece (p. ej. "delivery propio" sí, "apps de delivery" no).
  for (const k of Object.keys(MODALIDADES)) {
    if (positivas.has(k)) res[k] = true;
    else if (negativas.has(k)) res[k] = false;
    // "Solo / únicamente para consumo en salón": lo no mencionado queda excluido.
    else if (hayExclusividad) res[k] = false;
  }
  return res;
}

/** Fechas puntuales excluidas (feriados, festivos, días no válidos). */
function fechasExcluidas(oraciones) {
  const fechas = new Set();
  for (const o of oraciones) {
    if (!RE.feriados.test(o) || RE.rangoVigencia.test(o)) continue;
    for (const m of o.matchAll(RE.fecha)) fechas.add(isoDe(m[1], m[2], m[3]));
  }
  return [...fechas].sort();
}

/** Devuelve las oraciones que cumplen un patrón. */
const oracionesCon = (oraciones, re) => oraciones.filter((o) => re.test(o));

/** Normaliza un texto de descuento para compararlo. */
const normaDesc = (t = '') => t.toLowerCase().replace(/\s+/g, '');

/**
 * Alertas de calidad de datos detectadas en lo que publica el BCP.
 * @param {object} r registro ya construido
 * @param {string} fechaReferencia "aaaa-mm-dd" para evaluar vencimiento
 */
function detectarAlertas(r, fechaReferencia) {
  const a = [];
  const v = r.vigencia;
  if (!r.fichaPublicada) a.push('Ficha no publicada por el BCP (enlace 404): solo hay datos del catálogo.');
  if (v.desde && v.hasta && v.hasta < v.desde) a.push(`La ficha dice que vence (${v.hasta}) antes de empezar (${v.desde}); el catálogo indica ${v.venceSegunCatalogo}.`);
  if (v.hastaEfectiva && v.hastaEfectiva < fechaReferencia) a.push(`Vencido el ${v.hastaEfectiva}, aunque sigue en el catálogo.`);
  if (r.descuento.textoFicha && normaDesc(r.descuento.textoFicha) !== normaDesc(r.descuento.texto)) a.push(`Descuento distinto: el catálogo dice "${r.descuento.texto}" y la ficha dice "${r.descuento.textoFicha}" (varios registros comparten esta ficha).`);
  if (v.inconsistenciaUso) a.push(`Uso contradictorio: el encabezado dice "${v.uso}" y las condiciones dicen "${v.usoSegunCondiciones}".`);
  return a;
}

/**
 * Construye el registro final de un beneficio.
 * @param {object} cat registro del catálogo
 * @param {object} ficha resultado de leerFicha
 */
export function construirRegistro(cat, ficha, fechaReferencia) {
  const condiciones = aOraciones(ficha?.ok ? ficha.recomendaciones : []);
  const todoTexto = condiciones.join(' ');
  const niveles = parsearNiveles(cat.nivel);
  // El descuento sale del catálogo (cada registro es una variante por nivel); la ficha puede ser compartida.
  const descuentoTexto = limpiar(cat.porcentaje) || ficha?.descuentoTexto || '';
  const vigenciaTexto = ficha?.vigenciaTexto || limpiar(cat.vigenciadescripcion);
  const exclusivoCatalogo = limpiar(cat.exclusivo);
  const cuentaSueldoTexto = oracionesCon(condiciones, RE.cuentaSueldo);
  // Exclusivo de Cuenta Sueldo: lo marca el catálogo o una oración que restringe ("solo", "exclusivo") a Cuenta Sueldo.
  const exclusivoSueldoTexto = cuentaSueldoTexto.filter((o) => RE.exclusividad.test(o));
  const hayTexto = condiciones.length > 0;
  // Sin condiciones publicadas no se puede afirmar nada: los indicadores quedan en null.
  const siHay = (v) => (hayTexto ? v : null);
  const textoPago = oracionesCon(condiciones, /tarjeta|puntos|pagos?\s+con|pagando/i);
  const siHayPago = (v) => (textoPago.length ? v : null);
  const vigencia = interpretarVigencia(vigenciaTexto, condiciones, cat.vigenciafecha);
  // Fecha de fin a usar: la de la ficha, salvo que sea imposible (antes del inicio); entonces la del catálogo.
  vigencia.hastaEfectiva = vigencia.hasta && vigencia.desde && vigencia.hasta < vigencia.desde
    ? vigencia.venceSegunCatalogo : vigencia.hasta || vigencia.venceSegunCatalogo;
  vigencia.vigente = vigencia.hastaEfectiva ? vigencia.hastaEfectiva >= fechaReferencia : null;

  const registro = {
    id: cat.id,
    slug: String(cat.enlacebox || '').split('/').filter(Boolean).pop() || null,
    comercio: ficha?.ok ? ficha.comercio : limpiar(cat.nombre),
    categoria: parsearLista(cat.categoria),
    tipoBeneficio: limpiar(cat.tipobeneficio) || null,
    niveles,
    nivelesEnAlcance: niveles.filter((n) => CONFIG.niveles.includes(n)),
    ciudades: parsearLista(cat.ubicacion),

    descuento: { ...interpretarDescuento(descuentoTexto), textoFicha: ficha?.ok ? ficha.descuentoTexto || null : null },
    tope: interpretarTope(condiciones),
    vigencia,
    modalidad: interpretarModalidad(condiciones),

    exclusividad: {
      segunCatalogo: exclusivoCatalogo && exclusivoCatalogo !== 'Ninguno' ? exclusivoCatalogo : null,
      etiquetaFicha: ficha?.etiquetaExclusivo || null,
      // true solo si el beneficio está restringido a clientes con Cuenta Sueldo.
      cuentaSueldo: /sueldo/i.test(exclusivoCatalogo) || exclusivoSueldoTexto.length > 0,
      // Oraciones que mencionan la Cuenta Sueldo (p. ej. "el titular de la Cuenta Sueldo deberá estar presente").
      mencionaCuentaSueldo: cuentaSueldoTexto,
    },

    medioPago: {
      debitoBcp: siHayPago(RE.debito.test(todoTexto)),
      creditoBcp: siHayPago(RE.creditoBcp.test(todoTexto)),
      soloTarjetasQore: siHayPago(RE.tarjetaQore.test(todoTexto) && !RE.debito.test(todoTexto)),
      puntosQore: siHayPago(RE.puntosQore.test(todoTexto)),
      texto: textoPago,
    },

    requisitos: {
      dniFisico: siHay(RE.dni.test(todoTexto)),
      titularPresente: siHay(RE.titular.test(todoTexto)),
      noAcumulable: siHay(RE.noAcumulable.test(todoTexto)),
    },

    restricciones: {
      fechasExcluidas: fechasExcluidas(condiciones),
      diasYHorarios: oracionesCon(condiciones, new RegExp(`${RE.diasSemana.source}|${RE.horario.source}`, 'i')),
      locales: oracionesCon(condiciones, RE.locales),
      alcanceConsumo: oracionesCon(condiciones, RE.alcanceConsumo),
      reserva: oracionesCon(condiciones, RE.reserva),
      frecuencia: oracionesCon(condiciones, RE.frecuencia),
      limitePorMesa: oracionesCon(condiciones, RE.porMesa),
      comensales: oracionesCon(condiciones, RE.comensales),
    },

    // Oraciones con teléfonos, WhatsApp, correos o enlaces (reservas, pedidos de delivery, códigos).
    contacto: oracionesCon(condiciones, RE.contacto),

    codigoDescuento: (todoTexto.match(RE.codigo) || [])[1] || null,

    // Las fichas públicas del BCP no publican direcciones de locales; solo las ciudades.
    direcciones: null,

    descripcion: ficha?.ok ? ficha.consideraciones.join(' ') || null : null,
    condiciones,
    condicionesEspecificas: condiciones.filter((o) => !GENERICAS.some((re) => re.test(o))),

    urlFicha: ficha?.url || CONFIG.urlBase + cat.enlacebox,
    urlImagen: cat.imagenbox ? CONFIG.urlBase + cat.imagenbox : null,
    fichaPublicada: Boolean(ficha?.ok),
    notaFicha: ficha?.ok ? null : ficha?.error || 'Sin ficha',
  };
  registro.alertas = detectarAlertas(registro, fechaReferencia);
  return registro;
}
