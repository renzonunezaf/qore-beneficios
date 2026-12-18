/**
 * Tipos de los datos de carta y contacto investigados (no vienen del BCP):
 *  - data/enriquecido/contactos.json: carta, sitio, teléfonos, redes y sedes de Lima.
 *  - data/enriquecido/cartas/indice.json: copias locales de las cartas y sus versiones.
 * Cada dato lleva la URL de la fuente donde se encontró.
 */

export type TipoCarta = 'pdf' | 'pagina' | 'imagen' | 'instagram' | 'delivery' | 'otro';
export type UsoTelefono = 'reservas' | 'delivery' | 'general';

export interface EnlaceConFuente {
  url: string;
  fuente: string;
}

export interface CartaInvestigada extends EnlaceConFuente {
  tipo: TipoCarta;
  /** `false`: carta de una plataforma de delivery u otra fuente no oficial. */
  oficial: boolean;
  notas: string | null;
}

export interface TelefonoInvestigado {
  /** Formato internacional: +51… */
  numero: string;
  tipo: 'celular' | 'fijo';
  /** Solo `true` si la fuente indica que atiende por WhatsApp. */
  whatsapp: boolean;
  uso: UsoTelefono;
  sede: string | null;
  fuente: string;
}

/** Hay al menos el nombre o la dirección. */
export interface SedeInvestigada {
  nombre: string | null;
  /** Dirección tal como la publica el restaurante (null si solo publica el nombre de la sede). */
  direccion: string | null;
  fuente: string;
}

export interface RedesSociales {
  instagram?: string;
  facebook?: string;
  tiktok?: string;
}

export interface ContactoInvestigado {
  comercio: string;
  sitioWeb: EnlaceConFuente | null;
  carta: CartaInvestigada | null;
  telefonos: TelefonoInvestigado[];
  correo: { valor: string; fuente: string } | null;
  redes: RedesSociales;
  reservas: EnlaceConFuente | null;
  sedesLima: SedeInvestigada[];
  notas: string | null;
}

export interface DatosContactos {
  generadoEn: string | null;
  metodo: string | null;
  /** Clave: nombre del comercio normalizado (lib/cocina.ts → claveRestaurante). */
  restaurantes: Record<string, ContactoInvestigado>;
}

export type FormatoCopia = 'pdf' | 'jpg' | 'png' | 'webp';

export interface VersionCarta {
  /** Ruta relativa dentro de la carpeta de copias. */
  archivo: string;
  formato: FormatoCopia;
  bytes: number;
  /** sha256 del archivo (PDF/imagen) o del texto visible (página guardada como PDF). */
  huella: string;
  descargadaEn: string;
}

export interface CopiaCarta {
  url: string;
  tipo: TipoCarta;
  /** De la más antigua a la más reciente. */
  versiones: VersionCarta[];
  verificadaEn: string | null;
  /** Última vez que una revisión encontró la carta cambiada. */
  cambioDetectadoEn: string | null;
  estado: 'ok' | 'error' | 'no-descargable';
  error: string | null;
}

export interface IndiceCartas {
  actualizadoEn: string | null;
  cartas: Record<string, CopiaCarta>;
}
