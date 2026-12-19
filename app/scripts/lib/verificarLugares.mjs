/**
 * Verificación de los locales mapeados en Google (funciones puras, con pruebas en
 * tests/verificarLugares.test.ts).
 *
 * El mapeo aceptaba cualquier resultado cuyo nombre se pareciera al comercio, y así entraron
 * negocios distintos con nombre parecido (p. ej. "Cafe de Lima 2", una cafetería de Barranco,
 * como local de Café de Lima). Al publicar, scripts/coordenadas.mjs pide a Google el nombre y
 * la dirección de cada local (solo en memoria: no se guardan) y se queda con los que pasan
 * estas reglas:
 *
 * 1. Si su dirección coincide con una sede investigada (calle y número) o con la dirección
 *    revisada a mano del restaurante (regla `aceptarDireccion`), es el restaurante.
 * 2. Si el restaurante tiene su lista de sedes de Lima completa y el local está en Lima pero
 *    no coincide con ninguna, se descarta (salvo que alguna sede no tenga número para
 *    compararla, como "Larcomar"; entonces decide el nombre).
 * 3. Si no, decide el nombre: el de Google debe contener el nombre completo del comercio (o
 *    uno de sus alias), sin otras palabras antes ni un número que el comercio no tiene; o ser
 *    el comienzo del nombre del comercio (p. ej. "Issei" para "ISSEI Cocina Nikkei").
 */

/** "Café  ÁGIL" → "cafe agil". */
export function normalizar(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Conectores que Google y el BCP escriben distinto ("&", "y", "and"). */
const CONECTORES = new Set(['y', 'and', 'e']);
/** Palabras que pueden ir antes del nombre del comercio en Google o en el BCP. */
const PREFIJOS = new Set(['restaurante', 'restaurant', 'rest']);
/** Palabras de una dirección que no identifican la calle. */
const GENERICAS_CALLE = new Set([
  'av', 'avenida', 'calle', 'ca', 'cal', 'jr', 'jiron', 'psje', 'pasaje', 'pje', 'prolongacion', 'prol',
  'ovalo', 'malecon', 'alameda', 'via', 'de', 'del', 'la', 'el', 'los', 'las', 'nro', 'num', 'no',
  'cc', 'centro', 'comercial', 'tienda', 'local', 'piso', 'int', 'interior', 'stand', 'urb', 'esq',
  'esquina', 'con', 'cdra', 'cuadra', 'lima', 'peru', 'mz', 'lt', 'lote', 'block', 'sn',
]);

/** Palabras de un nombre: sin tildes, sin apóstrofos ni signos y sin conectores. */
export function palabras(texto) {
  return normalizar(texto)
    .replace(/['’´`]/g, '')
    .replace(/[^a-z0-9ñ]+/g, ' ')
    .split(' ')
    .filter((p) => p && !CONECTORES.has(p));
}

const esNumero = (p) => /^\d+$/.test(p);

/**
 * Posición donde `aguja` aparece en `pajar` como palabras seguidas (comparando el texto sin
 * espacios, para que "La73" y "La 73" coincidan), o -1.
 */
function buscarVentana(pajar, aguja) {
  const objetivo = aguja.join('');
  if (!objetivo) return null;
  for (let i = 0; i < pajar.length; i++) {
    let junto = '';
    for (let j = i; j < pajar.length && junto.length < objetivo.length; j++) {
      junto += pajar[j];
      if (junto === objetivo) return { desde: i, hasta: j + 1 };
    }
  }
  return null;
}

/** ¿El nombre en Google es el del comercio (o uno de sus alias)? */
export function nombreCoincide(nombreGoogle, nombres) {
  const g = palabras(nombreGoogle);
  if (!g.length) return false;
  for (const nombre of nombres) {
    const w = palabras(nombre);
    if (!w.length) continue;
    // Google contiene el nombre completo: nada antes (salvo "Restaurante") y ningún número extra.
    const v = buscarVentana(g, w);
    if (v) {
      const antes = g.slice(0, v.desde);
      const despues = g.slice(v.hasta);
      const numerosExtra = despues.filter((p) => esNumero(p) && !w.includes(p));
      if (antes.every((p) => PREFIJOS.has(p)) && !numerosExtra.length) return true;
    }
    // Google usa solo el comienzo del nombre ("Issei" para "ISSEI Cocina Nikkei").
    const r = buscarVentana(w, g);
    if (r && g.join('').length >= 5 && w.slice(0, r.desde).every((p) => PREFIJOS.has(p))) return true;
  }
  return false;
}

/** Calle y número de una dirección investigada ("Av. Angamos Oeste 1003, Miraflores"). */
export function calleYNumero(direccion) {
  for (const tramo of normalizar(direccion).split(/[,;]/)) {
    const p = palabras(tramo);
    const numeros = p.filter((x) => esNumero(x) && x.length <= 5);
    const calle = p.filter((x) => !esNumero(x) && x.length >= 3 && !GENERICAS_CALLE.has(x));
    if (numeros.length && calle.length) return { numeros, calle };
  }
  return null;
}

/** ¿La dirección de Google es la de esta sede? (mismo número y alguna palabra de la calle) */
export function coincideSede(direccionGoogle, direccionSede) {
  const s = calleYNumero(direccionSede);
  if (!s) return false;
  const g = new Set(palabras(direccionGoogle));
  return s.numeros.some((n) => g.has(n)) && s.calle.some((c) => g.has(c));
}

const cumple = (patron, texto) => Boolean(patron && texto && new RegExp(patron, 'i').test(normalizar(texto)));

/** Nombres con que se compara: el del BCP, sin sus ciudades, y los alias revisados a mano. */
export function nombresDe(comercio, ciudades = [], alias = []) {
  const escapar = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const sinCiudades = ciudades
    .reduce((t, c) => t.replace(new RegExp(`\\s*\\b${escapar(c)}\\b`, 'gi'), ''), comercio)
    .trim();
  return [...new Set([comercio, sinCiudades, ...alias].filter(Boolean))];
}

/**
 * Veredicto de un local.
 * @param {{ nombre: string, direccion: string | null, estado: string | null, enLima: boolean }} lugar
 * @param {{ nombres: string[], sedes: string[], sedesCompletas: boolean, regla?: { aceptarDireccion?: string } }} restaurante
 * @returns {{ valido: boolean, motivo: 'sede' | 'direccion revisada' | 'nombre' | 'cerrado' | 'fuera de sus sedes' | 'otro nombre' }}
 */
export function verificarLugar(lugar, restaurante) {
  if (lugar.estado === 'CLOSED_PERMANENTLY') return { valido: false, motivo: 'cerrado' };
  const dir = lugar.direccion ?? '';
  if (cumple(restaurante.regla?.aceptarDireccion, dir)) return { valido: true, motivo: 'direccion revisada' };
  if (restaurante.sedes.some((s) => coincideSede(dir, s))) return { valido: true, motivo: 'sede' };
  const porNombre = nombreCoincide(lugar.nombre, restaurante.nombres);
  if (lugar.enLima && restaurante.sedes.length && restaurante.sedesCompletas) {
    // Con la lista completa, solo se salva por nombre si alguna sede no se puede comparar.
    const sinNumero = restaurante.sedes.some((s) => !calleYNumero(s));
    return porNombre && sinNumero ? { valido: true, motivo: 'nombre' } : { valido: false, motivo: 'fuera de sus sedes' };
  }
  return porNombre ? { valido: true, motivo: 'nombre' } : { valido: false, motivo: 'otro nombre' };
}
