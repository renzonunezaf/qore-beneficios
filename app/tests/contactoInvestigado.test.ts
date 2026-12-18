/**
 * Pruebas de la presentación de contactos investigados y de la validación al cargar.
 */
import { describe, expect, it } from 'vitest';
import {
  enlaceWhatsapp,
  formatearBytes,
  formatearTelefono,
  investigadoDe,
  urlCopia,
  whatsappPrincipal,
} from '@/lib/contactoInvestigado';
import { validarContactos, validarIndiceCartas } from '@/lib/contactosInvestigados';
import type { TelefonoInvestigado } from '@/types/contactos';
import { crearBeneficio as beneficio } from './fabrica';

const tel = (numero: string, extra: Partial<TelefonoInvestigado> = {}): TelefonoInvestigado => ({
  numero,
  tipo: numero.startsWith('+519') ? 'celular' : 'fijo',
  whatsapp: false,
  uso: 'general',
  sede: null,
  fuente: 'https://x.pe',
  ...extra,
});

describe('formatearTelefono', () => {
  it('da formato peruano a celulares y fijos', () => {
    expect(formatearTelefono('+51987654321')).toBe('987 654 321');
    expect(formatearTelefono('+5114753404')).toBe('(01) 475 3404');
    expect(formatearTelefono('+5154123456')).toBe('(054) 123 456');
  });

  it('deja intacto lo que no reconoce', () => {
    expect(formatearTelefono('+1305555')).toBe('+1305555');
  });
});

describe('whatsappPrincipal', () => {
  it('prefiere el de reservas, luego el general y al final el de delivery', () => {
    const r = whatsappPrincipal([
      tel('+51911111111', { whatsapp: true, uso: 'delivery' }),
      tel('+51922222222', { whatsapp: true, uso: 'general' }),
      tel('+51933333333', { whatsapp: true, uso: 'reservas' }),
    ]);
    expect(r?.numero).toBe('+51933333333');
  });

  it('es null si ningún número atiende por WhatsApp', () => {
    expect(whatsappPrincipal([tel('+51911111111'), tel('+5114753404')])).toBeNull();
  });

  it('arma el enlace de WhatsApp sin el +', () => {
    expect(enlaceWhatsapp('+51987654321')).toBe('https://wa.me/51987654321');
  });
});

describe('copias y búsqueda', () => {
  it('codifica la ruta de la copia sin perder las carpetas', () => {
    const v = { archivo: 'senor-limon/2026-12-18-ab12cd34.pdf', formato: 'pdf' as const, bytes: 1, huella: 'h', descargadaEn: 'x' };
    expect(urlCopia(v)).toBe('/copias-cartas/senor-limon/2026-12-18-ab12cd34.pdf');
  });

  it('formatea el peso', () => {
    expect(formatearBytes(850 * 1024)).toBe('850 KB');
    // es-PE usa punto decimal.
    expect(formatearBytes(2.4 * 1024 * 1024)).toBe('2.4 MB');
  });

  it('encuentra los datos por el nombre normalizado del comercio', () => {
    const contacto = validarContactos({
      restaurantes: { 'senor limon': { comercio: 'Señor Limón', telefonos: [], redes: {}, sedesLima: [] } },
    }).restaurantes;
    const r = investigadoDe(beneficio({ comercio: 'Señor  Limón' }), contacto, {});
    expect(r.contacto?.comercio).toBe('Señor Limón');
    expect(r.copia).toBeNull();
  });
});

describe('validación al cargar', () => {
  it('descarta teléfonos mal formados y enlaces que no son http(s)', () => {
    const { restaurantes } = validarContactos({
      restaurantes: {
        a: {
          comercio: 'A',
          sitioWeb: { url: 'javascript:alert(1)', fuente: 'https://a.pe' },
          carta: { url: 'https://a.pe/carta.pdf', fuente: 'https://a.pe', tipo: 'pdf', oficial: true },
          telefonos: [
            { numero: '987654321', fuente: 'https://a.pe' },
            { numero: '+51987654321', tipo: 'celular', whatsapp: true, fuente: 'https://a.pe' },
            { numero: '+5114753404', tipo: 'fijo', whatsapp: true, fuente: 'https://a.pe' },
          ],
          redes: { instagram: 'https://instagram.com/a', facebook: 'ftp://x' },
          sedesLima: [
            { direccion: 'Av. Larco 123', fuente: 'https://a.pe' },
            { nombre: 'La Rambla', fuente: 'https://a.pe' },
            { direccion: '', fuente: 'https://a.pe' },
          ],
        },
      },
    });
    const a = restaurantes.a!;
    expect(a.sitioWeb).toBeNull();
    expect(a.carta?.tipo).toBe('pdf');
    expect(a.telefonos.map((t) => [t.numero, t.whatsapp])).toEqual([
      ['+51987654321', true],
      ['+5114753404', false],
    ]);
    expect(a.redes).toEqual({ instagram: 'https://instagram.com/a' });
    expect(a.sedesLima.map((s) => s.direccion ?? s.nombre)).toEqual(['Av. Larco 123', 'La Rambla']);
  });

  it('no acepta rutas de copia que salgan de la carpeta', () => {
    const { cartas } = validarIndiceCartas({
      cartas: {
        a: {
          url: 'https://a.pe/carta.pdf',
          tipo: 'pdf',
          estado: 'ok',
          versiones: [
            { archivo: '../../secreto.pdf', formato: 'pdf', bytes: 1, huella: 'h', descargadaEn: 'x' },
            { archivo: 'a/2026-12-18-ab.pdf', formato: 'pdf', bytes: 1, huella: 'h', descargadaEn: 'x' },
            { archivo: 'a/pagina.html', formato: 'html', bytes: 1, huella: 'h', descargadaEn: 'x' },
          ],
        },
      },
    });
    expect(cartas.a!.versiones.map((v) => v.archivo)).toEqual(['a/2026-12-18-ab.pdf']);
  });
});
