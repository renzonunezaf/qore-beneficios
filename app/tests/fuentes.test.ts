/**
 * Pruebas de la lista de fuentes del final de la ficha.
 */
import { describe, expect, it } from 'vitest';
import { fuentesDe } from '@/lib/fuentes';
import type { CocinaInvestigada } from '@/types/cocinas';
import type { ContactoInvestigado } from '@/types/contactos';

const cocina: CocinaInvestigada = {
  comercio: 'X',
  estilos: ['marina'],
  confianza: 'alta',
  descripcionBreve: null,
  fuentes: [
    { titulo: 'Sitio oficial', url: 'https://x.pe' },
    { titulo: 'Reseña', url: 'https://diario.pe/x' },
  ],
  notas: null,
  esRestaurante: true,
};

const contacto: ContactoInvestigado = {
  comercio: 'X',
  sitioWeb: { url: 'https://x.pe', fuente: 'https://x.pe' },
  carta: { url: 'https://x.pe/carta.pdf', fuente: 'https://x.pe/carta', tipo: 'pdf', oficial: true, notas: null },
  telefonos: [
    { numero: '+51987654321', tipo: 'celular', whatsapp: true, uso: 'reservas', sede: null, fuente: 'https://x.pe' },
    { numero: '+5114753404', tipo: 'fijo', whatsapp: false, uso: 'general', sede: null, fuente: 'https://x.pe' },
  ],
  correo: null,
  redes: {},
  reservas: null,
  sedesLima: [{ nombre: 'Miraflores', direccion: null, fuente: 'https://x.pe/locales' }],
  notas: null,
};

describe('fuentesDe', () => {
  it('reúne cada URL una sola vez con los datos que se tomaron de ella', () => {
    const f = fuentesDe(cocina, contacto);
    expect(f.map((x) => x.url)).toEqual(['https://x.pe', 'https://diario.pe/x', 'https://x.pe/carta', 'https://x.pe/locales']);
    expect(f[0]).toEqual({ url: 'https://x.pe', titulo: 'Sitio oficial', datos: ['cocina', 'sitio', 'telefonos'] });
    expect(f[2]?.datos).toEqual(['carta']);
  });

  it('sin datos investigados no hay fuentes', () => {
    expect(fuentesDe(null, null)).toEqual([]);
  });
});
