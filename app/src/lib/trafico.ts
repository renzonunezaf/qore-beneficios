/**
 * Tráfico aproximado y barato para las rutas en auto (ver RUTAS.trafico en config/places.ts).
 *
 * Las 25 rutas se piden sin tráfico (tarifa Essentials). Además se piden unas pocas de
 * muestra con tráfico, una por dirección desde el punto de partida; Google devuelve en cada
 * una el tiempo con tráfico y sin tráfico. Su cociente es el factor de esa dirección, y cada
 * ruta en auto se multiplica por el factor de la muestra más parecida en dirección. Un factor
 * escala con el largo del viaje (el tráfico pesa más en trayectos largos), a diferencia de
 * sumar minutos fijos.
 */
import { RUTAS } from '@/config/places';
import type { Coordenadas } from '@/types/lugares';

const rad = (g: number) => (g * Math.PI) / 180;

/** Rumbo de `a` hacia `b`, en grados (0 = norte, 90 = este). */
export function rumbo(a: Coordenadas, b: Coordenadas): number {
  const y = Math.sin(rad(b.lng - a.lng)) * Math.cos(rad(b.lat));
  const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lng - a.lng));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

/** Diferencia entre dos rumbos (0 a 180 grados). */
export const diferenciaRumbo = (a: number, b: number): number => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

export interface DestinoMuestra {
  id: string;
  coordenadas: Coordenadas;
  metros: number;
}

/**
 * Una muestra por sector de 360/n grados: en cada sector con destinos, el de distancia
 * mediana (representa un viaje típico de esa dirección).
 */
export function elegirMuestras<D extends DestinoMuestra>(desde: Coordenadas, destinos: readonly D[], n: number = RUTAS.trafico.muestras): D[] {
  const ancho = 360 / n;
  const sectores: D[][] = Array.from({ length: n }, () => []);
  for (const d of destinos) sectores[Math.min(n - 1, Math.floor(rumbo(desde, d.coordenadas) / ancho))]!.push(d);
  return sectores.filter((s) => s.length).map((s) => [...s].sort((a, z) => a.metros - z.metros)[Math.floor((s.length - 1) / 2)]!);
}

/** Factor de tráfico de una muestra (con tráfico / sin tráfico), dentro de los límites. */
export function factorDe(segundosConTrafico: number, segundosSinTrafico: number): number | null {
  if (!(segundosConTrafico > 0) || !(segundosSinTrafico > 0)) return null;
  const { factorMinimo, factorMaximo } = RUTAS.trafico;
  return Math.min(factorMaximo, Math.max(factorMinimo, segundosConTrafico / segundosSinTrafico));
}

export interface FactorDireccion {
  rumbo: number;
  factor: number;
}

/** Factor para un destino: el de la muestra más parecida en dirección (1 si no hay muestras). */
export function factorPara(desde: Coordenadas, destino: Coordenadas, factores: readonly FactorDireccion[]): number {
  if (!factores.length) return 1;
  const r = rumbo(desde, destino);
  return factores.reduce((mejor, f) => (diferenciaRumbo(r, f.rumbo) < diferenciaRumbo(r, mejor.rumbo) ? f : mejor)).factor;
}
