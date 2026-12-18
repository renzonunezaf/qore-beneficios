/**
 * Carga y validación de la carta y los contactos investigados y del índice de copias
 * de cartas. Lo que no tenga la forma esperada se descarta (la app sigue funcionando
 * con los datos del BCP). Solo se aceptan URLs http(s) y rutas de copia sin "..".
 */
import crudoContactos from '@datos-contactos';
import crudoCartas from '@datos-cartas';
import type {
  CartaInvestigada,
  ContactoInvestigado,
  CopiaCarta,
  DatosContactos,
  EnlaceConFuente,
  FormatoCopia,
  IndiceCartas,
  RedesSociales,
  SedeInvestigada,
  TelefonoInvestigado,
  TipoCarta,
  UsoTelefono,
  VersionCarta,
} from '@/types/contactos';

const TIPOS_CARTA: readonly TipoCarta[] = ['pdf', 'pagina', 'imagen', 'instagram', 'delivery', 'otro'];
const USOS: readonly UsoTelefono[] = ['reservas', 'delivery', 'general'];
const FORMATOS: readonly FormatoCopia[] = ['pdf', 'jpg', 'png', 'webp'];
const ESTADOS: readonly CopiaCarta['estado'][] = ['ok', 'error', 'no-descargable'];

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const texto = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v : null);
const url = (v: unknown): string | null => (typeof v === 'string' && /^https?:\/\//i.test(v) ? v : null);
const lista = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const de = <T extends string>(v: unknown, validos: readonly T[], porDefecto: T): T =>
  validos.includes(v as T) ? (v as T) : porDefecto;

function enlace(v: unknown): EnlaceConFuente | null {
  if (!esObjeto(v)) return null;
  const u = url(v.url);
  const f = url(v.fuente);
  return u && f ? { url: u, fuente: f } : null;
}

function carta(v: unknown): CartaInvestigada | null {
  const e = enlace(v);
  if (!e || !esObjeto(v)) return null;
  return { ...e, tipo: de(v.tipo, TIPOS_CARTA, 'otro'), oficial: v.oficial === true, notas: texto(v.notas) };
}

function telefono(v: unknown): TelefonoInvestigado[] {
  if (!esObjeto(v) || typeof v.numero !== 'string' || !/^\+51\d{8,9}$/.test(v.numero)) return [];
  const f = url(v.fuente);
  if (!f) return [];
  const tipo = v.tipo === 'celular' ? 'celular' : 'fijo';
  return [
    {
      numero: v.numero,
      tipo,
      whatsapp: tipo === 'celular' && v.whatsapp === true,
      uso: de(v.uso, USOS, 'general'),
      sede: texto(v.sede),
      fuente: f,
    },
  ];
}

function sede(v: unknown): SedeInvestigada[] {
  if (!esObjeto(v)) return [];
  const direccion = texto(v.direccion);
  const nombre = texto(v.nombre);
  const f = url(v.fuente);
  return (direccion || nombre) && f ? [{ nombre, direccion, fuente: f }] : [];
}

function redes(v: unknown): RedesSociales {
  if (!esObjeto(v)) return {};
  const r: RedesSociales = {};
  for (const red of ['instagram', 'facebook', 'tiktok'] as const) {
    const u = url(v[red]);
    if (u) r[red] = u;
  }
  return r;
}

function contacto(v: unknown): ContactoInvestigado | null {
  if (!esObjeto(v) || typeof v.comercio !== 'string') return null;
  const correoValor = esObjeto(v.correo) ? texto(v.correo.valor) : null;
  const correoFuente = esObjeto(v.correo) ? url(v.correo.fuente) : null;
  return {
    comercio: v.comercio,
    sitioWeb: enlace(v.sitioWeb),
    carta: carta(v.carta),
    telefonos: lista(v.telefonos).flatMap(telefono),
    correo: correoValor && correoFuente ? { valor: correoValor, fuente: correoFuente } : null,
    redes: redes(v.redes),
    reservas: enlace(v.reservas),
    sedesLima: lista(v.sedesLima).flatMap(sede),
    notas: texto(v.notas),
  };
}

export function validarContactos(v: unknown): DatosContactos {
  if (!esObjeto(v) || !esObjeto(v.restaurantes)) return { generadoEn: null, metodo: null, restaurantes: {} };
  const restaurantes: Record<string, ContactoInvestigado> = {};
  for (const [clave, entrada] of Object.entries(v.restaurantes)) {
    const valido = contacto(entrada);
    if (valido) restaurantes[clave] = valido;
  }
  return { generadoEn: texto(v.generadoEn), metodo: texto(v.metodo), restaurantes };
}

function version(v: unknown): VersionCarta[] {
  if (!esObjeto(v)) return [];
  const archivo = texto(v.archivo);
  // Ruta relativa simple: carpeta/archivo.ext, sin subir de directorio.
  if (!archivo || archivo.includes('..') || !/^[a-z0-9-]+\/[\w.-]+$/i.test(archivo)) return [];
  if (typeof v.bytes !== 'number' || !texto(v.huella) || !texto(v.descargadaEn)) return [];
  if (!FORMATOS.includes(v.formato as FormatoCopia)) return [];
  return [
    {
      archivo,
      formato: v.formato as FormatoCopia,
      bytes: v.bytes,
      huella: v.huella as string,
      descargadaEn: v.descargadaEn as string,
    },
  ];
}

export function validarIndiceCartas(v: unknown): IndiceCartas {
  if (!esObjeto(v) || !esObjeto(v.cartas)) return { actualizadoEn: null, cartas: {} };
  const cartas: Record<string, CopiaCarta> = {};
  for (const [clave, c] of Object.entries(v.cartas)) {
    if (!esObjeto(c)) continue;
    const u = url(c.url);
    if (!u) continue;
    cartas[clave] = {
      url: u,
      tipo: de(c.tipo, TIPOS_CARTA, 'otro'),
      versiones: lista(c.versiones).flatMap(version),
      verificadaEn: texto(c.verificadaEn),
      cambioDetectadoEn: texto(c.cambioDetectadoEn),
      estado: de(c.estado, ESTADOS, 'error'),
      error: texto(c.error),
    };
  }
  return { actualizadoEn: texto(v.actualizadoEn), cartas };
}

/** Datos disponibles en la app. */
export const CONTACTOS_INVESTIGADOS: DatosContactos = validarContactos(crudoContactos);
export const INDICE_CARTAS: IndiceCartas = validarIndiceCartas(crudoCartas);
