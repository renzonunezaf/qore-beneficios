import { beforeEach, describe, expect, it } from 'vitest';
import { PRESUPUESTO_GOOGLE } from '@/config/places';
import { reiniciarFrenoPorMinuto, reservarConsumo } from '@/lib/presupuestoGoogle';

/** Almacén en memoria con la interfaz de localStorage. */
function almacen(): Storage {
  const datos = new Map<string, string>();
  return {
    get length() {
      return datos.size;
    },
    clear: () => datos.clear(),
    getItem: (k) => datos.get(k) ?? null,
    key: (i) => [...datos.keys()][i] ?? null,
    removeItem: (k) => void datos.delete(k),
    setItem: (k, v) => void datos.set(k, v),
  };
}

const MINUTO = 60_000;
const DIA = 86_400_000;
const T0 = Date.UTC(2026, 11, 19, 15, 0, 0);

describe('freno de consumo de Google por navegador', () => {
  beforeEach(() => reiniciarFrenoPorMinuto());

  it('corta un bucle: no pasa del tope por minuto', () => {
    const a = almacen();
    const tope = PRESUPUESTO_GOOGLE.topes.busqueda.porMinuto;
    const resultados = Array.from({ length: tope + 5 }, (_, i) => reservarConsumo('busqueda', 1, T0 + i, a));
    expect(resultados.filter(Boolean)).toHaveLength(tope);
    // Pasado el minuto, vuelve a permitir.
    expect(reservarConsumo('busqueda', 1, T0 + MINUTO + 10, a)).toBe(true);
  });

  it('no pasa del tope por día y se reinicia al día siguiente', () => {
    const a = almacen();
    const { porDia } = PRESUPUESTO_GOOGLE.topes.busqueda;
    let aceptadas = 0;
    // Una por minuto: solo actúa el tope diario.
    for (let i = 0; i < porDia + 10; i++) if (reservarConsumo('busqueda', 1, T0 + i * MINUTO, a)) aceptadas++;
    expect(aceptadas).toBe(porDia);
    reiniciarFrenoPorMinuto();
    expect(reservarConsumo('busqueda', 1, T0 + DIA, a)).toBe(true);
  });

  it('cuenta los elementos de Routes y no reserva si la tanda no cabe', () => {
    const a = almacen();
    const { porDia } = PRESUPUESTO_GOOGLE.topes.rutas;
    expect(reservarConsumo('rutas', porDia - 10, T0, a)).toBe(true);
    expect(reservarConsumo('rutas', 25, T0 + 1, a)).toBe(false);
    expect(reservarConsumo('rutas', 10, T0 + 2, a)).toBe(true);
  });

  it('cada tipo lleva su propia cuenta', () => {
    const a = almacen();
    const { porMinuto } = PRESUPUESTO_GOOGLE.topes.rutas;
    for (let i = 0; i < porMinuto; i++) reservarConsumo('rutas', 1, T0 + i, a);
    expect(reservarConsumo('rutas', 1, T0 + 100, a)).toBe(false);
    expect(reservarConsumo('busqueda', 1, T0 + 100, a)).toBe(true);
  });
});
