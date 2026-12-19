/**
 * Freno de consumo de Google por navegador.
 *
 * Además de los topes diarios del proyecto en Google Cloud, cada navegador lleva su propia
 * cuenta (por día y por minuto) y deja de llamar a Google al superarla. Así, un error que
 * repita llamadas en bucle (por ejemplo, un efecto de React que se vuelve a ejecutar) se
 * corta en este navegador antes de agotar la cuota de todos.
 */
import { PRESUPUESTO_GOOGLE, type TipoConsumo } from '@/config/places';

interface Cuenta {
  dia: string;
  usados: Partial<Record<TipoConsumo, number>>;
}

const MINUTO_MS = 60_000;
/** Marcas de tiempo recientes por tipo (solo en memoria: el freno por minuto). */
const recientes: Partial<Record<TipoConsumo, number[]>> = {};

const diaDe = (ahora: number) => new Date(ahora).toISOString().slice(0, 10);

function leer(almacen: Storage | null, ahora: number): Cuenta {
  try {
    const c = JSON.parse(almacen?.getItem(PRESUPUESTO_GOOGLE.clave) ?? 'null') as Cuenta | null;
    if (c && c.dia === diaDe(ahora) && typeof c.usados === 'object') return c;
  } catch {
    // Cuenta dañada: se empieza de nuevo.
  }
  return { dia: diaDe(ahora), usados: {} };
}

const almacenLocal = (): Storage | null => {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
};

/**
 * Reserva `cantidad` unidades de `tipo`. Devuelve false (y no reserva nada) si se pasaría
 * del tope diario o del tope por minuto de este navegador.
 */
export function reservarConsumo(
  tipo: TipoConsumo,
  cantidad = 1,
  ahora = Date.now(),
  almacen: Storage | null = almacenLocal(),
): boolean {
  // En desarrollo (npm run dev) no se consulta a Google: cada recarga del código volvería a
  // pedir rutas y búsquedas. Para una prueba puntual: VITE_GOOGLE_EN_DESARROLLO=1 en .env.local.
  if (import.meta.env.MODE === 'development' && import.meta.env.VITE_GOOGLE_EN_DESARROLLO !== '1') return false;
  const tope = PRESUPUESTO_GOOGLE.topes[tipo];
  const marcas = (recientes[tipo] ?? []).filter((t) => ahora - t < MINUTO_MS);
  if (marcas.length + 1 > tope.porMinuto) return false;
  const cuenta = leer(almacen, ahora);
  const usados = cuenta.usados[tipo] ?? 0;
  if (usados + cantidad > tope.porDia) return false;
  cuenta.usados[tipo] = usados + cantidad;
  try {
    almacen?.setItem(PRESUPUESTO_GOOGLE.clave, JSON.stringify(cuenta));
  } catch {
    // Sin almacenamiento solo queda el freno por minuto.
  }
  recientes[tipo] = [...marcas, ahora];
  return true;
}

/** Solo para pruebas: olvida el freno por minuto. */
export function reiniciarFrenoPorMinuto(): void {
  for (const k of Object.keys(recientes)) delete recientes[k as TipoConsumo];
}
