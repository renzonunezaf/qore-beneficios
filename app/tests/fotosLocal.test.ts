/**
 * Pruebas de las fotos del local: oficiales (enlazadas) y elegidas a mano (servidas por la app).
 */
import { describe, expect, it } from 'vitest';
import { fotosDe, validarFotos, validarFotosElegidas } from '@/lib/fotosLocal';
import { crearBeneficio } from './fabrica';

const oficiales = validarFotos({
  restaurantes: {
    tanta: {
      sitioWeb: 'https://tanta.pe',
      fotos: [
        { url: 'https://tanta.pe/a.jpg', tipo: 'plato', descripcion: 'Lomo' },
        { url: 'http://inseguro.pe/b.jpg', tipo: 'plato' },
        { url: 'https://tanta.pe/c.jpg', tipo: 'otro' },
      ],
    },
  },
});

describe('validarFotosElegidas', () => {
  it('acepta solo rutas preparadas (WebP en public/) y antepone la base de la app', () => {
    const r = validarFotosElegidas(
      {
        restaurantes: {
          tanta: {
            fotos: [
              { archivo: '1.jpg', tipo: 'exterior', descripcion: 'Fachada', ruta: 'fotos-elegidas/tanta/01.webp' },
              { archivo: '2.jpg', tipo: 'plato' },
              { archivo: '3.jpg', tipo: 'plato', ruta: '../../secreto.webp' },
              { archivo: '4.jpg', tipo: 'otro', ruta: 'fotos-elegidas/tanta/04.webp' },
              { archivo: 'Local 1/5.jpg', tipo: 'bebida', descripcion: 'Chilcano', ruta: 'fotos-elegidas/tanta/05.webp' },
            ],
          },
        },
      },
      '/qore-beneficios/',
    );
    expect(r.tanta).toEqual([
      { url: '/qore-beneficios/fotos-elegidas/tanta/01.webp', tipo: 'exterior', descripcion: 'Fachada', origen: 'elegida', pagina: null, sede: null },
      { url: '/qore-beneficios/fotos-elegidas/tanta/05.webp', tipo: 'bebida', descripcion: 'Chilcano', origen: 'elegida', pagina: null, sede: null },
    ]);
  });
});

describe('fotosDe', () => {
  const b = crearBeneficio({ comercio: 'Tanta' });

  it('pone primero las elegidas y luego las oficiales válidas', () => {
    const elegidas = validarFotosElegidas(
      { restaurantes: { tanta: { fotos: [{ tipo: 'interior', ruta: 'fotos-elegidas/tanta/01.webp' }] } } },
      '/',
    );
    const r = fotosDe(b, oficiales, elegidas);
    expect(r?.sitioWeb).toBe('https://tanta.pe');
    expect(r?.fotos.map((f) => [f.origen, f.url])).toEqual([
      ['elegida', '/fotos-elegidas/tanta/01.webp'],
      ['oficial', 'https://tanta.pe/a.jpg'],
    ]);
  });

  it('sin fotos de ningún origen devuelve null; solo elegidas, sin sitio web', () => {
    expect(fotosDe(b, {}, {})).toBeNull();
    const soloElegidas = fotosDe(b, {}, validarFotosElegidas({ restaurantes: { tanta: { fotos: [{ tipo: 'plato', ruta: 'x/y/1.webp' }] } } }, '/'));
    expect(soloElegidas?.sitioWeb).toBeNull();
    expect(soloElegidas?.fotos).toHaveLength(1);
  });
});
