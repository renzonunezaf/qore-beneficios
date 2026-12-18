/**
 * Validación y normalización de lo que investigan los agentes (carta, sitio, teléfonos,
 * correo, redes, reservas y sedes). Funciones puras: las usa scripts/contactos-unir.mjs
 * y las prueba tests/validarContactos.test.mjs.
 *
 * Criterio: ante la duda, se descarta el dato y se informa el problema. Nunca se completa
 * ni se corrige un dato con suposiciones (salvo normalizar el formato del teléfono).
 */

export const TIPOS_CARTA = ['pdf', 'pagina', 'imagen', 'instagram', 'delivery', 'otro'];
export const USOS_TELEFONO = ['reservas', 'delivery', 'general'];
export const LIMITES = { telefonos: 6, sedes: 8, texto: 300, notas: 600 };

/**
 * Dominios que nunca se enlazan: marcados como phishing, imitadores o de otro negocio con
 * el mismo nombre (detectados durante la investigación).
 */
export const DOMINIOS_BLOQUEADOS = [
  'bonbeef.pe', // bloqueado como phishing por el navegador
  'appiebees.com', // imita a Applebee's
  'johnnyrockets.pe', // muestra un casino en línea; el real es johnnyrocketsperu.com
  'kauza.pe', // agencia de marketing; el real es kauza.com.pe
  'laprincipal.pe', // ferretería, no el restaurante
  'maresrestaurante.com', // página por defecto del hosting
];

/** Redes sociales: dominios válidos para cada una. */
const DOMINIOS_REDES = {
  instagram: ['instagram.com'],
  facebook: ['facebook.com', 'fb.com', 'm.facebook.com'],
  tiktok: ['tiktok.com'],
};

const texto = (v, max = LIMITES.texto) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);

const host = (url) => new URL(url).hostname.toLowerCase().replace(/^www\./, '');
const coincideDominio = (h, d) => h === d || h.endsWith(`.${d}`);

