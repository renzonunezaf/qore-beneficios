/**
 * Validación de las fotos del local investigadas por los agentes (funciones puras, salvo
 * `responde`, que consulta la URL). Las prueba tests/validarFotos.test.mjs.
 *
 * Solo se aceptan imágenes del sitio oficial del restaurante o del servicio de imágenes que
 * ese sitio usa. Nunca de Google, redes sociales, delivery ni reseñas: sus términos no
 * permiten enlazar o guardar su contenido así, o no son fotos del restaurante.
 */
import { urlSegura } from './validar-contactos.mjs';

export const TIPOS_FOTO = ['exterior', 'interior', 'plato'];
export const MAX_FOTOS = 8;

/** Servicios donde los sitios alojan sus propias imágenes. */
const CDN_PERMITIDOS = [
  'wp.com', 'wixstatic.com', 'squarespace-cdn.com', 'squarespace.com', 'cloudinary.com', 'shopify.com',
  'cdn.shopify.com', 'cloudfront.net', 'imgix.net', 'website-files.com', 'webflow.com', 'framerusercontent.com',
  'amazonaws.com', 'digitaloceanspaces.com', 'b-cdn.net', 'hubspotusercontent-na1.net', 'jimcdn.com',
  'godaddysites.com', 'img1.wsimg.com', 'wsimg.com', 'cluvi.co', 'cluvi.pe', 'cluvi.com', 'mesa247.pe', 'mesa247.io', 'mesa247.la', 'meitre.app', 'getjusto.com', 'leadconnectorhq.com', 'filesafe.space', 'storage.googleapis.com',
];

/** Fuentes prohibidas aunque aparezcan incrustadas en el sitio oficial. */
const PROHIBIDOS = [
  'google.com', 'googleusercontent.com', 'gstatic.com', 'ggpht.com', 'instagram.com', 'cdninstagram.com', 'fbcdn.net',
  'facebook.com', 'tiktok.com', 'tiktokcdn.com', 'tripadvisor.com', 'tacdn.com', 'rappi.com', 'rappi.com.pe',
  'pedidosya.com', 'pystatic.com', 'unsplash.com', 'pexels.com', 'shutterstock.com', 'freepik.com',
];

const host = (url) => new URL(url).hostname.toLowerCase().replace(/^www\./, '');
const coincide = (h, d) => h === d || h.endsWith(`.${d}`);

/** Dominio "base" aproximado: últimas 2 partes, o 3 si es tipo .com.pe / .co.uk. */
export function dominioBase(h) {
  const partes = h.split('.');
  const n = /^(com|org|net|gob|edu|co)$/.test(partes.at(-2) ?? '') && (partes.at(-1) ?? '').length === 2 ? 3 : 2;
  return partes.slice(-n).join('.');
}

/** ¿La URL de la imagen pertenece al sitio oficial o a un servicio de imágenes permitido? */
export function origenPermitido(urlImagen, sitioWeb) {
  const url = urlSegura(urlImagen);
  if (!url || !/^https:\/\//i.test(url)) return false;
  const h = host(url);
  if (PROHIBIDOS.some((d) => coincide(h, d))) return false;
  const oficial = dominioBase(host(sitioWeb));
  return coincide(h, oficial) || CDN_PERMITIDOS.some((d) => coincide(h, d));
}

const texto = (v, max) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);

/** Valida una entrada (sin consultar las URLs). */
export function validarEntradaFotos(r, comercio, sitioWeb) {
  const problemas = [];
  const fotos = [];
  for (const f of Array.isArray(r.fotos) ? r.fotos : []) {
    if (!TIPOS_FOTO.includes(f?.tipo)) {
      problemas.push(`tipo inválido "${f?.tipo}": ${f?.url}`);
      continue;
    }
    if (!origenPermitido(f.url, sitioWeb)) {
      problemas.push(`origen no permitido: ${f?.url}`);
      continue;
    }
    if (/\.(svg|gif)(\?|$)/i.test(f.url)) {
      problemas.push(`formato no admitido: ${f.url}`);
      continue;
    }
    if (fotos.some((x) => x.url === f.url.trim())) continue;
    fotos.push({
      url: f.url.trim(),
      tipo: f.tipo,
      descripcion: texto(f.descripcion, 100),
      pagina: urlSegura(f.pagina) ?? sitioWeb,
      sede: texto(f.sede, 80),
    });
  }
  // Orden: exterior, interior, plato (lo que se ve primero al elegir un lugar).
  fotos.sort((a, z) => TIPOS_FOTO.indexOf(a.tipo) - TIPOS_FOTO.indexOf(z.tipo));
  if (fotos.length > MAX_FOTOS) problemas.push(`más de ${MAX_FOTOS} fotos: se recortan`);
  return { entrada: { comercio, sitioWeb, fotos: fotos.slice(0, MAX_FOTOS), notas: texto(r.notas, 400) }, problemas };
}

/** ¿La URL responde con una imagen? (sin enviar Referer, como la app). */
export async function responde(url, tiempoMs = 15_000) {
  try {
    const r = await fetch(url, {
      headers: { Accept: 'image/avif,image/webp,image/*;q=0.9', 'User-Agent': 'Mozilla/5.0 QoreBeneficios/1.0 (verificación de enlaces)' },
      redirect: 'follow',
      signal: AbortSignal.timeout(tiempoMs),
    });
    const tipo = r.headers.get('content-type') ?? '';
    await r.body?.cancel();
    if (r.ok && /^image\/(jpeg|png|webp|avif)/.test(tipo)) return { ok: true };
    // 403: el sitio bloquea a los programas (no a los navegadores). No se puede verificar aquí,
    // pero no es un enlace roto; la app oculta igual cualquier foto que no cargue.
    if (r.status === 403) return { ok: true, sinVerificar: true };
    return { ok: false, motivo: `${r.status} ${tipo}` };
  } catch (e) {
    return { ok: false, motivo: e.message };
  }
}
