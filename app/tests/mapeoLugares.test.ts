/**
 * Pruebas del mapeo de locales en Google: coincidencia de nombres, elección de resultados
 * y validación de lo guardado.
 */
import { describe, expect, it } from 'vitest';
import { coincideNombre, elegirLugares, palabrasClave } from '@/lib/mapeoLugares';
import { validarLugares } from '@/lib/lugaresMapeados';

const ID = 'ChIJ1234567890abcdef';

describe('palabrasClave', () => {
  it('quita tildes, signos y palabras genéricas', () => {
    expect(palabrasClave('Señor Limón - Restaurante')).toEqual(['senor', 'limon']);
    expect(palabrasClave("Tony Roma's")).toEqual(['tony', 'roma', 's']);
  });

  it('si todo es genérico, conserva las palabras', () => {
    expect(palabrasClave('La Lima')).toEqual(['la', 'lima']);
  });
});

describe('coincideNombre', () => {
  it('acepta el mismo restaurante escrito distinto', () => {
    expect(coincideNombre('Señor Limón San Isidro', 'Señor Limón')).toBe(true);
    expect(coincideNombre("Tony Roma's Larcomar", "Tony Roma's")).toBe(true);
    expect(coincideNombre('Haus', 'Salchichería Alemana Haus')).toBe(true);
    expect(coincideNombre('Panchita - Miraflores', 'Panchita')).toBe(true);
  });

  it('rechaza otros comercios', () => {
    expect(coincideNombre('Limón y Sal', 'Señor Limón')).toBe(false);
    expect(coincideNombre('Restaurante Lima', 'Tanta')).toBe(false);
    expect(coincideNombre('Pizza Hut', 'Papa Johns')).toBe(false);
  });
});

describe('elegirLugares', () => {
  it('se queda con los que coinciden y no están cerrados definitivamente', () => {
    const r = elegirLugares(
      [
        { id: ID, nombre: 'Tanta Larcomar', estado: 'OPERATIONAL' },
        { id: `${ID}x`, nombre: 'Tanta Jockey', estado: 'CLOSED_PERMANENTLY' },
        { id: `${ID}y`, nombre: 'Otro Lugar', estado: 'OPERATIONAL' },
        { id: ID, nombre: 'Tanta Larcomar', estado: 'OPERATIONAL' },
      ],
      'Tanta',
    );
    expect(r.ids).toEqual([ID]);
    expect(r.aceptados).toEqual(['Tanta Larcomar']);
    expect(r.descartados).toEqual(['Tanta Jockey', 'Otro Lugar']);
  });

  it('acepta también los nombres alternativos', () => {
    const candidatos = [{ id: ID, nombre: 'La Bistecca - Buffet Ilimitado San Isidro', estado: 'OPERATIONAL' }];
    expect(elegirLugares(candidatos, 'La Bistecca Pasta Grill').ids).toEqual([]);
    expect(elegirLugares(candidatos, 'La Bistecca Pasta Grill', ['La Bistecca']).ids).toEqual([ID]);
  });
});

describe('reglas revisadas', () => {
  it('excluye, exige o pide el nombre exacto', () => {
    const c = (nombre: string) => [{ id: ID, nombre, estado: 'OPERATIONAL' }];
    expect(elegirLugares(c('Caldo Panchita'), 'Panchita', [], { excluir: 'caldo' }).ids).toEqual([]);
    expect(elegirLugares(c('Panchita - Miraflores'), 'Panchita', [], { excluir: 'caldo' }).ids).toEqual([ID]);
    expect(elegirLugares(c('Market 770'), 'The Market', [], { requerir: 'intercontinental' }).ids).toEqual([]);
    expect(elegirLugares(c("D' Nina"), 'NINA', [], { exacto: true }).ids).toEqual([]);
    expect(elegirLugares(c('Nina Restaurant'), 'NINA', [], { exacto: true }).ids).toEqual([ID]);
  });
});

describe('reglas por dirección', () => {
  const c = (nombre: string, direccion: string, id = ID) => ({ id, nombre, estado: 'OPERATIONAL', direccion });

  it('exige la dirección además del nombre', () => {
    const r = elegirLugares([c('Nina', 'Calle Alcanfores 1332, Miraflores'), c('Nina', 'Av. Perú 5, SMP', `${ID}x`)], 'NINA', [], {
      direccion: 'alcanfores 1332',
    });
    expect(r.ids).toEqual([ID]);
  });

  it('acepta por dirección investigada aunque el nombre sea otro', () => {
    const r = elegirLugares([c('Balboa', 'Av. Vasco Núñez de Balboa 737, Miraflores')], 'Kion', [], {
      aceptarDireccion: 'balboa 737',
    });
    expect(r.ids).toEqual([ID]);
    expect(r.aceptados).toEqual(['Balboa · Av. Vasco Núñez de Balboa 737, Miraflores']);
  });
});

describe('validarLugares', () => {
  it('guarda solo place_id válidos y sin repetir', () => {
    expect(
      validarLugares({ restaurantes: { tanta: { placeIds: [ID, ID, 'x', 3] }, vacio: { placeIds: [] }, malo: 'no' } }),
    ).toEqual({ tanta: [ID] });
    expect(validarLugares(null)).toEqual({});
  });
});
