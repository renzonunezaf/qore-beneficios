import { describe, expect, it } from 'vitest';
import { FILTROS_INICIALES } from '@/config/filtros';
import { diaDeSemana, evaluarDia, interpretarDias } from '@/lib/dias';
import { cumpleFiltros } from '@/lib/filtros';
import { crearBeneficio } from './fabrica';

// 2026-12-15 es martes; 2026-12-19 sábado; 2026-12-20 domingo.
const MARTES = '2026-12-15';
const SABADO = '2026-12-19';
const DOMINGO = '2026-12-20';

const conDias = (diasYHorarios: string[], condiciones: string[] = diasYHorarios) =>
  crearBeneficio({ restricciones: { diasYHorarios }, condiciones });

describe('diaDeSemana', () => {
  it('calcula el día sin desfase de zona horaria', () => {
    expect(diaDeSemana(MARTES)).toBe(2);
    expect(diaDeSemana(DOMINGO)).toBe(0);
  });
});

describe('interpretarDias', () => {
  it('reconoce rangos', () => {
    expect([...(interpretarDias(['Válido de lunes a viernes.']).permitidos ?? [])].sort()).toEqual([1, 2, 3, 4, 5]);
  });
  it('reconoce rangos que cruzan el domingo y "únicamente los X"', () => {
    expect([...(interpretarDias(['Válido de viernes a domingo.']).permitidos ?? [])].sort()).toEqual([0, 5, 6]);
    expect([...(interpretarDias(['Válido únicamente los Martes.']).permitidos ?? [])]).toEqual([2]);
  });
  it('reconoce exclusiones', () => {
    expect([...interpretarDias(['Descuento no válido domingos.']).excluidos]).toEqual([0]);
  });
  it('ignora rangos dentro de listas de exclusiones de consumo', () => {
    const r = interpretarDias(['El descuento no es válido para la carta de almuerzos de lunes a viernes.']);
    expect(r.permitidos).toBeNull();
    expect(r.dudosas).toBe(true);
  });
  it('detecta horarios', () => {
    expect(interpretarDias(['Válido de lunes a viernes de 12pm a 4pm.']).conHorario).toBe(true);
  });
});

describe('evaluarDia', () => {
  it('sin restricciones en una ficha publicada: aplica', () => {
    expect(evaluarDia(crearBeneficio(), MARTES).estado).toBe('aplica');
  });

  it('sin ficha publicada: no indica (no se afirma que aplique)', () => {
    expect(evaluarDia(crearBeneficio({ fichaPublicada: false }), MARTES).estado).toBe('noIndica');
  });

  it('fecha excluida explícitamente', () => {
    const b = crearBeneficio({ restricciones: { fechasExcluidas: ['2026-12-24'] } });
    expect(evaluarDia(b, '2026-12-24').estado).toBe('excluida');
    expect(evaluarDia(b, '2026-12-23').estado).toBe('aplica');
  });

  it('fuera de vigencia', () => {
    const b = crearBeneficio({ vigencia: { desde: '2026-10-01', hastaEfectiva: '2026-12-31' } });
    expect(evaluarDia(b, '2027-01-02').estado).toBe('excluida');
    expect(evaluarDia(b, '2026-09-30').estado).toBe('excluida');
  });

  it('día de la semana no permitido', () => {
    const b = conDias(['Válido únicamente los Martes dentro de la vigencia.']);
    expect(evaluarDia(b, MARTES).estado).toBe('aplica');
    const sabado = evaluarDia(b, SABADO);
    expect(sabado.estado).toBe('excluida');
    expect(sabado.textos).toContain('Válido únicamente los Martes dentro de la vigencia.');
  });

  it('día excluido', () => {
    expect(evaluarDia(conDias(['Descuento no válido domingos.']), DOMINGO).estado).toBe('excluida');
    expect(evaluarDia(conDias(['Descuento no válido domingos.']), SABADO).estado).toBe('aplica');
  });

  it('vale el día pero con horario', () => {
    expect(evaluarDia(conDias(['Válido de lunes a viernes de 12pm a 4pm.']), MARTES).estado).toBe('horario');
  });

  it('texto no interpretable: revisar (no se oculta)', () => {
    const b = conDias(['Martes Sin Límite.']);
    expect(evaluarDia(b, SABADO).estado).toBe('revisar');
  });

  it('aviso de feriados sin fechas: revisar', () => {
    const b = crearBeneficio({ condiciones: ['Promoción no válida en feriados.'] });
    const r = evaluarDia(b, MARTES);
    expect(r.estado).toBe('revisar');
    expect(r.textos).toEqual(['Promoción no válida en feriados.']);
  });

  it('aviso de feriados con fechas concretas: se usan las fechas, no se pide revisar', () => {
    const b = crearBeneficio({
      condiciones: ['No válido para feriados ni días festivos (08.12.2026 y 25.12.2026).'],
      restricciones: { fechasExcluidas: ['2026-12-08', '2026-12-25'] },
    });
    expect(evaluarDia(b, '2026-12-20').estado).toBe('aplica');
    expect(evaluarDia(b, '2026-12-25').estado).toBe('excluida');
  });

  it('"incluido feriados" no es una restricción', () => {
    expect(evaluarDia(conDias(['Promoción válida de lunes a domingo incluido feriados.']), DOMINGO).estado).toBe('aplica');
  });
});

describe('filtro "día de la salida"', () => {
  const ctx = { hoy: '2026-12-10', nivel: null };
  it('oculta solo los excluidos', () => {
    const f = { ...FILTROS_INICIALES, fecha: SABADO };
    expect(cumpleFiltros(conDias(['Válido únicamente los Martes.']), f, ctx)).toBe(false);
    expect(cumpleFiltros(conDias(['Martes Sin Límite.']), f, ctx)).toBe(true);
    expect(cumpleFiltros(crearBeneficio({ fichaPublicada: false }), f, ctx)).toBe(true);
  });
});
