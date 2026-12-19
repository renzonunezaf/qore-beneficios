# Revisar el top 10 de fotos de cada restaurante

Base: la carpeta del lote que indica tu encargo (salida de hojas.py).

Cada restaurante de tu grupo es una subcarpeta con:
- seleccion.jpg: hoja con las fotos elegidas (hasta 10). Cada foto lleva su número `n` en un recuadro rojo y, debajo, "tipo · estilo · calidad" y su descripción.
- seleccion.json: las mismas fotos con sus datos (n, tipo, descripcion, tema…).

Estas fotos se mostrarán en una app para elegir restaurante. Deben verse apetitosas y profesionales en un celular.

Para CADA subcarpeta de tu grupo:
1. Abre seleccion.jpg con Read (muestra la imagen) y, si te hace falta, seleccion.json.
2. Marca para VETAR las fotos que no deberían estar:
   - personas reconocibles en primer plano (caras), o manos/brazos que dominan la foto;
   - borrosa, movida, muy oscura o mal encuadrada;
   - plato a medio comer, mesa desordenada o sucia;
   - no muestra este restaurante: captura de pantalla, afiche, collage, logo, texto o marca de agua encima, foto de otro lugar;
   - repetida: mismo plato o mismo rincón que otra foto del top (veta la peor de las dos);
   - poco atractiva o irrelevante (baños, estacionamiento, cocina, pasillo vacío, objetos decorativos sueltos).
   No vetes por gusto: si la foto es correcta, se queda.
3. Corrige datos mal puestos de las que se quedan: `tipo` equivocado (exterior, interior, plato, bebida) o `descripcion` falsa o imprecisa (español, máximo 8 palabras).
4. Escribe con Write, SOLO si hace falta:
   - vetadas.json: lista de números, p. ej. [12, 40]
   - correcciones.json: {"12": {"tipo": "interior"}, "7": {"descripcion": "Ceviche clásico con camote"}}
   Si ya existen, reemplázalos con tu versión completa.

No modifiques ni crees ningún otro archivo; no borres nada; no escribas scripts.
Al terminar responde solo con una línea por subcarpeta: "<carpeta>: vetadas [..] · correcciones N" (o "<carpeta>: ok").
