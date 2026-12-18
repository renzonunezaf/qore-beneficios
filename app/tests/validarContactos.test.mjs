/**
 * Pruebas de la validación de carta y contactos investigados (scripts/lib/validar-contactos.mjs).
 */
import { describe, expect, it } from 'vitest';
import { normalizarTelefono, redValida, urlSegura, validarEntrada } from '../scripts/lib/validar-contactos.mjs';

const F = 'https://restaurante.pe/contacto';

describe('normalizarTelefono', () => {
  it.each([
    ['+51 987 654 321', '+51987654321', 'celular'],
    ['987-654-321', '+51987654321', 'celular'],
    ['0051987654321', '+51987654321', 'celular'],
    ['51987654321', '+51987654321', 'celular'],
    ['5123456', '+5115123456', 'fijo'],
    ['(01) 475-3404', '+5114753404', 'fijo'],
    ['+51 1 4753404', '+5114753404', 'fijo'],
    ['475 3404', '+5114753404', 'fijo'],
    ['(054) 123456', '+5154123456', 'fijo'],
    ['12345', null, null],
    ['+51 987 654', null, null],
    ['+1 305 555 0101', null, null],
  ])('%s → %s', (entrada, numero, tipo) => {
    const r = normalizarTelefono(entrada);
    expect(r?.numero ?? null).toBe(numero);
    expect(r?.tipo ?? null).toBe(tipo);
  });

  it('rechaza textos que no son números', () => {
    expect(normalizarTelefono('llamar al local')).toBeNull();
    expect(normalizarTelefono(null)).toBeNull();
  });
});

describe('urlSegura y redValida', () => {
  it('solo acepta http(s) y bloquea dominios marcados', () => {
    expect(urlSegura('https://kauza.com.pe/carta.pdf')).toBe('https://kauza.com.pe/carta.pdf');
    expect(urlSegura('https://kauza.pe/')).toBeNull(); // otro negocio con el mismo nombre
    expect(urlSegura('javascript:alert(1)')).toBeNull();
    expect(urlSegura('https://www.bonbeef.pe/')).toBeNull();
    expect(urlSegura('https://tienda.bonbeef.pe/x')).toBeNull();
  });

  it('exige el dominio de cada red', () => {
    expect(redValida('instagram', 'https://www.instagram.com/senorlimon')).toBe('https://www.instagram.com/senorlimon');
    expect(redValida('instagram', 'https://instagr.am.falso.com/x')).toBeNull();
    expect(redValida('facebook', 'https://m.facebook.com/x')).toBe('https://m.facebook.com/x');
  });
});

describe('validarEntrada', () => {
  it('normaliza teléfonos, deduce el tipo y limita WhatsApp a celulares', () => {
    const { entrada } = validarEntrada(
      {
        telefonos: [
          { numero: '987654321', tipo: 'fijo', whatsapp: true, uso: 'reservas', fuente: F },
          { numero: '(01) 4753404', tipo: 'celular', whatsapp: true, uso: 'raro', fuente: F },
          { numero: '+51 987 654 321', whatsapp: false, fuente: F },
        ],
      },
      'Prueba',
    );
    expect(entrada.telefonos).toEqual([
      { numero: '+51987654321', tipo: 'celular', whatsapp: true, uso: 'reservas', sede: null, fuente: F },
      { numero: '+5114753404', tipo: 'fijo', whatsapp: false, uso: 'general', sede: null, fuente: F },
    ]);
  });

  it('descarta datos sin fuente y lo informa', () => {
    const { entrada, problemas } = validarEntrada(
      { carta: { url: 'https://x.pe/carta.pdf', tipo: 'pdf', oficial: true }, telefonos: [{ numero: '987654321' }] },
      'Prueba',
    );
    expect(entrada).toBeNull();
    expect(problemas.some((p) => p.includes('carta sin fuente'))).toBe(true);
  });

  it('conserva la carta con su tipo y marca de oficial (por defecto no oficial)', () => {
    const { entrada } = validarEntrada(
      { carta: { url: 'https://www.rappi.com.pe/x', tipo: 'inventado', fuente: F } },
      'Prueba',
    );
    expect(entrada.carta).toEqual({ url: 'https://www.rappi.com.pe/x', tipo: 'otro', oficial: false, fuente: F, notas: null });
  });

  it('respeta null: sin datos útiles no hay entrada', () => {
    const { entrada } = validarEntrada({ sitioWeb: null, carta: null, telefonos: [], redes: {} }, 'Prueba');
    expect(entrada).toBeNull();
  });
});
