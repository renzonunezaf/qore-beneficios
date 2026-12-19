import { describe, expect, it } from 'vitest';
// @ts-expect-error módulo JavaScript del script de publicación (sin tipos)
import { calleYNumero, coincideSede, nombreCoincide, nombresDe, verificarLugar } from '../scripts/lib/verificarLugares.mjs';

describe('nombre del local en Google', () => {
  it('acepta el nombre completo, con sucursal después', () => {
    expect(nombreCoincide('Café de Lima', ['Café de Lima'])).toBe(true);
    expect(nombreCoincide('Tanta - Larcomar', ['Tanta'])).toBe(true);
    expect(nombreCoincide('KFC Benavides', ['KFC'])).toBe(true);
    expect(nombreCoincide("Papa John's Pizza", ['Papa Johns'])).toBe(true);
    expect(nombreCoincide('Restaurante José Antonio', ['José Antonio'])).toBe(true);
  });

  it('rechaza otro negocio con un número que el comercio no tiene', () => {
    expect(nombreCoincide('Cafe de Lima 2', ['Café de Lima'])).toBe(false);
  });

  it('rechaza otro negocio con palabras antes del nombre', () => {
    expect(nombreCoincide('Pollería La Nacional', ['La Nacional'])).toBe(false);
    expect(nombreCoincide('Chifa Tanta', ['Tanta'])).toBe(false);
  });

  it('acepta un nombre que el BCP escribe distinto (espacios, "&", "y")', () => {
    expect(nombreCoincide('La 73', ['La73 de Barranco'])).toBe(false);
    expect(nombreCoincide('La73', ['La73'])).toBe(true);
    expect(nombreCoincide("D'Tinto y Bife", ["D' Tinto & Bife"])).toBe(true);
  });

  it('acepta el comienzo del nombre del comercio, pero no una palabra suelta corta', () => {
    expect(nombreCoincide('Issei', ['ISSEI Cocina Nikkei'])).toBe(true);
    expect(nombreCoincide('Chifa Lung Fung', ['Restaurant Chifa Lung Fung'])).toBe(true);
    expect(nombreCoincide('Nikkei', ['ISSEI Cocina Nikkei'])).toBe(false);
    expect(nombreCoincide('Café', ['Café de Lima'])).toBe(false);
  });

  it('usa el nombre sin la ciudad y los alias', () => {
    const nombres = nombresDe('La Cava del Asador Arequipa', ['Arequipa'], ['La Cava']);
    expect(nombres).toEqual(['La Cava del Asador Arequipa', 'La Cava del Asador', 'La Cava']);
    expect(nombreCoincide('La Cava del Asador', nombres)).toBe(true);
  });
});

describe('dirección del local frente a las sedes investigadas', () => {
  it('toma la calle y el número del tramo que los tiene', () => {
    expect(calleYNumero('Av. Angamos Oeste 1003, Miraflores, Lima')).toEqual({ numeros: ['1003'], calle: ['angamos'] });
    expect(calleYNumero('Jockey Plaza, Av. Javier Prado Este 4200, Surco')?.numeros).toEqual(['4200']);
    expect(calleYNumero('Larcomar, Miraflores')).toBeNull();
  });

  it('coincide con el mismo número y la misma calle, aunque Google la escriba distinto', () => {
    expect(coincideSede('Av. Angamos Oeste 1003, Miraflores 15074, Perú', 'Av. Angamos Oeste 1003, Miraflores, Lima')).toBe(true);
    expect(coincideSede('Av. José Larco 1150, Miraflores 15074', 'Av. Larco 1150, Miraflores')).toBe(true);
    expect(coincideSede('Jr. García y García 181, Barranco 15063', 'Av. 28 de Julio 888, Miraflores, Lima')).toBe(false);
    expect(coincideSede('Av. Larco 888, Miraflores', 'Av. 28 de Julio 888, Miraflores, Lima')).toBe(false);
  });
});

