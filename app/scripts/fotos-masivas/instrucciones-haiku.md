# Clasificar fotos de restaurantes (hojas de contacto)

Base: la carpeta del lote que indica tu encargo (salida de hojas.py).

Cada restaurante de tu tanda es una subcarpeta de la base con:
- manifiesto.json: `restaurante` (nombre), `hojas` (lista de hojas con el rango de números) y `fotos`. Solo debes clasificar las fotos con `"candidata": true` (son las que aparecen en las hojas).
- hoja-01.jpg, hoja-02.jpg, …: cuadrículas de hasta 4x4 miniaturas; cada miniatura lleva su número `n` en un recuadro rojo arriba a la izquierda.

Para CADA restaurante de tu tanda, en orden:
1. Abre manifiesto.json con Read (si es largo, basta con ver `restaurante` y `hojas`; los números candidatos son los que aparecen en las hojas).
2. Abre CADA hoja con Read (Read muestra imágenes) y mira cada miniatura con atención.
3. Escribe con Write el archivo clasificacion.json en esa misma subcarpeta, con TODAS las fotos que aparecen en sus hojas, sin saltarte ninguna.

Para cada foto:
- n: número del recuadro rojo.
- tipo: "exterior" (fachada, entrada, letrero, terraza vista desde fuera), "interior" (salón, barra, mesas, decoración), "plato" (comida, incluidos postres), "bebida" (tragos, jugos, café sin comida protagonista), "carta" (menú impreso, pizarra, lista de precios) u "otro" (personas como protagonistas, capturas de pantalla, logos, afiches, baños, cocina sucia, cosas que no sirven).
- estilo: "cliente" (foto de celular de un comensal), "profesional" (foto de estudio o del propio restaurante: luz y composición cuidadas) o "grafico" (afiche, promoción con texto encima, logo, collage).
- calidad: entero 1 a 5. 5 = excelente: nítida, bien iluminada, sujeto centrado y apetitoso, mesa ordenada. 3 = correcta. 1 = borrosa, oscura, cortada o desordenada.
- apta: true si serviría para mostrar el restaurante en una app. false si hay personas reconocibles en primer plano, es captura/afiche/collage, está muy oscura o borrosa, la mesa está muy desordenada o el plato está a medio comer.
- descripcion: español, máximo 8 palabras, concreta (p. ej. "Lomo saltado con papas fritas", "Barra con botellas iluminadas", "Fachada con letrero en la avenida").
- tema: nombre corto normalizado de lo que muestra, para detectar repetidos: el plato ("lomo saltado", "pizza pepperoni", "ceviche") o el rincón del local ("barra", "salón principal", "terraza", "fachada", "zona de juegos"). Fotos del mismo plato o del mismo rincón deben llevar exactamente el mismo tema.

Forma exacta del archivo:
{"restaurante": "<nombre del manifiesto>", "fotos": [{"n": 1, "tipo": "plato", "estilo": "cliente", "calidad": 4, "apta": true, "descripcion": "...", "tema": "..."}, ...]}

Reglas:
- No modifiques ni crees otros archivos; no borres nada.
- Si una carpeta no tiene hojas, sáltala.
- Al terminar responde solo con una línea por restaurante: "<carpeta>: N fotos clasificadas".
