# Top 10 de fotos a partir de muchas fotos por restaurante

Para carpetas grandes (`Downloads\Fotos_Restaurantes\<Restaurante>\Local N - …\*.jpg`).
`<lote>` es una carpeta de trabajo fuera del repo (por ejemplo, en Temp).

1. **Filtro y hojas** (local, sin IA): `python -I hojas_paralelo.py <origen> <lote>`
   - Mide nitidez, brillo y dHash; quita duplicadas y fotos con lado menor < 700 px.
   - Si quedan más de 96, reparte el tope entre locales (por nitidez).
   - Escribe `<lote>/<slug>/manifiesto.json` y `hoja-NN.jpg` (4x4 miniaturas numeradas).
   - Salta los restaurantes que ya tienen manifiesto.
2. **Tandas:** `python -I lotes.py <lote> 32` agrupa los restaurantes en tandas de unas 32 hojas.
3. **Clasificación:** un agente Haiku por tanda, con `instrucciones-haiku.md`. Escribe
   `clasificacion.json` (tipo, estilo, calidad, apta, descripción, tema).
4. **Top 10:** `python -I seleccion.py <origen> <lote>`. Aplica cupos (1 exterior,
   2 interiores, 1 bebida, platos) y no repite un mismo tema; prefiere tomas de cliente.
   Escribe `seleccion.json` y `seleccion.jpg`.
5. **Revisión:** agentes Sonnet con `instrucciones-revision.md` (unas 20 hojas cada uno)
   escriben `vetadas.json` y `correcciones.json`. Después se repite el paso 4.
6. **Al índice:** `node a-indice.mjs <lote> <origen> <raíz del repo>` actualiza
   `data/enriquecido/fotos-elegidas.json`. Luego `npm run fotos:elegidas` las convierte a
   WebP de 1200 px en `public/fotos-elegidas/`.