describe('casos reales del informe de verificación', () => {
  it('acepta códigos de tienda pero no un número corto suelto', () => {
    expect(nombreCoincide('Pizza Hut 019 - Larco', ['Pizza Hut'])).toBe(true);
    expect(nombreCoincide('Burger King Miraflores | 8462', ['Burger King'])).toBe(true);
    expect(nombreCoincide('Cafe de Lima 2', ['Café de Lima'])).toBe(false);
  });

  it('acepta otro número de la misma cuadra', () => {
    expect(coincideSede('Av. Primavera 1067, San Borja 15037', 'Av. Primavera 1065 Chacarilla, San Borja, Lima')).toBe(true);
    expect(coincideSede('Av. Primavera 1500, San Borja 15037', 'Av. Primavera 1065 Chacarilla, San Borja, Lima')).toBe(false);
  });

  it('no confunde el número del nombre de la calle con el del local', () => {
    expect(coincideSede('Av. 28 de Julio 500, Miraflores', 'Av. 28 de Julio 888, Miraflores, Lima')).toBe(false);
    expect(coincideSede('Av. 28 de Julio 880, Miraflores', 'Av. 28 de Julio 888, Miraflores, Lima')).toBe(true);
    expect(calleYNumero('Strip Mall El Paso 28 de Julio, 2do nivel')).toBeNull();
  });

  it('entiende calles con número por nombre, abreviaturas y direcciones sin número', () => {
    expect(coincideSede('Calle 21 961, C. 21 793, San Isidro 15036', 'Calle 21 N° 961, Urb. Corpac · San Isidro')).toBe(true);
    expect(coincideSede('Jirón Cdad. Real 285, Santiago de Surco', 'Jirón Ciudad Real 285')).toBe(true);
    expect(coincideSede('Av. Gral. Mendiburu, Miraflores 15074', 'Av. General Mendiburu 1007, Miraflores')).toBe(true);
  });

  it('no acepta por palabras comunes como "plaza" o "este"', () => {
    expect(coincideSede('Real Plaza Centro Civico, Av. Garcilaso de la Vega 1337', 'Av. Javier Prado Este Nro. 4200 C.C. Jockey Plaza')).toBe(false);
  });
});

describe('veredicto de cada local', () => {
  const cafeDeLima = {
    nombres: ['Café de Lima'],
    sedes: ['Av. Angamos Oeste 1003, Miraflores, Lima', 'Av. 28 de Julio 888, Miraflores, Lima'],
    sedesCompletas: true,
  };

  it('acepta el local que está en una sede investigada', () => {
    const r = verificarLugar({ nombre: 'Café de Lima', direccion: 'Av. Angamos Oeste 1003, Miraflores', estado: 'OPERATIONAL', enLima: true }, cafeDeLima);
    expect(r).toEqual({ valido: true, motivo: 'sede' });
  });

  it('descarta un negocio de nombre parecido fuera de sus sedes', () => {
    const r = verificarLugar({ nombre: 'Cafe de Lima 2', direccion: 'Jr. García y García 181, Barranco', estado: 'OPERATIONAL', enLima: true }, cafeDeLima);
    expect(r.valido).toBe(false);
  });

  it('con la lista completa, descarta aunque el nombre sea igual', () => {
    const r = verificarLugar({ nombre: 'Café de Lima', direccion: 'Av. Petit Thouars 5000, Miraflores', estado: 'OPERATIONAL', enLima: true }, cafeDeLima);
    expect(r).toEqual({ valido: false, motivo: 'fuera de sus sedes' });
  });

  it('con una sede sin número (centro comercial), decide el nombre', () => {
    const conMall = { ...cafeDeLima, sedes: [...cafeDeLima.sedes, 'Larcomar, Miraflores'] };
    const r = verificarLugar({ nombre: 'Café de Lima Larcomar', direccion: 'Malecón de la Reserva 610, Miraflores', estado: 'OPERATIONAL', enLima: true }, conMall);
    expect(r).toEqual({ valido: true, motivo: 'nombre' });
  });

  it('con la lista incompleta o fuera de Lima, decide el nombre', () => {
    const cadena = { nombres: ['KFC'], sedes: ['Av. Larco 1150, Miraflores'], sedesCompletas: false };
    expect(verificarLugar({ nombre: 'KFC Benavides', direccion: 'Av. Benavides 1500, Surco', estado: 'OPERATIONAL', enLima: true }, cadena).valido).toBe(true);
    const fuera = verificarLugar({ nombre: 'Café de Lima', direccion: 'Calle Mercaderes 200, Arequipa', estado: 'OPERATIONAL', enLima: false }, cafeDeLima);
    expect(fuera).toEqual({ valido: true, motivo: 'nombre' });
  });

  it('acepta la dirección revisada a mano y descarta los cerrados', () => {
    const kion = { nombres: ['Kion'], sedes: [], sedesCompletas: false, regla: { aceptarDireccion: 'balboa 737' } };
    expect(verificarLugar({ nombre: 'Balboa', direccion: 'Av. Vasco Núñez de Balboa 737', estado: 'OPERATIONAL', enLima: true }, kion).motivo).toBe('direccion revisada');
    expect(verificarLugar({ nombre: 'Kion', direccion: null, estado: 'CLOSED_PERMANENTLY', enLima: true }, kion)).toEqual({ valido: false, motivo: 'cerrado' });
  });
});
