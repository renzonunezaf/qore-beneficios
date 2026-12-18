import { describe, expect, it } from 'vitest';
import { CARGA, validarDataset } from '@/lib/datos';
import { crearBeneficio } from './fabrica';

const meta = { fechaReferenciaVigencia: '2026-12-18' };

describe('validarDataset', () => {
  it('acepta el dataset real del proyecto', () => {
    expect(CARGA.ok).toBe(true);
    if (CARGA.ok) expect(CARGA.dataset.beneficios.length).toBeGreaterThan(0);
  });

  it('acepta beneficios con campos en null (sin ficha publicada)', () => {
    const r = validarDataset({ meta, beneficios: [crearBeneficio({ fichaPublicada: false })] });
    expect(r.ok).toBe(true);
  });

  it('rechaza un archivo sin lista de beneficios', () => {
    const r = validarDataset({ meta });
    expect(r.ok).toBe(false);
  });

  it('informa el campo con formato inesperado', () => {
    const malo = { ...crearBeneficio(), modalidad: { salon: 'sí', paraLlevar: null, delivery: null, texto: [] } };
    const r = validarDataset({ meta, beneficios: [malo] });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errores.join(' ')).toContain('modalidad.salon');
  });

  it('rechaza un tipo de descuento desconocido', () => {
    const malo = crearBeneficio({ descuento: { tipo: 'regalo' as never } });
    expect(validarDataset({ meta, beneficios: [malo] }).ok).toBe(false);
  });
});
