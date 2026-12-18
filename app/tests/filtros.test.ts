import { describe, expect, it } from 'vitest';
import { FILTROS_INICIALES } from '@/config/filtros';
import { contarFiltrosActivos, cumpleFiltros, filtrarBeneficios } from '@/lib/filtros';
import type { ContextoFiltro, Filtros } from '@/types/filtros';
import { crearBeneficio } from './fabrica';

const HOY = '2026-12-18';
const ctx: ContextoFiltro = { hoy: HOY, nivel: null };
const filtros = (cambios: Partial<Filtros> = {}): Filtros => ({ ...FILTROS_INICIALES, ...cambios });
const cumple = (b: ReturnType<typeof crearBeneficio>, f: Partial<Filtros>, c: Partial<ContextoFiltro> = {}) =>
  cumpleFiltros(b, filtros(f), { ...ctx, ...c });

describe('nivel Qore', () => {
  const b = crearBeneficio({ niveles: [2, 3] });
  it('sin nivel elegido muestra todo', () => expect(cumple(b, {})).toBe(true));
  it('filtra por el campo niveles', () => {
    expect(cumple(b, {}, { nivel: 3 })).toBe(true);
    expect(cumple(b, {}, { nivel: 4 })).toBe(false);
  });
});

describe('solo vigentes', () => {
  const vencido = crearBeneficio({ vigencia: { hastaEfectiva: '2026-09-30' } });
  const sinFecha = crearBeneficio({ vigencia: { hastaEfectiva: null } });
  it('oculta vencidos y los que no tienen fecha (no se puede afirmar que estén vigentes)', () => {
    expect(cumple(vencido, { soloVigentes: true })).toBe(false);
    expect(cumple(sinFecha, { soloVigentes: true })).toBe(false);
  });
  it('desactivado los muestra', () => {
    expect(cumple(vencido, { soloVigentes: false })).toBe(true);
    expect(cumple(sinFecha, { soloVigentes: false })).toBe(true);
  });
});

describe('ciudad', () => {
  const b = crearBeneficio({ ciudades: ['Lima', 'Cusco'] });
  it('basta con que aplique en una de las elegidas', () => {
    expect(cumple(b, { ciudades: ['Cusco', 'Piura'] })).toBe(true);
    expect(cumple(b, { ciudades: ['Piura'] })).toBe(false);
  });
});

describe('modalidad (tri-estado)', () => {
  const delivery = crearBeneficio({ modalidad: { salon: true, paraLlevar: false, delivery: true } });
  const soloSalon = crearBeneficio({ modalidad: { salon: true, paraLlevar: false, delivery: false } });
  const noIndica = crearBeneficio({ modalidad: { salon: null, paraLlevar: null, delivery: null } });

  it('muestra solo los que permiten la modalidad (true)', () => {
    expect(cumple(delivery, { modalidades: ['delivery'] })).toBe(true);
    expect(cumple(soloSalon, { modalidades: ['delivery'] })).toBe(false);
  });

  it('null no cuenta como permitido ni como excluido', () => {
    expect(cumple(noIndica, { modalidades: ['delivery'] })).toBe(false);
    expect(cumple(noIndica, { modalidades: ['delivery'], incluirModalidadNoIndica: true })).toBe(true);
  });

  it('"incluir no indica" no rescata a los que la excluyen (false)', () => {
    expect(cumple(soloSalon, { modalidades: ['delivery'], incluirModalidadNoIndica: true })).toBe(false);
  });

  it('varias modalidades: basta con una', () => {
    expect(cumple(soloSalon, { modalidades: ['delivery', 'salon'] })).toBe(true);
  });
});

describe('tipo de descuento y rango de porcentaje', () => {
  const p50 = crearBeneficio({ descuento: { tipo: 'porcentaje', valor: 50 } });
  const p20 = crearBeneficio({ descuento: { tipo: 'porcentaje', valor: 20 } });
  const fijo = crearBeneficio({ descuento: { tipo: 'precio_fijo_soles', valor: 54.9 } });
  const cortesia = crearBeneficio({ descuento: { tipo: 'cortesia', valor: null } });

  it('filtra por tipo', () => {
    expect(cumple(fijo, { tipos: ['precio_fijo_soles', 'cortesia'] })).toBe(true);
    expect(cumple(p50, { tipos: ['precio_fijo_soles', 'cortesia'] })).toBe(false);
  });

  it('rango completo no excluye nada, ni siquiera lo no porcentual', () => {
    expect([p50, p20, fijo, cortesia].every((b) => cumple(b, {}))).toBe(true);
  });

  it('rango acotado incluye los bordes y deja fuera lo no porcentual', () => {
    const f = { porcentajeMin: 30, porcentajeMax: 50 };
    expect(cumple(p50, f)).toBe(true);
    expect(cumple(p20, f)).toBe(false);
    expect(cumple(fijo, f)).toBe(false);
    expect(cumple(cortesia, f)).toBe(false);
  });
});

