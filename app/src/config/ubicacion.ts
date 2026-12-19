/**
 * Ubicación de partida para "Más cercano": GPS del dispositivo o un punto elegido a mano en
 * el mapa (útil en la PC, que no tiene GPS). El punto elegido se guarda en el navegador.
 *
 * Mapa: Leaflet con los mapas estándar de OpenStreetMap, sin clave ni costo (en el tema
 * oscuro se oscurecen con un filtro de color).
 * Búsqueda de direcciones: Nominatim (OpenStreetMap), solo al presionar "Buscar"
 * (su política no permite autocompletar ni más de una consulta por segundo).
 */
import type { Coordenadas } from '@/types/lugares';

export const UBICACION = {
  claveAlmacenamiento: 'qore.v1.ubicacion',
  /** Centro del mapa si aún no hay ubicación: Parque Kennedy, Miraflores. */
  centroInicial: { lat: -12.1211, lng: -77.0297 } satisfies Coordenadas,
  zoomInicial: 15,
  zoomMinimo: 10,
  zoomMaximo: 19,
  /** Área donde se aceptan puntos y búsquedas (Perú). */
  limites: { sur: -18.4, oeste: -81.4, norte: 0, este: -68.6 },
  mapa: {
    teselas: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    atribucion: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
  },
  busqueda: {
    url: 'https://nominatim.openstreetmap.org/search',
    pais: 'pe',
    resultados: 5,
  },
} as const;

export const TEXTOS_UBICACION = {
  titulo: '¿Desde dónde?',
  ayuda: 'Mueve el mapa hasta dejar el pin donde estás, o toca un punto.',
  usarGps: 'Usar mi ubicación (GPS)',
  usarPunto: 'Usar este punto',
  buscar: 'Buscar',
  buscarPlaceholder: 'Dirección, distrito o lugar…',
  buscando: 'Buscando…',
  sinResultados: 'No se encontró. Prueba con la calle y el distrito.',
  errorBusqueda: 'No se pudo buscar. Mueve el mapa a mano.',
  // Línea de estado del listado.
  desdeGps: 'Desde tu ubicación (GPS)',
  desdePunto: 'Desde el punto que elegiste',
  cambiar: 'Cambiar',
  elegirEnMapa: 'Elegir en el mapa',
  fueraDeZona: 'Elige un punto en el Perú.',
} as const;
