/**
 * Días de la semana y textos del filtro "Día de la salida".
 */

/** Nombres sin tildes, en el orden de `Date.getUTCDay()` (0 = domingo). */
export const DIAS_SEMANA = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'] as const;

export const NOMBRES_DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'] as const;

export const TEXTOS_DIA = {
  filtro: 'Día de la salida',
  ayuda:
    'Oculta los beneficios que no valen ese día según sus condiciones (fechas excluidas, días de la semana o fuera de vigencia).',
  limpiar: 'Quitar',
  estados: {
    aplica: 'Sin restricción de días',
    horario: 'Con horario',
    revisar: 'Revisar condiciones',
    noIndica: 'Ficha no publicada',
    excluida: 'No vale ese día',
  },
  motivos: {
    fechaExcluida: 'La fecha está excluida en las condiciones.',
    fueraDeVigencia: 'La fecha está fuera de la vigencia.',
    diaNoValido: (dia: string) => `No vale los ${dia.toLowerCase()} según las condiciones.`,
    feriados: 'No vale en feriados: revisa si tu fecha lo es.',
  },
} as const;
