/**
 * Pruebas de la validación de fotos del local (scripts/lib/validar-fotos.mjs).
 */
import { describe, expect, it } from 'vitest';
import { dominioBase, origenPermitido, validarEntradaFotos } from '../scripts/lib/validar-fotos.mjs';

const SITIO = 'https://www.senorlimon.com.pe/';

describe('origenPermitido', () => {
  it('acepta el dominio oficial y sus subdominios', () => {
    expect(origenPermitido('https://senorlimon.com.pe/wp-content/uploads/a.jpg', SITIO)).toBe(true);
    expect(origenPermitido('https://img.senorlimon.com.pe/a.webp', SITIO)).toBe(true);
  });

  it('acepta los servicios de imágenes que usan los sitios', () => {
    expect(origenPermitido('https://static.wixstatic.com/media/a.jpg', SITIO)).toBe(true);
    expect(origenPermitido('https://images.squarespace-cdn.com/a.jpg', SITIO)).toBe(true);
  });

  it('rechaza Google, redes sociales, delivery y otros sitios', () => {
    expect(origenPermitido('https://lh3.googleusercontent.com/a.jpg', SITIO)).toBe(false);
    expect(origenPermitido('https://scontent.cdninstagram.com/a.jpg', SITIO)).toBe(false);
    expect(origenPermitido('https://images.rappi.com.pe/a.jpg', SITIO)).toBe(false);
    expect(origenPermitido('https://otrorestaurante.pe/a.jpg', SITIO)).toBe(false);
    expect(origenPermitido('http://senorlimon.com.pe/a.jpg', SITIO)).toBe(false);
  });

  it('calcula el dominio base con terminaciones de país', () => {
    expect(dominioBase('www.senorlimon.com.pe')).toBe('senorlimon.com.pe');
    expect(dominioBase('cdn.ache.pe')).toBe('ache.pe');
  });
});

describe('validarEntradaFotos', () => {
  it('filtra tipos y orígenes, quita repetidos y ordena exterior → interior → plato', () => {
    const { entrada, problemas } = validarEntradaFotos(
      {
        fotos: [
          { url: 'https://senorlimon.com.pe/p.jpg', tipo: 'plato', pagina: 'https://senorlimon.com.pe/carta' },
          { url: 'https://senorlimon.com.pe/e.jpg', tipo: 'exterior' },
          { url: 'https://senorlimon.com.pe/e.jpg', tipo: 'exterior' },
          { url: 'https://senorlimon.com.pe/logo.svg', tipo: 'interior' },
          { url: 'https://senorlimon.com.pe/x.jpg', tipo: 'logo' },
          { url: 'https://maps.googleapis.com/x.jpg', tipo: 'interior' },
        ],
      },
      'Señor Limón',
      SITIO,
    );
    expect(entrada.fotos.map((f) => f.tipo)).toEqual(['exterior', 'plato']);
    expect(entrada.fotos[0].pagina).toBe(SITIO);
    expect(problemas).toHaveLength(3);
  });
});
