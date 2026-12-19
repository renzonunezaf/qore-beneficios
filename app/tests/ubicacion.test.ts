/**
 * Pruebas de la ubicación por distritos (src/lib/ubicacion.ts).
 */
import { describe, expect, it } from 'vitest';
import { distritoDeSede, distritoEnTexto, distritosDe, localesDe, textoUbicacion, ubicacionDe, viaDeSede } from '@/lib/ubicacion';
import type { ContactoInvestigado } from '@/types/contactos';
import { crearBeneficio } from './fabrica';

const F = 'https://x.pe';
const contacto = (sedes: Array<{ nombre?: string | null; direccion?: string | null }>): ContactoInvestigado => ({
  comercio: 'X',
  sitioWeb: null,
  carta: null,
  telefonos: [],
  correo: null,
  redes: {},
  reservas: null,
  sedesLima: sedes.map((s) => ({ nombre: s.nombre ?? null, direccion: s.direccion ?? null, fuente: F })),
  notas: null,
});

describe('distritoEnTexto', () => {
  it('reconoce distritos sin importar tildes ni mayúsculas', () => {
    expect(distritoEnTexto('Av. Brasil 123, BREÑA')).toBe('Breña');
    expect(distritoEnTexto('Jr. X, Jesus Maria')).toBe('Jesús María');
  });

  it('prefiere el nombre más largo', () => {
    expect(distritoEnTexto('San Juan de Miraflores')).toBe('San Juan de Miraflores');
    expect(distritoEnTexto('Santiago de Surco')).toBe('Surco');
  });

  it('no confunde palabras parciales ni la ciudad de Lima', () => {
    expect(distritoEnTexto('Av. Primavera 1200, Lima')).toBeNull();
    expect(distritoEnTexto('Calle Atenas 300')).toBeNull();
  });

  it('reconoce centros comerciales de un solo distrito', () => {
    expect(distritoEnTexto('Larcomar, local 12')).toBe('Miraflores');
    expect(distritoEnTexto('Jockey Plaza')).toBe('Surco');
  });
});

describe('distritoDeSede', () => {
  it('busca desde el final de la dirección (el distrito va al final, no la calle)', () => {
    expect(distritoDeSede({ nombre: null, direccion: 'Av. Miraflores 200, San Isidro', fuente: F })).toBe('San Isidro');
  });

  it('usa el nombre de la sede si la dirección no trae distrito', () => {
    expect(distritoDeSede({ nombre: 'La Molina', direccion: null, fuente: F })).toBe('La Molina');
  });

  it('sin coincidencias no adivina', () => {
    expect(distritoDeSede({ nombre: 'Chacarilla', direccion: null, fuente: F })).toBeNull();
  });
});

describe('localesDe y viaDeSede', () => {
  it('etiqueta por distrito y agrega la calle si el distrito se repite', () => {
    const l = localesDe(
      contacto([
        { direccion: 'Av. Larco 1150, Miraflores' },
        { direccion: 'Calle Berlín 168, Miraflores' },
        { direccion: 'Av. San Luis 2050, San Borja' },
      ]),
    );
    expect(l.map((x) => x.etiqueta)).toEqual(['Miraflores (Av. Larco)', 'Miraflores (Calle Berlín)', 'San Borja']);
  });

  it('sin dirección usa el nombre de la sede sin el distrito', () => {
    const l = localesDe(contacto([{ nombre: 'San Isidro - Conquistadores' }, { nombre: 'San Isidro - Prescott' }]));
    expect(l.map((x) => x.etiqueta)).toEqual(['San Isidro (Conquistadores)', 'San Isidro (Prescott)']);
  });

  it('sin distrito reconocido muestra el nombre; repetidos se numeran', () => {
    const l = localesDe(
      contacto([{ nombre: 'Sede Principal' }, { nombre: 'Sede Principal' }, { direccion: 'Av. Larco 1, Miraflores' }, { direccion: 'Av. Larco 9, Miraflores' }]),
    );
    // Misma calle: se distingue por el número; sin datos, se numera.
    expect(l.map((x) => x.etiqueta)).toEqual(['Miraflores (Av. Larco 1)', 'Miraflores (Av. Larco 9)', 'Sede Principal', 'Sede Principal · 2']);
  });

  it('quita el número de la calle', () => {
    expect(viaDeSede({ nombre: null, direccion: 'Av. José Larco N° 1150, Miraflores', fuente: F }, 'Miraflores')).toBe('Av. José Larco');
  });
});

describe('ubicacionDe y textoUbicacion', () => {
  const c = contacto([
    { direccion: 'Av. Conquistadores 299, San Isidro' },
    { direccion: 'Av. Prescott 415, San Isidro' },
    { nombre: 'La Molina' },
    { direccion: 'Av. Larco 100, Miraflores' },
  ]);

  it('distritos únicos en orden de aparición', () => {
    expect(distritosDe(c)).toEqual(['San Isidro', 'La Molina', 'Miraflores']);
  });

  it('los distritos reemplazan a Lima; las otras ciudades se mantienen', () => {
    const u = ubicacionDe(crearBeneficio({ ciudades: ['Arequipa', 'Lima'] }), c);
    expect(u).toEqual({ distritos: ['San Isidro', 'La Molina', 'Miraflores'], ciudades: ['Arequipa'] });
    expect(textoUbicacion(u, 2)).toEqual({
      corto: 'San Isidro, La Molina +1 · Arequipa',
      completo: 'San Isidro, La Molina, Miraflores · Arequipa',
    });
  });

  it('sin locales investigados quedan las ciudades del catálogo', () => {
    const u = ubicacionDe(crearBeneficio({ ciudades: ['Lima'] }), null);
    expect(u).toEqual({ distritos: [], ciudades: ['Lima'] });
    expect(textoUbicacion(u, 2).corto).toBe('Lima');
  });

  it('beneficios fuera de Lima no usan distritos', () => {
    expect(ubicacionDe(crearBeneficio({ ciudades: ['Cusco'] }), c).distritos).toEqual([]);
  });
});