/** URL http(s) válida y no bloqueada; `null` si no lo es. */
export function urlSegura(v) {
  if (typeof v !== 'string') return null;
  const limpia = v.trim();
  if (!/^https?:\/\//i.test(limpia)) return null;
  try {
    const h = host(limpia);
    if (DOMINIOS_BLOQUEADOS.some((d) => coincideDominio(h, d))) return null;
    return limpia;
  } catch {
    return null;
  }
}

/**
 * Teléfono peruano en formato +51…, con su tipo deducido del número (no del agente):
 * celular +51 9XXXXXXXX; fijo de Lima +51 1XXXXXXX; fijo de provincia +51 (41–84) XXXXXX.
 * Acepta números escritos con espacios, guiones, paréntesis o el 0 del código de ciudad.
 */
export function normalizarTelefono(v) {
  if (typeof v !== 'string') return null;
  const d = v.replace(/[^\d+]/g, '');
  // Con prefijo internacional explícito (+ o 00) debe ser +51; sin él, es un número local.
  const internacional = d.match(/^(?:\+|00)(\d+)$/);
  if (internacional && !internacional[1].startsWith('51')) return null;
  // "51987654321" (código de país sin +) también se acepta.
  const local = internacional
    ? internacional[1].slice(2)
    : /^51\d{8,9}$/.test(d)
      ? d.slice(2)
      : d.replace(/^0/, '');
  if (/^9\d{8}$/.test(local)) return { numero: `+51${local}`, tipo: 'celular' };
  if (/^1\d{7}$/.test(local)) return { numero: `+51${local}`, tipo: 'fijo' };
  if (/^[4-8]\d{7}$/.test(local)) return { numero: `+51${local}`, tipo: 'fijo' };
  // Fijo de 7 dígitos sin código: solo se investigan restaurantes de Lima, cuyo código es 1.
  if (/^[2-7]\d{6}$/.test(local)) return { numero: `+511${local}`, tipo: 'fijo' };
  return null;
}

/** Correo con forma válida. */
export const correoValido = (v) => (typeof v === 'string' && /^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(v.trim()) ? v.trim() : null);

/** Red social: solo si la URL es del dominio de esa red. */
export function redValida(red, v) {
  const url = urlSegura(v);
  if (!url) return null;
  return DOMINIOS_REDES[red].some((d) => coincideDominio(host(url), d)) ? url : null;
}

/**
 * Valida una entrada investigada. Devuelve `{ entrada, problemas }`; `entrada` es null
 * si no queda ningún dato útil.
 */
export function validarEntrada(r, comercio) {
  const problemas = [];
  const conFuente = (dato, nombre) => {
    const fuente = urlSegura(dato?.fuente);
    if (!fuente) problemas.push(`${nombre} sin fuente válida: se descarta`);
    return fuente;
  };

  // Sitio web.
  let sitioWeb = null;
  if (r.sitioWeb) {
    const url = urlSegura(r.sitioWeb.url);
    const fuente = conFuente(r.sitioWeb, 'sitio web');
    if (!url) problemas.push(`sitio web con URL inválida o bloqueada: ${r.sitioWeb.url}`);
    if (url && fuente) sitioWeb = { url, fuente };
  }

  // Carta.
  let carta = null;
  if (r.carta) {
    const url = urlSegura(r.carta.url);
    const fuente = conFuente(r.carta, 'carta');
    const tipo = TIPOS_CARTA.includes(r.carta.tipo) ? r.carta.tipo : 'otro';
    if (!url) problemas.push(`carta con URL inválida o bloqueada: ${r.carta.url}`);
    if (url && fuente)
      carta = { url, tipo, oficial: r.carta.oficial === true, fuente, notas: texto(r.carta.notas) };
  }

  // Teléfonos: formato +51, tipo deducido del número, WhatsApp solo en celulares, sin repetidos.
  const telefonos = [];
  for (const t of Array.isArray(r.telefonos) ? r.telefonos : []) {
    const n = normalizarTelefono(t?.numero);
    if (!n) {
      problemas.push(`teléfono inválido descartado: ${t?.numero}`);
      continue;
    }
    const fuente = conFuente(t, `teléfono ${n.numero}`);
    if (!fuente || telefonos.some((x) => x.numero === n.numero)) continue;
    telefonos.push({
      numero: n.numero,
      tipo: n.tipo,
      whatsapp: n.tipo === 'celular' && t.whatsapp === true,
      uso: USOS_TELEFONO.includes(t.uso) ? t.uso : 'general',
      sede: texto(t.sede, 80),
      fuente,
    });
  }
  if (telefonos.length > LIMITES.telefonos) problemas.push(`más de ${LIMITES.telefonos} teléfonos: se recortan`);

  // Correo.
  let correo = null;
  if (r.correo) {
    const valor = correoValido(r.correo.valor);
    const fuente = conFuente(r.correo, 'correo');
    if (!valor) problemas.push(`correo inválido: ${r.correo.valor}`);
    if (valor && fuente) correo = { valor, fuente };
  }

  // Redes (la URL de la propia red es su fuente).
  const redes = {};
  for (const red of Object.keys(DOMINIOS_REDES)) {
    const crudo = r.redes?.[red];
    if (!crudo) continue;
    const url = redValida(red, crudo);
    if (url) redes[red] = url;
    else problemas.push(`${red} inválido descartado: ${crudo}`);
  }

  // Reservas.
  let reservas = null;
  if (r.reservas) {
    const url = urlSegura(r.reservas.url);
    const fuente = conFuente(r.reservas, 'reservas');
    if (url && fuente) reservas = { url, fuente };
  }

  // Sedes en Lima.
  const sedesLima = [];
  for (const s of Array.isArray(r.sedesLima) ? r.sedesLima : []) {
    // Basta el nombre de la sede ("Miraflores") si no publican la dirección exacta.
    const direccion = texto(s?.direccion, 200);
    const nombre = texto(s?.nombre, 80);
    const fuente = urlSegura(s?.fuente);
    if ((!direccion && !nombre) || !fuente) {
      problemas.push(`sede sin nombre ni dirección, o sin fuente, descartada: ${s?.nombre ?? '?'}`);
      continue;
    }
    sedesLima.push({ nombre, direccion, fuente });
  }
  if (sedesLima.length > LIMITES.sedes) problemas.push(`más de ${LIMITES.sedes} sedes: se recortan`);

  const entrada = {
    comercio,
    sitioWeb,
    carta,
    telefonos: telefonos.slice(0, LIMITES.telefonos),
    correo,
    redes,
    reservas,
    sedesLima: sedesLima.slice(0, LIMITES.sedes),
    notas: texto(r.notas, LIMITES.notas),
  };
  const util =
    sitioWeb || carta || correo || reservas || entrada.telefonos.length || entrada.sedesLima.length || Object.keys(redes).length;
  return { entrada: util ? entrada : null, problemas };
}
