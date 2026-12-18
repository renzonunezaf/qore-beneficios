/**
 * Estilos de cocina.
 *
 * El dataset del BCP no trae el estilo de cocina. Se resuelve en este orden:
 *   1. Corrección del usuario (guardada en el navegador).
 *   2. Clasificación investigada en internet (data/enriquecido/cocinas.json), con fuentes.
 *   3. Sugerencia por palabras clave del nombre y la descripción (respaldo para
 *      restaurantes nuevos que aún no se investigaron).
 * Un restaurante puede tener varios estilos; el primero es el principal.
 */

export interface EstiloCocina {
  id: string;
  etiqueta: string;
  /** Qué entra en este estilo (guía para clasificar). */
  descripcion: string;
  /** Palabras o frases en minúsculas y sin tildes, para la sugerencia automática. */
  palabras: string[];
}

export const ESTILOS_COCINA: readonly EstiloCocina[] = [
  {
    id: 'criolla',
    etiqueta: 'Criolla y peruana',
    descripcion: 'Comida peruana tradicional y regional: criolla, andina, norteña, arequipeña, picanterías, cocina peruana contemporánea.',
    palabras: ['criolla', 'criollo', 'peruana', 'peruano', 'picanteria', 'andina', 'andino', 'norteña', 'nortena', 'arequipeña', 'arequipena', 'taberna criolla'],
  },
  {
    id: 'marina',
    etiqueta: 'Marina y cevichería',
    descripcion: 'Pescados y mariscos: cevicherías, comida marina, sanguchería marina, pescados a la parrilla.',
    palabras: ['cevicheria', 'ceviche', 'cevichon', 'marina', 'marino', 'mariscos', 'pescado', 'pescados', 'pezcadores', 'mar'],
  },
  {
    id: 'parrilla',
    etiqueta: 'Parrillas y carnes',
    descripcion: 'Parrillas, carnes a la brasa o al carbón, steakhouses, asados, ahumados, anticuchos como especialidad.',
    palabras: ['parrilla', 'grill', 'carnes', 'steak', 'asado', 'asador', 'bife', 'beef', 'churrasco', 'ahumado', 'brasas', 'bistecca'],
  },
  {
    id: 'polleria',
    etiqueta: 'Pollerías',
    descripcion: 'Pollo a la brasa y cadenas de pollo (broaster, pollo frito).',
    palabras: ['polleria', 'pollo a la brasa', 'pollos', 'chicken', 'broaster', 'pollizos'],
  },
  {
    id: 'chifa',
    etiqueta: 'Chifa y asiática',
    descripcion: 'Chifa (chino-peruano), cocina china, tailandesa, coreana, vietnamita u otra asiática no japonesa.',
    palabras: ['chifa', 'wok', 'china', 'chino', 'asiatica', 'asian', 'thai', 'oriental', 'cantones'],
  },
  {
    id: 'nikkei',
    etiqueta: 'Nikkei y japonesa',
    descripcion: 'Cocina japonesa y nikkei (japonesa-peruana): sushi, makis, ramen, izakaya.',
    palabras: ['nikkei', 'japones', 'japonesa', 'japoneses', 'sushi', 'maki', 'makis', 'ramen', 'izakaya'],
  },
  {
    id: 'italiana',
    etiqueta: 'Italiana y pizzas',
    descripcion: 'Pizzerías, pastas, trattorias y cocina italiana.',
    palabras: ['pizza', 'pizzas', 'pizzeria', 'italiana', 'italiano', 'trattoria', 'pasta', 'pastas', 'italoperuana'],
  },
  {
    id: 'hamburguesas',
    etiqueta: 'Hamburguesas y sánguches',
    descripcion: 'Hamburgueserías, sangucherías, hot dogs, comida rápida centrada en sánguches.',
    palabras: ['burger', 'burguer', 'hamburguesa', 'hamburguesas', 'smash', 'sangucheria', 'sanguche', 'sandwich', 'hot dog'],
  },
  {
    id: 'americana',
    etiqueta: 'Americana y casual',
    descripcion: 'Cadenas y restaurantes de estilo estadounidense: costillas BBQ, alitas, diners, desayunos tipo pancakes, casual dining.',
    palabras: ['ribs', 'bbq', 'barbecue', 'diner', 'pancakes', 'alitas', 'wings', 'americana', 'americano'],
  },
  {
    id: 'mexicana',
    etiqueta: 'Mexicana y tex-mex',
    descripcion: 'Cocina mexicana y tex-mex: tacos, burritos, nachos.',
    palabras: ['mexicana', 'mexicano', 'taco', 'tacos', 'burrito', 'tex-mex'],
  },
  {
    id: 'arabe',
    etiqueta: 'Árabe y mediterránea',
    descripcion: 'Cocina árabe, libanesa, turca, griega o de Medio Oriente: shawarma, falafel, hummus, kebab.',
    palabras: ['arabe', 'libanesa', 'shawarma', 'falafel', 'kebab', 'mediterranea', 'mediterraneo', 'griega', 'turca'],
  },
  {
    id: 'saludable',
    etiqueta: 'Saludable y bowls',
    descripcion: 'Comida saludable, bowls, poke, ensaladas, vegetariana o vegana como propuesta principal.',
    palabras: ['saludable', 'bowl', 'bowls', 'poke', 'ensaladas', 'vegano', 'vegana', 'vegetariano', 'vegetariana', 'healthy'],
  },
  {
    id: 'cafe',
    etiqueta: 'Cafés y postres',
    descripcion: 'Cafeterías, pastelerías, panaderías, heladerías, dulcerías, brunch.',
    palabras: ['cafe', 'caffe', 'coffee', 'cafeteria', 'pasteleria', 'postre', 'dulce', 'donut', 'panaderia', 'bakery', 'chocolate', 'helado', 'brunch'],
  },
  {
    id: 'internacional',
    etiqueta: 'Internacional y de autor',
    descripcion: 'Cocina de autor, fusión, bistró, francesa, española, alemana, argentina (no parrilla) u otra internacional no listada.',
    palabras: ['internacional', 'fusion', 'bistro', 'bistronomia', 'de autor', 'francesa', 'espanola', 'alemana', 'aleman', 'salchicheria'],
  },
  {
    id: 'bar',
    etiqueta: 'Bares y lounges',
    descripcion: 'Bares, gastrobares, rooftops, lounges, cervecerías, donde la propuesta principal es la barra.',
    palabras: ['bar', 'lounge', 'rooftop', 'gastrobar', 'coctel', 'cocteles', 'drinks', 'cerveceria', 'pub'],
  },
  {
    id: 'buffet',
    etiqueta: 'Buffet',
    descripcion: 'Restaurantes de buffet como formato principal.',
    palabras: ['buffet'],
  },
];

/** Opción de filtro para los restaurantes sin estilo. */
export const SIN_ESTILO = { id: 'sin-estilo', etiqueta: 'Sin clasificar' } as const;

export const TEXTOS_COCINA = {
  filtro: 'Estilo de cocina',
  ayuda: 'Investigado en internet; si falta, sugerido por nombre y descripción. Puedes corregirlo en la ficha.',
  sugerido: 'Sugerido por nombre y descripción',
  investigado: 'Investigado en internet',
  fuentes: 'Fuentes',
  noEsRestaurante: 'No es un restaurante',
} as const;
