/**
 * Pruebas de las fotos por local (publicadas en Cloud Storage).
 */
import { describe, expect, it } from 'vitest';
import { fotosDeLocal, localesConFotos, validarFotosPorLocal } from '@/lib/fotosPorLocal';
import { crearBeneficio } from './fabrica';

const indice = validarFotosPorLocal({
  restaurantes: {
    tanta: {
      carpeta: 'tanta',
      locales: { '1': 3, '2': 1, '3': 0, x: 5 },
      nombres: { '1': 'Tanta Larcomar' },
      portadas: { '1': { exterior: '1/003.webp', interior: '../secreto.webp' } },
    },
    malo: { carpeta: '../fuera', locales: { '1': 2 } },
  },
});
const b = crearBeneficio({ comercio: 'Tanta' });
const BASE = 'https://ejemplo/b';

describe('validarFotosPorLocal', () => {
  it('descarta carpetas inseguras, locales sin fotos y portadas con rutas raras', () => {
    expect(Object.keys(indice)).toEqual(['tanta']);
    expect(indice.tanta?.locales).toEqual({ '1': 3, '2': 1 });
    expect(indice.tanta?.portadas).toEqual({ '1': { exterior: '1/003.webp', interior: undefined } });
  });
});

describe('fotosDeLocal', () => {
  it('pone la portada primero, sin repetirla, y arma URL y miniatura', () => {
    const l = fotosDeLocal(b, 1, indice, BASE);
    expect(l?.nombre).toBe('Tanta Larcomar');
    expect(l?.fotos.map((f) => [f.url, f.portada])).toEqual([
      [`${BASE}/tanta/1/003.webp`, 'exterior'],
      [`${BASE}/tanta/1/001.webp`, null],
      [`${BASE}/tanta/1/002.webp`, null],
    ]);
    expect(l?.fotos[0]?.miniatura).toBe(`${BASE}/tanta/1/m/003.webp`);
  });

  it('devuelve null si el local no tiene fotos o el restaurante no está', () => {
    expect(fotosDeLocal(b, 3, indice, BASE)).toBeNull();
    expect(fotosDeLocal(crearBeneficio({ comercio: 'Otro' }), 1, indice, BASE)).toBeNull();
  });

  it('lista los locales con fotos en orden', () => {
    expect(localesConFotos(b, indice, BASE).map((l) => [l.numero, l.fotos.length, l.nombre])).toEqual([
      [1, 3, 'Tanta Larcomar'],
      [2, 1, null],
    ]);
  });
});