describe('uso', () => {
  const unico = crearBeneficio({ vigencia: { uso: 'unico' } });
  const sinDato = crearBeneficio({ vigencia: { uso: null } });
  it('filtra por uso; null solo aparece en "todos"', () => {
    expect(cumple(unico, { uso: 'unico' })).toBe(true);
    expect(cumple(unico, { uso: 'ilimitado' })).toBe(false);
    expect(cumple(sinDato, { uso: 'unico' })).toBe(false);
    expect(cumple(sinDato, { uso: 'ilimitado' })).toBe(false);
    expect(cumple(sinDato, { uso: 'todos' })).toBe(true);
  });
});

describe('Cuenta Sueldo', () => {
  const exclusivo = crearBeneficio({ exclusividad: { cuentaSueldo: true } });
  const abierto = crearBeneficio({ exclusividad: { cuentaSueldo: false } });
  const sinFicha = crearBeneficio({ fichaPublicada: false, exclusividad: { cuentaSueldo: false } });

  it('"sí" y "no" filtran por el valor', () => {
    expect(cumple(exclusivo, { cuentaSueldo: 'si' })).toBe(true);
    expect(cumple(abierto, { cuentaSueldo: 'si' })).toBe(false);
    expect(cumple(abierto, { cuentaSueldo: 'no' })).toBe(true);
  });

  it('sin ficha no se considera "no" exclusivo', () => {
    expect(cumple(sinFicha, { cuentaSueldo: 'no' })).toBe(false);
    expect(cumple(sinFicha, { cuentaSueldo: 'todos' })).toBe(true);
  });
});

describe('ficha publicada', () => {
  const con = crearBeneficio({ fichaPublicada: true });
  const sin = crearBeneficio({ fichaPublicada: false });
  it('filtra con o sin condiciones publicadas', () => {
    expect(cumple(con, { ficha: 'con' })).toBe(true);
    expect(cumple(sin, { ficha: 'con' })).toBe(false);
    expect(cumple(sin, { ficha: 'sin' })).toBe(true);
  });
});

describe('búsqueda de texto', () => {
  const b = crearBeneficio({
    comercio: 'Cevichería Marina',
    descripcion: 'Cocina norteña',
    condiciones: ['No válido para bebidas alcohólicas.'],
  });
  const sinFicha = crearBeneficio({ comercio: 'Pasión Ceviche', descripcion: null, condiciones: [] });

  it('ignora tildes y mayúsculas', () => {
    expect(cumple(b, { texto: 'CEVICHERIA' })).toBe(true);
    expect(cumple(sinFicha, { texto: 'pasion' })).toBe(true);
  });

  it('busca en descripción y condiciones', () => {
    expect(cumple(b, { texto: 'norteña' })).toBe(true);
    expect(cumple(b, { texto: 'alcoholicas' })).toBe(true);
  });

  it('exige todos los términos', () => {
    expect(cumple(b, { texto: 'marina bebidas' })).toBe(true);
    expect(cumple(b, { texto: 'marina pizza' })).toBe(false);
  });

  it('tolera descripción null', () => {
    expect(cumple(sinFicha, { texto: 'norteña' })).toBe(false);
  });
});

describe('marcas personales', () => {
  const fav = crearBeneficio();
  const otro = crearBeneficio();
  const c = { favoritos: new Set([fav.id]), usados: new Set([otro.id]) };
  it('filtra favoritos, usados y sin usar', () => {
    expect(cumple(fav, { marca: 'favoritos' }, c)).toBe(true);
    expect(cumple(otro, { marca: 'favoritos' }, c)).toBe(false);
    expect(cumple(otro, { marca: 'usados' }, c)).toBe(true);
    expect(cumple(otro, { marca: 'noUsados' }, c)).toBe(false);
    expect(cumple(fav, { marca: 'noUsados' }, c)).toBe(true);
  });
});

describe('combinación de filtros', () => {
  it('aplica todos a la vez', () => {
    const lista = [
      crearBeneficio({ comercio: 'A', ciudades: ['Lima'], descuento: { tipo: 'porcentaje', valor: 50 }, modalidad: { delivery: true } }),
      crearBeneficio({ comercio: 'B', ciudades: ['Lima'], descuento: { tipo: 'porcentaje', valor: 50 }, modalidad: { delivery: false } }),
      crearBeneficio({ comercio: 'C', ciudades: ['Cusco'], descuento: { tipo: 'porcentaje', valor: 50 }, modalidad: { delivery: true } }),
      crearBeneficio({ comercio: 'D', ciudades: ['Lima'], descuento: { tipo: 'porcentaje', valor: 20 }, modalidad: { delivery: true } }),
    ];
    const r = filtrarBeneficios(
      lista,
      filtros({ ciudades: ['Lima'], modalidades: ['delivery'], porcentajeMin: 40 }),
      ctx,
    );
    expect(r.map((b) => b.comercio)).toEqual(['A']);
  });
});

describe('contarFiltrosActivos', () => {
  it('no cuenta los valores iniciales ni la búsqueda', () => {
    expect(contarFiltrosActivos(filtros({ texto: 'pizza' }), FILTROS_INICIALES)).toBe(0);
  });
  it('cuenta cada grupo modificado una vez', () => {
    const f = filtros({ ciudades: ['Lima', 'Cusco'], soloVigentes: false, porcentajeMin: 30 });
    expect(contarFiltrosActivos(f, FILTROS_INICIALES)).toBe(3);
  });
});
