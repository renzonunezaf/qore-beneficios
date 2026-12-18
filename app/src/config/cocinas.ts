/**
 * Estilos de cocina y las palabras clave con las que se sugieren.
 *
 * El dataset no trae el estilo de cocina: la app lo SUGIERE buscando estas palabras
 * (sin tildes, como palabra completa o comienzo de palabra) en el nombre del comercio
 * y en su descripción. La sugerencia se muestra como tal y el usuario puede corregirla.
 * Un restaurante puede tener varios estilos.
 */

export interface EstiloCocina {
  id: string;
  etiqueta: string;
  /** Palabras o frases en minúsculas y sin tildes. */
  palabras: string[];
}

export const ESTILOS_COCINA: readonly EstiloCocina[] = [
  {
    id: 'cafe',
    etiqueta: 'Cafés y postres',
    palabras: ['cafe', 'caffe', 'coffee', 'cafeteria', 'pasteleria', 'postre', 'dulce', 'donut', 'panaderia', 'bakery', 'chocolate', 'helado', 'brunch', 'tea'],
  },
  {
    id: 'parrilla',
    etiqueta: 'Parrillas y carnes',
    palabras: ['parrilla', 'grill', 'carnes', 'steak', 'asado', 'asador', 'bife', 'beef', 'churrasco', 'ahumado', 'brasas', 'bistecca'],
  },
  {
    id: 'criolla',
    etiqueta: 'Criolla y peruana',
    palabras: ['criolla', 'criollo', 'peruana', 'peruano', 'picanteria', 'andina', 'andino', 'norteña', 'nortena', 'arequipeña', 'arequipena', 'taberna criolla'],
  },
  {
    id: 'marina',
    etiqueta: 'Marina y cevichería',
    palabras: ['cevicheria', 'ceviche', 'cevichon', 'marina', 'marino', 'mariscos', 'pescado', 'pescados', 'pezcadores', 'mar'],
  },
  {
    id: 'polleria',
    etiqueta: 'Pollerías',
    palabras: ['polleria', 'pollo a la brasa', 'pollos', 'chicken', 'broaster', 'pollizos'],
  },
  {
    id: 'nikkei',
    etiqueta: 'Nikkei y japonesa',
    palabras: ['nikkei', 'japones', 'japonesa', 'japoneses', 'sushi', 'maki', 'makis', 'ramen', 'izakaya', 'poke'],
  },
  {
    id: 'chifa',
    etiqueta: 'Chifa y asiática',
    palabras: ['chifa', 'wok', 'china', 'chino', 'asiatica', 'asian', 'thai', 'oriental', 'cantones'],
  },
  {
    id: 'italiana',
    etiqueta: 'Italiana y pizzas',
    palabras: ['pizza', 'pizzas', 'pizzeria', 'italiana', 'italiano', 'trattoria', 'pasta', 'pastas', 'italoperuana'],
  },
  {
    id: 'hamburguesas',
    etiqueta: 'Hamburguesas y sánguches',
    palabras: ['burger', 'burguer', 'hamburguesa', 'hamburguesas', 'smash', 'sangucheria', 'sanguche', 'sandwich', 'hot dog', 'salchicheria'],
  },
  {
    id: 'mexicana',
    etiqueta: 'Mexicana y tex-mex',
    palabras: ['mexicana', 'mexicano', 'taco', 'tacos', 'burrito', 'tex-mex'],
  },
  {
    id: 'internacional',
    etiqueta: 'Internacional y de autor',
    palabras: ['internacional', 'fusion', 'bistro', 'bistronomia', 'de autor', 'mediterranea', 'mediterraneo', 'francesa', 'espanola', 'alemana', 'aleman', 'argentina', 'argentino'],
  },
  {
    id: 'bar',
    etiqueta: 'Bares y lounges',
    palabras: ['bar', 'lounge', 'rooftop', 'roof', 'gastrobar', 'coctel', 'cocteles', 'drinks', 'cerveceria', 'pub'],
  },
  {
    id: 'buffet',
    etiqueta: 'Buffet',
    palabras: ['buffet'],
  },
];

/** Opción de filtro para los restaurantes sin estilo sugerido ni asignado. */
export const SIN_ESTILO = { id: 'sin-estilo', etiqueta: 'Sin clasificar' } as const;

export const TEXTOS_COCINA = {
  filtro: 'Estilo de cocina',
  ayuda: 'Sugerido a partir del nombre y la descripción; puedes corregirlo en la ficha.',
  sugerido: 'Sugerido',
} as const;
