/**
 * Pruebas de la ubicación por distritos (src/lib/ubicacion.ts).
 */
import { describe, expect, it } from 'vitest';
import { distritoDeSede, distritoEnTexto, distritosDe, textoUbicacion, ubicacionDe } from '@/lib/ubicacion';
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
