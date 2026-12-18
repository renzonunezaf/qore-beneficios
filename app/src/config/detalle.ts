/**
 * Textos de la ficha de detalle.
 */

export const TEXTOS_DETALLE = {
  volver: 'Beneficios',
  verEnBcp: 'Ver ficha en el BCP',
  verEnBcpCorto: 'Ficha BCP',
  noEncontrado: 'No encontramos este beneficio',
  noEncontradoAyuda: 'Puede que el dataset se haya actualizado y ya no exista.',
  fichaNoPublicada: 'Ficha no publicada por el BCP',
  fichaNoPublicadaAyuda:
    'Solo hay datos del catálogo (descuento, ciudades, vigencia y uso). Las condiciones, restricciones y medios de pago no se conocen.',

  descuento: {
    titulo: 'Descuento',
    textoCatalogo: 'Según el catálogo',
    textoFicha: 'Según la ficha',
    topeTexto: 'Texto original del tope',
  },
  letraPequena: {
    titulo: 'Lo que debes saber',
    ayuda: 'Condiciones propias de este beneficio (sin las frases estándar que se repiten en todas las fichas).',
    vacio: 'La ficha no tiene condiciones propias además de las estándar.',
  },
  restricciones: {
    titulo: 'Restricciones',
    sinMenciones: 'Sin menciones sobre',
  },
  condiciones: {
    titulo: 'Condiciones completas',
    ver: (n: number) => `Ver las ${n} condiciones del BCP`,
  },
  vigencia: {
    titulo: 'Vigencia y uso',
    rango: 'Vigencia',
    quedan: (n: number) => (n === 0 ? 'Vence hoy' : `Quedan ${n} ${n === 1 ? 'día' : 'días'}`),
    vencido: 'Vencido',
    porIniciar: 'Aún no empieza',
    uso: 'Uso',
    usoCondiciones: 'Según las condiciones',
    dia: '¿Vale el día de tu salida?',
  },
  donde: {
    titulo: 'Dónde y cuándo',
    ciudad: 'Ciudad',
    usarUbicacion: 'Ordenar por cercanía',
    buscandoUbicacion: 'Buscando tu ubicación…',
    cargando: 'Buscando en Google Maps…',
    sinClave:
      'Para ver aquí la dirección, el horario y la calificación, configura la clave de Google Places en el Worker. Mientras tanto, usa los enlaces.',
    sinResultados: 'Google Maps no encontró locales con ese nombre en esta ciudad.',
    abierto: 'Abierto ahora',
    cerrado: 'Cerrado ahora',
    cerradoTemporal: 'Cerrado temporalmente',
    cerradoDefinitivo: 'Cerrado definitivamente',
    horarios: 'Horario',
    comoLlegar: 'Cómo llegar',
    llamar: 'Llamar',
    sitioWeb: 'Sitio web',
    buscarMaps: 'Buscar en Google Maps',
    cercaDeMi: 'Locales cerca de mí',
    carta: 'Buscar la carta',
    atribucion: 'Dirección, horario y calificación: Google Maps. Las distancias son en línea recta.',
    aviso: 'Verifica que el local sea el correcto: los resultados vienen de una búsqueda por nombre.',
  },
  contacto: {
    titulo: 'Contacto',
    whatsapp: 'WhatsApp',
    vacio: 'La ficha no publica teléfonos ni enlaces de contacto.',
  },
  pago: {
    titulo: 'Pago y requisitos',
    cuentaSueldo: 'Exclusivo Cuenta Sueldo',
    textoPago: 'Texto sobre el pago',
    /** En pago y requisitos, `false` significa que las condiciones no lo mencionan. */
    noMenciona: 'No lo menciona',
  },
  alertas: {
    titulo: 'Alertas sobre los datos',
    ayuda: 'Problemas detectados en lo que publica el BCP. Ante la duda, consulta la ficha original.',
  },
  cocina: {
    editar: 'Corregir',
    listo: 'Listo',
    restablecer: 'Volver a la sugerencia',
    restablecerInvestigado: 'Volver a la clasificación investigada',
    notas: 'Notas de la investigación (locales, cierres, datos del BCP)',
    confianza: (c: 'alta' | 'media' | 'baja') => `Confianza ${c}`,
    asignado: 'Asignado por ti',
    sinEstilo: 'Sin estilo asignado',
  },
} as const;
