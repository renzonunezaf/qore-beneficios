/**
 * Distritos de Lima Metropolitana y del Callao, para mostrar dónde quedan los locales.
 *
 * `nombre`: como se muestra (forma corta de uso común). `buscar`: cómo puede aparecer en una
 * dirección o en el nombre de una sede (sin tildes, en minúsculas). También se incluyen centros
 * comerciales que pertenecen sin ambigüedad a un distrito. No se incluyen lugares que abarcan
 * varios distritos (p. ej. Chacarilla o La Rambla): ahí se prefiere no indicar el distrito.
 */
export interface Distrito {
  nombre: string;
  buscar: readonly string[];
}

export const DISTRITOS: readonly Distrito[] = [
  { nombre: 'Ancón', buscar: ['ancon'] },
  { nombre: 'Ate', buscar: ['ate', 'ate vitarte', 'real plaza puruchuco'] },
  { nombre: 'Barranco', buscar: ['barranco'] },
  { nombre: 'Breña', buscar: ['brena'] },
  { nombre: 'Carabayllo', buscar: ['carabayllo'] },
  { nombre: 'Chaclacayo', buscar: ['chaclacayo'] },
  { nombre: 'Chorrillos', buscar: ['chorrillos'] },
  { nombre: 'Cieneguilla', buscar: ['cieneguilla'] },
  { nombre: 'Comas', buscar: ['comas'] },
  { nombre: 'El Agustino', buscar: ['el agustino'] },
  { nombre: 'Independencia', buscar: ['independencia', 'megaplaza', 'mega plaza', 'plaza norte'] },
  { nombre: 'Jesús María', buscar: ['jesus maria', 'real plaza salaverry'] },
  { nombre: 'La Molina', buscar: ['la molina'] },
  { nombre: 'La Victoria', buscar: ['la victoria'] },
  { nombre: 'Cercado de Lima', buscar: ['cercado de lima', 'cercado', 'lima cercado', 'centro de lima', 'centro historico de lima'] },
  { nombre: 'Lince', buscar: ['lince'] },
  { nombre: 'Los Olivos', buscar: ['los olivos'] },
  { nombre: 'Lurigancho', buscar: ['lurigancho chosica', 'chosica'] },
  { nombre: 'Lurín', buscar: ['lurin'] },
  { nombre: 'Magdalena', buscar: ['magdalena del mar', 'magdalena'] },
  { nombre: 'Miraflores', buscar: ['miraflores', 'larcomar'] },
  { nombre: 'Pachacámac', buscar: ['pachacamac'] },
  { nombre: 'Pucusana', buscar: ['pucusana'] },
  { nombre: 'Pueblo Libre', buscar: ['pueblo libre'] },
  { nombre: 'Puente Piedra', buscar: ['puente piedra'] },
  { nombre: 'Punta Hermosa', buscar: ['punta hermosa'] },
  { nombre: 'Punta Negra', buscar: ['punta negra'] },
  { nombre: 'Rímac', buscar: ['rimac'] },
  { nombre: 'San Bartolo', buscar: ['san bartolo'] },
  { nombre: 'San Borja', buscar: ['san borja'] },
  { nombre: 'San Isidro', buscar: ['san isidro'] },
  { nombre: 'San Juan de Lurigancho', buscar: ['san juan de lurigancho', 'sjl'] },
  { nombre: 'San Juan de Miraflores', buscar: ['san juan de miraflores', 'sjm', 'mall del sur'] },
  { nombre: 'San Luis', buscar: ['san luis'] },
  { nombre: 'San Martín de Porres', buscar: ['san martin de porres', 'smp'] },
  { nombre: 'San Miguel', buscar: ['san miguel'] },
  { nombre: 'Santa Anita', buscar: ['santa anita'] },
  { nombre: 'Santa María del Mar', buscar: ['santa maria del mar'] },
  { nombre: 'Santa Rosa', buscar: ['santa rosa'] },
  { nombre: 'Surco', buscar: ['santiago de surco', 'surco', 'jockey plaza'] },
  { nombre: 'Surquillo', buscar: ['surquillo'] },
  { nombre: 'Villa El Salvador', buscar: ['villa el salvador'] },
  { nombre: 'Villa María del Triunfo', buscar: ['villa maria del triunfo'] },
  // Callao
  { nombre: 'Callao', buscar: ['callao', 'aeropuerto jorge chavez'] },
  { nombre: 'Bellavista', buscar: ['bellavista'] },
  { nombre: 'Carmen de la Legua', buscar: ['carmen de la legua'] },
  { nombre: 'La Perla', buscar: ['la perla'] },
  { nombre: 'La Punta', buscar: ['la punta'] },
  { nombre: 'Mi Perú', buscar: ['mi peru'] },
  { nombre: 'Ventanilla', buscar: ['ventanilla'] },
];

/** Distritos visibles en la tarjeta antes de resumir con "+N". */
export const MAX_DISTRITOS_TARJETA = 2;
