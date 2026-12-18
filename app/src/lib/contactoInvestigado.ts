/**
 * Presentación de la carta y los contactos investigados: búsqueda por restaurante,
 * formato de teléfonos, enlaces de llamada, WhatsApp y Maps, y copia local de la carta.
 */
import proyecto from '../../proyecto.config.json';
import { ENLACES } from '@/config/enlaces';
import { claveRestaurante } from '@/lib/cocina';
import { CONTACTOS_INVESTIGADOS, INDICE_CARTAS } from '@/lib/contactosInvestigados';
import { formatearNumero } from '@/lib/formato';
import type { Beneficio } from '@/types/beneficio';
import type { ContactoInvestigado, CopiaCarta, TelefonoInvestigado, TipoCarta, VersionCarta } from '@/types/contactos';

/** Ruta donde se sirven las copias locales (proyecto.config.json). */
const RUTA_COPIAS = proyecto.enriquecido.cartas.rutaServidor;

export interface DatosInvestigados {
  clave: string;
  contacto: ContactoInvestigado | null;
  copia: CopiaCarta | null;
}

/**
 * Las copias locales de las cartas solo existen en tu PC (las sirve `npm run dev`); la
 * versión publicada en GitHub Pages no las incluye y muestra solo el enlace a la carta.
 */
export const HAY_COPIAS_LOCALES = import.meta.env.DEV;

export function investigadoDe(
  b: Beneficio,
  contactos = CONTACTOS_INVESTIGADOS.restaurantes,
  cartas = HAY_COPIAS_LOCALES ? INDICE_CARTAS.cartas : {},
): DatosInvestigados {
  const clave = claveRestaurante(b);
  return { clave, contacto: contactos[clave] ?? null, copia: cartas[clave] ?? null };
}

/**
 * Número legible al estilo peruano:
 * celular "987 654 321", fijo de Lima "(01) 475 3404", fijo de provincia "(054) 123 456".
 */
export function formatearTelefono(numero: string): string {
  const local = numero.replace(/^\+51/, '');
  if (/^9\d{8}$/.test(local)) return `${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}`;
  if (/^1\d{7}$/.test(local)) return `(01) ${local.slice(1, 4)} ${local.slice(4)}`;
  if (/^\d{8}$/.test(local)) return `(0${local.slice(0, 2)}) ${local.slice(2, 5)} ${local.slice(5)}`;
  return numero;
}

export const enlaceLlamada = (numero: string): string => `tel:${numero}`;
export const enlaceWhatsapp = (numero: string): string => ENLACES.whatsapp + numero.replace(/^\+/, '');

/**
 * WhatsApp más útil para coordinar una salida: el de reservas; si no hay, el general;
 * y por último el de delivery. `null` si ningún número atiende por WhatsApp.
 */
export function whatsappPrincipal(telefonos: readonly TelefonoInvestigado[]): TelefonoInvestigado | null {
  const conWhatsapp = telefonos.filter((t) => t.whatsapp);
  const prioridad = { reservas: 0, general: 1, delivery: 2 } as const;
  return [...conWhatsapp].sort((a, z) => prioridad[a.uso] - prioridad[z.uso])[0] ?? null;
}

/** Google Maps buscando una sede por su dirección publicada (o por el nombre de la sede). */
export const urlMapsSede = (comercio: string, sede: { nombre: string | null; direccion: string | null }): string =>
  ENLACES.mapsBusqueda +
  encodeURIComponent([comercio, sede.direccion ?? sede.nombre, 'Lima', ENLACES.pais].filter(Boolean).join(', '));

/** ¿El script de copias puede guardar este tipo de carta? (proyecto.config.json) */
export const esCopiable = (tipo: TipoCarta): boolean =>
  (proyecto.enriquecido.cartas.tiposDescargables as readonly string[]).includes(tipo);

/** Última versión copiada de la carta, si existe. */
export const ultimaCopia = (copia: CopiaCarta | null): VersionCarta | null => copia?.versiones.at(-1) ?? null;

/** URL local de una versión copiada. */
export const urlCopia = (v: VersionCarta): string => `${RUTA_COPIAS}/${v.archivo.split('/').map(encodeURIComponent).join('/')}`;

/** Peso legible: "850 KB", "2.4 MB". */
export function formatearBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${formatearNumero(Math.round((bytes / (1024 * 1024)) * 10) / 10)} MB`;
}

/** Dominio legible de una URL ("rappi.com.pe"). */
export function dominio(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/** ¿Hay algo investigado que mostrar? */
export const tieneDatos = (c: ContactoInvestigado | null): c is ContactoInvestigado =>
  Boolean(
    c &&
      (c.carta || c.sitioWeb || c.reservas || c.correo || c.telefonos.length || c.sedesLima.length || Object.keys(c.redes).length),
  );
