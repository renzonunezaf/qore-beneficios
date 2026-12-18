/**
 * Convierte las oraciones de contacto del dataset en segmentos con enlaces
 * (teléfono, WhatsApp, correo, web). El texto original se conserva íntegro:
 * solo se marcan las partes que son enlazables.
 */
import { ENLACES, TELEFONOS } from '@/config/enlaces';

export type Segmento =
  | { tipo: 'texto'; texto: string }
  | { tipo: 'telefono'; texto: string; tel: string; whatsapp: string | null }
  | { tipo: 'correo'; texto: string; href: string }
  | { tipo: 'enlace'; texto: string; href: string };

// Orden de prioridad: correo, enlace, fijo con código, celular.
const PATRON = new RegExp(
  [
    String.raw`(?<correo>[\w.+-]+@[\w-]+(?:\.[\w-]+)+)`,
    String.raw`(?<enlace>(?:https?:\/\/|www\.)[^\s,;)]+[^\s,;).])`,
    String.raw`(?<fijo>\(0?(?<codigo>\d{1,2})\)\s?\d{3}[\s-]?\d{4}|\(0?\d{1,2}\)\s?\d{6,7})`,
    String.raw`(?<celular>(?<![\d])9\d{2}[\s-]?\d{3}[\s-]?\d{3}(?![\d]))`,
  ].join('|'),
  'g',
);

const soloDigitos = (s: string) => s.replace(/\D/g, '');

/** Celular peruano → enlaces de llamada y WhatsApp. */
function celular(texto: string): Segmento {
  const numero = TELEFONOS.codigoPais + soloDigitos(texto);
  return { tipo: 'telefono', texto, tel: `tel:+${numero}`, whatsapp: `${ENLACES.whatsapp}${numero}` };
}

/** Fijo "(01) 4753404" → enlace de llamada (sin WhatsApp). */
function fijo(texto: string): Segmento {
  const [, codigo = TELEFONOS.codigoLima, resto = ''] = texto.match(/\(0?(\d{1,2})\)\s?(.*)/) ?? [];
  return { tipo: 'telefono', texto, tel: `tel:+${TELEFONOS.codigoPais}${codigo}${soloDigitos(resto)}`, whatsapp: null };
}

export function segmentarContacto(oracion: string): Segmento[] {
  const segmentos: Segmento[] = [];
  let ultimo = 0;
  for (const m of oracion.matchAll(PATRON)) {
    const inicio = m.index ?? 0;
    if (inicio > ultimo) segmentos.push({ tipo: 'texto', texto: oracion.slice(ultimo, inicio) });
    const g = m.groups ?? {};
    if (g.correo) segmentos.push({ tipo: 'correo', texto: g.correo, href: `mailto:${g.correo}` });
    else if (g.enlace)
      segmentos.push({ tipo: 'enlace', texto: g.enlace, href: g.enlace.startsWith('http') ? g.enlace : `https://${g.enlace}` });
    else if (g.fijo) segmentos.push(fijo(g.fijo));
    else if (g.celular) segmentos.push(celular(g.celular));
    ultimo = inicio + m[0].length;
  }
  if (ultimo < oracion.length) segmentos.push({ tipo: 'texto', texto: oracion.slice(ultimo) });
  return segmentos;
}
