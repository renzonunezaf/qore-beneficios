/**
 * Fábrica de beneficios de prueba. Parte de un beneficio "sin datos" (todo en null o vacío,
 * como uno sin ficha publicada) y aplica solo lo que cada prueba necesita.
 */
import type { Beneficio } from '@/types/beneficio';

type Parcial<T> = { [K in keyof T]?: T[K] extends object ? (T[K] extends unknown[] ? T[K] : Parcial<T[K]>) : T[K] };

let contador = 0;

export function crearBeneficio(cambios: Parcial<Beneficio> = {}): Beneficio {
  contador += 1;
  const base: Beneficio = {
    id: `prueba-${contador}`,
    slug: `prueba-${contador}`,
    comercio: `Comercio ${contador}`,
    categoria: ['Restaurantes'],
    tipoBeneficio: 'Descuentos',
    niveles: [2, 3, 4],
    nivelesEnAlcance: [2, 3, 4],
    ciudades: ['Lima'],
    descuento: { texto: '', tipo: 'porcentaje', valor: null, textoFicha: null },
    tope: { monto: null, alcance: null, texto: null },
    vigencia: {
      texto: '',
      desde: '2026-10-01',
      hasta: '2026-12-31',
      hastaEfectiva: '2026-12-31',
      vigente: true,
      venceSegunCatalogo: '2026-12-31',
      uso: null,
      usoSegunCondiciones: null,
      inconsistenciaUso: false,
    },
    modalidad: { salon: null, paraLlevar: null, delivery: null, texto: [] },
    exclusividad: { segunCatalogo: null, etiquetaFicha: null, cuentaSueldo: false, mencionaCuentaSueldo: [] },
    medioPago: { debitoBcp: null, creditoBcp: null, soloTarjetasQore: null, puntosQore: null, texto: [] },
    requisitos: { dniFisico: null, titularPresente: null, noAcumulable: null },
    restricciones: {
      fechasExcluidas: [],
      diasYHorarios: [],
      locales: [],
      alcanceConsumo: [],
      reserva: [],
      frecuencia: [],
      limitePorMesa: [],
      comensales: [],
    },
    contacto: [],
    codigoDescuento: null,
    direcciones: null,
    descripcion: null,
    condiciones: [],
    condicionesEspecificas: [],
    urlFicha: 'https://example.test/ficha',
    urlImagen: null,
    fichaPublicada: true,
    notaFicha: null,
    alertas: [],
  };
  return fusionar(base, cambios) as Beneficio;
}

/** Fusión profunda simple: los objetos se mezclan, las listas y valores se reemplazan. */
function fusionar(base: unknown, cambios: unknown): unknown {
  if (!esObjetoPlano(base) || !esObjetoPlano(cambios)) return cambios === undefined ? base : cambios;
  const salida: Record<string, unknown> = { ...base };
  for (const [k, v] of Object.entries(cambios)) salida[k] = fusionar(base[k], v);
  return salida;
}

const esObjetoPlano = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
