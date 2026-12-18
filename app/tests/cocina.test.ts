import { describe, expect, it } from 'vitest';
import { FILTROS_INICIALES } from '@/config/filtros';
import { SIN_ESTILO } from '@/config/cocinas';
import { claveRestaurante, resolverEstilos, sugerirEstilos } from '@/lib/cocina';
import { validarCocinas } from '@/lib/cocinasInvestigadas';
import { cumpleFiltros } from '@/lib/filtros';
import { crearBeneficio } from './fabrica';

describe('sugerirEstilos', () => {
  it('reconoce palabras del nombre y la descripción, sin tildes', () => {
    expect(sugerirEstilos(crearBeneficio({ comercio: 'Cevichería Marina' }))).toContain('marina');
    expect(
      sugerirEstilos(crearBeneficio({ comercio: 'Ache', descripcion: 'Sabores japoneses/nikkei.' })),
    ).toContain('nikkei');
    expect(
      sugerirEstilos(crearBeneficio({ comercio: 'Norkys', descripcion: 'Cadena de pollerías y comida criolla.' })),
    ).toEqual(expect.arrayContaining(['polleria', 'criolla']));
  });

  it('exige palabra completa (no partes de otras palabras)', () => {
    // "mar" no debe salir de "Marcela" ni "bar" de "Barranco".
    const b = crearBeneficio({ comercio: 'Marcela de Barranco', descripcion: null });
    expect(sugerirEstilos(b)).toEqual([]);
  });

  it('no usa las condiciones (mencionan bebidas, postres, etc. de forma genérica)', () => {
    const b = crearBeneficio({ comercio: 'Kuna', descripcion: null, condiciones: ['No válido para postres ni bar.'] });
    expect(sugerirEstilos(b)).toEqual([]);
  });
});

describe('resolverEstilos', () => {
  const b = crearBeneficio({ comercio: 'Pizzería Roma' });
  const investigacion = {
    comercio: 'Pizzería Roma',
    estilos: ['bar', 'italiana'],
    confianza: 'alta' as const,
    descripcionBreve: 'Bar con pizzas',
    fuentes: [{ titulo: 'Sitio', url: 'https://example.test' }],
    notas: null,
    esRestaurante: true,
  };
  const investigadas = { [claveRestaurante(b)]: investigacion };

  it('sin corrección ni investigación devuelve la sugerencia marcada como tal', () => {
    expect(resolverEstilos(b, {})).toEqual({ ids: ['italiana'], origen: 'sugerido', investigacion: null });
  });

  it('la investigación tiene prioridad sobre la sugerencia por palabras', () => {
    expect(resolverEstilos(b, {}, investigadas)).toEqual({ ids: ['bar', 'italiana'], origen: 'investigado', investigacion });
  });

  it('si la investigación dice que no es restaurante, no se asigna estilo (ni por palabras)', () => {
    const ropa = { [claveRestaurante(b)]: { ...investigacion, estilos: [], esRestaurante: false } };
    expect(resolverEstilos(b, {}, ropa)).toMatchObject({ ids: [], origen: 'investigado' });
  });

  it('ignora estilos investigados que no existen en la lista', () => {
    const rara = { [claveRestaurante(b)]: { ...investigacion, estilos: ['inexistente'] } };
    expect(resolverEstilos(b, {}, rara).origen).toBe('sugerido');
  });

  it('la corrección del usuario manda sobre todo (aunque sea una lista vacía)', () => {
    expect(resolverEstilos(b, { [claveRestaurante(b)]: ['bar'] }, investigadas)).toEqual({
      ids: ['bar'],
      origen: 'usuario',
      investigacion,
    });
    expect(resolverEstilos(b, { [claveRestaurante(b)]: [] }).ids).toEqual([]);
  });
  it('la clave del restaurante ignora tildes y mayúsculas', () => {
    expect(claveRestaurante(crearBeneficio({ comercio: 'Pizzería ROMA' }))).toBe(claveRestaurante(b));
  });
});

describe('validarCocinas', () => {
  it('descarta entradas inválidas y normaliza confianza y fuentes', () => {
    const datos = validarCocinas({
      generadoEn: '2026-12-18',
      restaurantes: {
        buena: { comercio: 'Buena', estilos: ['marina'], confianza: 'alta', fuentes: [{ titulo: 'A', url: 'https://a.test' }, { url: 'javascript:x' }] },
        sinEstilos: { comercio: 'X', estilos: [] },
        noRestaurante: { comercio: 'Ropa', estilos: [], esRestaurante: false },
        confianzaRara: { comercio: 'Y', estilos: ['chifa'], confianza: 'total' },
      },
    });
    expect(Object.keys(datos.restaurantes)).toEqual(['buena', 'noRestaurante', 'confianzaRara']);
    expect(datos.restaurantes.noRestaurante?.esRestaurante).toBe(false);
    expect(datos.restaurantes.buena?.fuentes).toEqual([{ titulo: 'A', url: 'https://a.test' }]);
    expect(datos.restaurantes.confianzaRara?.confianza).toBe('baja');
  });

  it('tolera un archivo vacío o con otra forma', () => {
    expect(validarCocinas(null).restaurantes).toEqual({});
    expect(validarCocinas({ restaurantes: [] }).restaurantes).toEqual({});
  });
});

describe('filtro por estilo de cocina', () => {
  const ctx = { hoy: '2026-12-18', nivel: null, estilosDe: (x: ReturnType<typeof crearBeneficio>) => sugerirEstilos(x) };
  const pizza = crearBeneficio({ comercio: 'Pizzería Roma' });
  const nada = crearBeneficio({ comercio: 'Kuna', descripcion: null });

  it('filtra por estilo', () => {
    expect(cumpleFiltros(pizza, { ...FILTROS_INICIALES, cocinas: ['italiana'] }, ctx)).toBe(true);
    expect(cumpleFiltros(pizza, { ...FILTROS_INICIALES, cocinas: ['marina'] }, ctx)).toBe(false);
  });
  it('"sin clasificar" muestra los que no tienen estilo', () => {
    expect(cumpleFiltros(nada, { ...FILTROS_INICIALES, cocinas: [SIN_ESTILO.id] }, ctx)).toBe(true);
    expect(cumpleFiltros(pizza, { ...FILTROS_INICIALES, cocinas: [SIN_ESTILO.id] }, ctx)).toBe(false);
  });
});
