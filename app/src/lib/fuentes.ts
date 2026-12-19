/**
 * Fuentes de los datos investigados de un restaurante (tipo de comida, carta, teléfonos,
 * locales, correo y reservas), reunidas en una sola lista para el final de la ficha.
 * Cada URL aparece una vez, con la lista de datos que se tomaron de ella.
 */
import type { CocinaInvestigada } from '@/types/cocinas';
import type { ContactoInvestigado } from '@/types/contactos';

export type DatoFuente = 'cocina' | 'carta' | 'telefonos' | 'locales' | 'correo' | 'reservas' | 'sitio';

export interface FuenteFicha {
  url: string;
  /** Título publicado (solo en las fuentes de la investigación de cocina). */
  titulo: string | null;
  datos: DatoFuente[];
}

export function fuentesDe(cocina: CocinaInvestigada | null, contacto: ContactoInvestigado | null): FuenteFicha[] {
  const porUrl = new Map<string, FuenteFicha>();
  const agregar = (url: string | null | undefined, dato: DatoFuente, titulo: string | null = null) => {
    if (!url) return;
    const actual = porUrl.get(url);
    if (!actual) porUrl.set(url, { url, titulo, datos: [dato] });
    else {
      if (!actual.datos.includes(dato)) actual.datos.push(dato);
      actual.titulo ??= titulo;
    }
  };

  for (const f of cocina?.fuentes ?? []) agregar(f.url, 'cocina', f.titulo);
  if (contacto) {
    agregar(contacto.sitioWeb?.fuente, 'sitio');
    agregar(contacto.carta?.fuente, 'carta');
    for (const t of contacto.telefonos) agregar(t.fuente, 'telefonos');
    for (const s of contacto.sedesLima) agregar(s.fuente, 'locales');
    agregar(contacto.correo?.fuente, 'correo');
    agregar(contacto.reservas?.fuente, 'reservas');
  }
  return [...porUrl.values()];
}
