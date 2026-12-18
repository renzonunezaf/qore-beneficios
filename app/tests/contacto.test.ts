import { describe, expect, it } from 'vitest';
import { segmentarContacto } from '@/lib/contacto';
import { CARGA } from '@/lib/datos';
import { urlCarta, urlMaps, urlMapsCercaDeMi } from '@/lib/enlaces';

const enlazados = (t: string) => segmentarContacto(t).filter((s) => s.tipo !== 'texto');

describe('segmentarContacto', () => {
  it('celulares: llamada y WhatsApp con código de Perú', () => {
    const [a, b] = enlazados('Pedidos a los números 988128511 y 938 240 246 vía WhatsApp.');
    expect(a).toEqual({ tipo: 'telefono', texto: '988128511', tel: 'tel:+51988128511', whatsapp: 'https://wa.me/51988128511' });
    expect(b).toMatchObject({ texto: '938 240 246', tel: 'tel:+51938240246' });
  });

  it('fijos con código de ciudad: solo llamada', () => {
    const [a] = enlazados('Comunicarse al (01) 4753404.');
    expect(a).toEqual({ tipo: 'telefono', texto: '(01) 4753404', tel: 'tel:+5114753404', whatsapp: null });
  });

  it('correos y enlaces', () => {
    const s = enlazados('Escribe a reservas@resto.pe o entra a www.resto.pe/carta.');
    expect(s).toEqual([
      { tipo: 'correo', texto: 'reservas@resto.pe', href: 'mailto:reservas@resto.pe' },
      { tipo: 'enlace', texto: 'www.resto.pe/carta', href: 'https://www.resto.pe/carta' },
    ]);
  });

  it('conserva el texto original completo', () => {
    const texto = 'Para realizar los pedidos: (01) 2249224 y 914290000.';
    expect(segmentarContacto(texto).map((s) => s.texto).join('')).toBe(texto);
  });

  it('no confunde montos, fechas ni números largos con teléfonos', () => {
    expect(enlazados('Válido hasta el 31/12/2026 con tope de S/ 120.')).toEqual([]);
    expect(enlazados('Código 99912345678 de la promoción.')).toEqual([]);
  });
});

describe('contactos reales del dataset', () => {
  const oraciones = CARGA.ok ? CARGA.dataset.beneficios.flatMap((b) => b.contacto) : [];

  it('conservan el texto y enlazan todos los celulares de 9 dígitos', () => {
    expect(oraciones.length).toBeGreaterThan(0);
    for (const o of oraciones) {
      const segmentos = segmentarContacto(o);
      expect(segmentos.map((s) => s.texto).join('')).toBe(o);
      const celulares = o.match(/(?<!\d)9\d{2}[\s-]?\d{3}[\s-]?\d{3}(?!\d)/g) ?? [];
      const enlazadosComoTelefono = segmentos.filter((s) => s.tipo === 'telefono' && s.whatsapp).length;
      expect(enlazadosComoTelefono).toBe(celulares.length);
    }
  });
});

describe('enlaces externos', () => {
  it('codifican la búsqueda con comercio, ciudad y país', () => {
    expect(urlMaps('Pizza & Co', 'Lima')).toBe('https://www.google.com/maps/search/?api=1&query=Pizza%20%26%20Co%20Lima%20Per%C3%BA');
    expect(urlMapsCercaDeMi('Ache')).toBe('https://www.google.com/maps/search/?api=1&query=Ache');
    expect(urlCarta('Ache', null)).toContain('Ache%20carta');
  });
});
