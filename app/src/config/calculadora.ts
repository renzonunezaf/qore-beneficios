/**
 * Límites y textos de la calculadora de ahorro y de la comparación.
 */

export const LIMITES_CALCULADORA = {
  montoMaximo: 100_000,
  personasMaximo: 50,
  /** Decimales de los montos en soles: las ofertas se muestran siempre en soles enteros. */
  decimales: 0,
} as const;

export const TEXTOS_CALCULADORA = {
  titulo: 'Calculadora de ahorro',
  monto: 'Monto de la cuenta',
  montoAyuda: 'Total estimado de la cuenta, en soles',
  personas: 'Personas',
  personasAyuda: 'Opcional, para ver el monto por persona',
  limpiar: 'Limpiar',
  ahorras: 'Ahorras',
  pagas: 'Pagas',
  porPersona: (ahorro: string, pagas: string) => `Por persona: ahorras ${ahorro} · pagas ${pagas}`,
  topeAlcanzado: 'Tope alcanzado',
  porcentajeReal: (p: string) => `${p} real`,
  porcentajeRealAyuda: (p: string) => `Con el tope, el descuento equivale a ${p} de la cuenta`,
  supuesto:
    'El cálculo aplica el porcentaje a toda la cuenta y respeta el tope publicado. Revisa en las condiciones qué consumo cubre (bebidas, menú, etc.).',
  noCalculable: {
    tipoNoPorcentual: 'Sin cálculo: no es un descuento porcentual',
    sinPorcentaje: 'Sin cálculo: el porcentaje no está publicado',
  },
  grupoNoPorcentual: 'Precio fijo, soles de descuento y cortesías',
  grupoNoPorcentualAyuda:
    'Estos beneficios no se pueden calcular sobre un monto. Se muestran con su texto original.',
  ordenRequiereMonto: 'Ingresa un monto en el menú (☰) para ordenar por ahorro.',
  calcularRequiereMonto: 'Ingresa un monto arriba para calcular el ahorro.',
  /** Menú hamburguesa del listado, donde vive la calculadora. */
  menu: {
    abrir: 'Menú',
    abrirActiva: 'Menú (calculadora activa)',
    ayuda: 'Ingresa cuánto calculas gastar: cada beneficio mostrará cuánto ahorras y podrás ordenar por ahorro.',
    listo: 'Listo',
    activa: (monto: string, personas: number | null) =>
      personas ? `Cuenta ${monto} · ${personas} ${personas === 1 ? 'persona' : 'personas'}` : `Cuenta ${monto}`,
    editar: 'Cambiar el monto',
    quitar: 'Quitar el monto',
  },
} as const;

export const TEXTOS_COMPARAR = {
  titulo: 'Comparar beneficios',
  agregar: 'Comparar',
  quitar: 'Quitar de la comparación',
  seleccionados: (n: number, max: number) => `${n} de ${max} para comparar`,
  irAComparar: 'Comparar',
  limpiar: 'Vaciar',
  maximo: (max: number) => `Puedes comparar hasta ${max} beneficios.`,
  minimo: (min: number) => `Elige al menos ${min} beneficios desde el listado con el botón “Comparar”.`,
  mejorAhorro: 'Mayor ahorro',
  filas: {
    descuento: 'Descuento',
    tope: 'Tope',
    ahorro: 'Ahorro con tu monto',
    pagas: 'Pagas',
    vigencia: 'Vence',
    uso: 'Uso',
    modalidad: 'Modalidad',
    dias: 'Días y horarios',
    consumo: 'Qué consumo cubre',
    ciudades: 'Ciudades',
    cuentaSueldo: 'Exclusivo Cuenta Sueldo',
    ficha: 'Ficha del BCP',
    alertas: 'Alertas',
    letraPequena: 'Lo que debes saber',
  },
} as const;
