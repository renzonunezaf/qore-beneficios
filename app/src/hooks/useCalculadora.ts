/**
 * Monto de la cuenta y personas de la calculadora, compartidos por listado, ficha y comparación
 * y guardados en el navegador.
 */
import { useCallback } from 'react';
import { ALMACENAMIENTO } from '@/config/app';
import { LIMITES_CALCULADORA } from '@/config/calculadora';
import { calcularAhorro, montoValido } from '@/lib/ahorro';
import type { Beneficio } from '@/types/beneficio';
import { useLocalStorage } from './useLocalStorage';

export interface EstadoCalculadora {
  monto: number | null;
  personas: number | null;
}

const INICIAL: EstadoCalculadora = { monto: null, personas: null };

const numeroONulo = (v: unknown) => v === null || (typeof v === 'number' && Number.isFinite(v));
const esEstado = (v: unknown): v is EstadoCalculadora =>
  typeof v === 'object' && v !== null && numeroONulo((v as EstadoCalculadora).monto) && numeroONulo((v as EstadoCalculadora).personas);

/** Limita un número al rango permitido (o `null` si no es válido). */
function acotar(valor: number | null, maximo: number): number | null {
  if (valor === null || !Number.isFinite(valor) || valor <= 0) return null;
  return Math.min(valor, maximo);
}

export function useCalculadora() {
  const [estado, setEstado] = useLocalStorage(ALMACENAMIENTO.calculadora, INICIAL, esEstado);

  const setMonto = useCallback(
    (monto: number | null) => setEstado((e) => ({ ...e, monto: acotar(monto, LIMITES_CALCULADORA.montoMaximo) })),
    [setEstado],
  );
  const setPersonas = useCallback(
    (personas: number | null) =>
      setEstado((e) => ({
        ...e,
        personas: acotar(personas === null ? null : Math.round(personas), LIMITES_CALCULADORA.personasMaximo),
      })),
    [setEstado],
  );
  const limpiar = useCallback(() => setEstado(INICIAL), [setEstado]);

  const calcular = useCallback(
    (b: Beneficio) => calcularAhorro(b, estado.monto, estado.personas),
    [estado.monto, estado.personas],
  );

  return { ...estado, activa: montoValido(estado.monto), setMonto, setPersonas, limpiar, calcular };
}
