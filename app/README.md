# Beneficios Qore · Restaurantes (app)

App web para consultar y comparar los beneficios Qore del BCP en restaurantes y planificar
salidas: filtros (nivel, día de la salida, estilo de cocina, modalidad, descuento…), ficha
con la letra pequeña, calculadora de ahorro, comparación, favoritos y "ya usado", carta y
contactos de los restaurantes de Lima, y locales en vivo desde Google Maps.

- **En tu PC:** http://localhost:5173
- **Publicada:** https://renzonunezaf.github.io/qore-beneficios/

## Levantar la app

Requisitos: Node 24 y npm. Para copiar las cartas, además Python con Playwright y Microsoft
Edge (ya instalados en esta PC).

```powershell
cd app
npm install
npm run dev
```

Se abre en http://localhost:5173. Si cambias `data/beneficios-restaurantes.json`, la app se
recarga sola. Si creas por primera vez un archivo de `data/enriquecido/`, reinicia `npm run dev`.

## Publicar

Cada `git push` a `main` publica la app en GitHub Pages: el flujo
[`.github/workflows/publicar.yml`](../.github/workflows/publicar.yml) corre las pruebas,
compila y publica. El avance se ve en la pestaña **Actions** del repositorio y tarda un par
de minutos.

En la versión publicada:

- Las cartas se abren desde su enlace oficial; las **copias locales** solo están en tu PC.
- Favoritos, "ya usado", tu nivel y el tema se guardan **en cada navegador** (no se
  sincronizan entre el celular y la PC).
- El sitio es público: cualquiera con el enlace puede abrirlo. Los datos son los públicos del BCP.

**Vista previa al compartir:** el título, la descripción y la imagen salen de `compartir` en
`proyecto.config.json` y de `public/compartir.jpg`. WhatsApp guarda la vista previa de cada
enlace un tiempo; si cambias la imagen y no se actualiza, comparte el enlace con algo al final,
por ejemplo `https://renzonunezaf.github.io/qore-beneficios/?v=2`.

## Google Places (dirección, horario, calificación)

La app consulta Google Places API (New) directamente desde el navegador.

| Dónde | Variable |
|---|---|
| Tu PC | `app/.env.local` → `VITE_GOOGLE_PLACES_API_KEY=…` (no se sube a git) |
| Publicada | Secreto del repositorio `GOOGLE_PLACES_API_KEY` (Settings → Secrets → Actions) |

Sin clave, la app funciona igual y muestra los botones de Google Maps.

La clave queda visible dentro del sitio publicado, por eso en Google Cloud (proyecto
`qore-beneficios`, clave "qore-beneficios Places (Worker)") tiene estas protecciones:

- **Solo Places API (New).**
- **Solo desde** `https://renzonunezaf.github.io/*`, `http://localhost:5173/*` y
  `http://localhost:4173/*`. (Va el dominio sin la ruta del repositorio: al llamar a Google, el
  navegador solo envía el origen del sitio.)
- **Tope de 30 búsquedas por día** (cuota `SearchTextRequest per day`). Con eso no se pueden
  pasar las 1,000 búsquedas gratis del mes. Al llegar al tope, la ficha lo avisa y muestra los
  enlaces a Maps hasta el día siguiente.
- **Tope de 30 fotos por día** (cuota `GetPhotoMediaRequest per day`). Las fotos de cada local
  se cargan solo al tocar **Ver fotos** (3 por local, con su autor, como exige Google). Con el
  tope no se pasan las 1,000 fotos gratis del mes.
- **Alerta de presupuesto** "Alerta S/ 5 al mes" (correo al 50 %, 90 % y 100 %). Solo avisa,
  no detiene el gasto: el freno real es el tope diario.

Cada ficha que abres hace una búsqueda (se recuerda mientras la pestaña está abierta). Los
resultados de Google no se guardan: sus términos lo limitan. Lo único que Google permite guardar
son los identificadores de cada local (`place_id`): están en `data/enriquecido/lugares.json`
(ver "Mapeo de locales").

### Mapeo de locales

`lugares.json` dice qué locales de Google son de cada restaurante de Lima. Con eso la ficha:

- muestra solo esos locales (no se cuelan negocios con nombres parecidos) y los pide todos, aunque
  sean más de 5;
- si Google no responde (tope diario, sin clave), igual muestra un botón por local que abre su
  ficha exacta en Google Maps, con todas sus fotos.

Para generarlo o actualizarlo (cuesta una búsqueda por restaurante, unas 125):

1. Sube temporalmente la cuota `SearchTextRequest per day` (p. ej. a 300) en Google Cloud.
2. Con `npm run dev` abierto en http://localhost:5173, en la consola del navegador:
   - `await qoreMapearLugares()`: todos los restaurantes de Lima;
   - `await qoreMapearLugares({ soloNuevos: true })`: solo los que no tienen locales;
   - `await qoreMapearLugares({ claves: ['panchita'] })`: solo esos.

   Se ejecuta en el navegador porque la clave solo acepta consultas desde localhost y el sitio.
   Devuelve un informe con los nombres aceptados y descartados para revisarlos (no se guardan).
3. Si un nombre se confunde con otro negocio o Google lo escribe distinto, ajusta `reglas` o
   `alias` en `src/config/mapeo-lugares.json` y vuelve a mapear esas claves.
4. Baja la cuota a 30 y reinicia `npm run dev` si `lugares.json` se creó por primera vez.
5. Verifica el mapeo (ver abajo) y quita lo que no sea el restaurante.

### Verificación de locales y coordenadas

Al publicar, `npm run coordenadas` pide a Google la ubicación, el nombre y la dirección de cada
local (el nombre y la dirección solo en memoria) y guarda en `public/coordenadas.json` solo las
coordenadas de los que son el restaurante ([scripts/lib/verificarLugares.mjs](scripts/lib/verificarLugares.mjs)):

- si su dirección coincide con una sede investigada (calle y número), se acepta;
- si investigamos todas sus sedes de Lima (menos de 8) y no coincide con ninguna, se descarta;
- si no, el nombre en Google debe ser el del comercio, sin palabras antes ni un número extra
  (así "Cafe de Lima 2" no pasa por Café de Lima).

Para revisarlo en tu PC (unas 513 consultas de la cuota `GetPlaceRequest per day`):

- `npm run coordenadas -- --informe <archivo.tsv>`: tabla con el veredicto, el nombre y la
  dirección en Google de cada local (no la subas a git);
- `npm run coordenadas -- --podar`: quita de `lugares.json` los locales descartados.

Si cambias las reglas, sube `VERSION` en `scripts/coordenadas.mjs` para verificar todo de nuevo.

## Renovación trimestral del catálogo

El BCP renueva los beneficios cada trimestre (el actual vence el 31 dic. 2026; el siguiente
empezaría alrededor del 3 ene. 2027). La app avisa 21 días antes del fin de la vigencia.

1. **Descargar el catálogo** desde el navegador (el BCP rechaza clientes que no son
   navegador): ver "Cómo actualizarlo" en el [README del procesador](../README.md).
2. **Procesar:** `npm run actualizar-datos` (ejecuta el procesador en `scraper/`; la app abierta
   se recarga sola).
3. **Estilos de cocina de los restaurantes nuevos:**
   - `npm run cocinas:pendientes -- 5` lista los que faltan, repartidos en 5 archivos
     (`data/enriquecido/cocinas/pendientes-N.json`).
   - Pide a Claude que los investigue en internet y deje `resultado-N.json` (mismo formato que
     los anteriores).
   - `npm run cocinas:unir` valida y une. Correcciones a mano: `data/enriquecido/cocinas/ajustes.json`.
4. **Carta y contactos de los restaurantes nuevos de Lima:** igual que el paso 3, con
   `npm run contactos:pendientes -- 5` y `npm run contactos:unir`.
5. **Copias de las cartas:**
   - `npm run cartas:descargar` copia las que faltan.
   - `npm run cartas:descargar -- --todas` revisa todas y guarda una versión nueva de las que
     cambiaron (las anteriores se conservan).
   - En la ficha, en desarrollo, el botón **Actualizar copia** revisa una sola.
6. **Fotos del local de los restaurantes nuevos** (del sitio oficial, enlazadas, no copiadas):
   `npm run fotos:pendientes -- 5`, investigar con agentes (`resultado-N.json`) y
   `npm run fotos:unir`, que comprueba que cada enlace siga cargando. Nunca fotos de Google
   Maps, redes sociales ni delivery.
   - **Fotos elegidas** (las mejores tomas, se muestran primero): deja las fotos en
     `Downloads\Fotos_Restaurantes\<Restaurante>\` (pueden ir por subcarpeta de local) o en
     `Downloads\Restaurantes\<Restaurante>\`. Para elegir el top 10 de muchas fotos:
     1. Un filtro local quita duplicadas, fotos chicas (< 700 px) y, si hay muchas, deja hasta
        96 candidatas repartidas entre locales; arma hojas de 16 miniaturas numeradas.
     2. Agentes con un modelo económico (Haiku) clasifican cada foto: tipo (exterior, interior,
        plato, bebida, carta, otro), estilo (cliente, profesional, gráfico), calidad de 1 a 5,
        si sirve, descripción y tema (plato o rincón del local).
     3. Se arma el top 10 con cupos (1 exterior, 2 interiores, 1 bebida, platos distintos),
        prefiriendo las tomas de clientes, y se revisa la hoja final de cada restaurante.
     4. La selección (archivo, tipo y descripción) va a `data/enriquecido/fotos-elegidas.json`
        y `npm run fotos:elegidas` las convierte a WebP de 1200 px sin metadatos en
        `public/fotos-elegidas/` y escribe su `ruta` en el índice.
7. **Locales en Google de los restaurantes nuevos:** `qoreMapearLugares({ soloNuevos: true })`
   (ver "Mapeo de locales"). Google recomienda refrescar los `place_id` cada tanto: una vez al
   año, `qoreMapearLugares()` completo.
8. **Imagen para compartir:** `npm run imagen-compartir` la regenera con las cifras del nuevo
   catálogo (`public/compartir.jpg`).
9. **Revisar** la app en http://localhost:5173 y **publicar** con `git push`.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Levanta la app en http://localhost:5173 |
| `npm run build` | Verifica tipos y compila en `dist/` (con la ruta base de GitHub Pages) |
| `npm run preview` | Sirve el build en http://localhost:4173/qore-beneficios/ |
| `npm test` | Pruebas unitarias (Vitest) |
| `npm run typecheck` | Verificación de tipos |
| `npm run actualizar-datos` | Ejecuta el procesador y regenera el JSON del BCP |
| `npm run cocinas:pendientes [-- N]` | Restaurantes sin estilo investigado |
| `npm run cocinas:unir` | Valida y une los estilos investigados |
| `npm run contactos:pendientes [-- N]` | Restaurantes de Lima sin carta/contactos investigados |
| `npm run contactos:unir` | Valida y une carta y contactos |
| `npm run cartas:descargar [-- --todas \| --clave "<clave>"]` | Copias locales de las cartas |
| `npm run fotos:pendientes [-- N]` | Restaurantes con sitio web sin fotos del local investigadas |
| `npm run fotos:unir [-- --sin-red]` | Valida, comprueba y une las fotos del local |
| `npm run imagen-compartir` | Imagen de vista previa para compartir el enlace (WhatsApp) |
| `npm run fotos:elegidas [-- "<clave>"]` | Optimiza las fotos elegidas a mano (WebP sin metadatos) |

## Datos

- **Fuente de verdad:** `data/beneficios-restaurantes.json` (lo genera el procesador; la app lo
  lee tal cual y lo valida al cargar). Los campos tri-estado (`true`/`false`/`null`) se respetan:
  `null` se muestra como "No indica", nunca como "No".
- **Datos agregados por la app** (`data/enriquecido/`), investigados en internet con su fuente:
  - `cocinas.json`: estilo de cocina de cada restaurante.
  - `descuentos-por-nivel.json`: descuentos vistos en la app del BCP que su web pública no
    distingue por nivel (ver abajo).
  - `contactos.json`: carta, sitio, teléfonos, WhatsApp, redes y locales de Lima. Solo de fuentes
    del propio restaurante y del BCP; nunca de Google Maps.
  - `lugares.json`: `place_id` de los locales de Lima en Google Maps (nada más de Google).
  - `cartas/indice.json`: copias de las cartas y sus versiones. Los archivos (`cartas/archivos/`)
    no van a git por su tamaño.
- **Descuentos por nivel:** la web pública del BCP a veces publica un solo descuento para los
  niveles 1 a 5 aunque su app muestre otro (La Cuadra de Salvador: 30 % en la web, 50 % en la app
  con nivel 4). No hay fuente pública para saberlo: se confirma en la app del BCP y se anota en
  `descuentos-por-nivel.json` (`id` y `descuentoPublicado` del catálogo, `vigenteHasta`, y en
  `confirmados` los niveles, el porcentaje, el tope o `null`, y la fecha). La app muestra el
  descuento confirmado solo a esos niveles y el publicado a los demás. La corrección se ignora
  sola si el catálogo cambia ese descuento o su fecha de fin: hay que revisarla cada trimestre.
- **Correcciones tuyas** (estilo de cocina, favoritos, usados) viven en el navegador.
- Rutas, textos, colores y umbrales están en `proyecto.config.json`, `src/config/` y
  `src/styles/tokens.css`.

## Estructura

```
app/
├── proyecto.config.json   rutas de datos, publicación y ajustes de los scripts
├── src/
│   ├── components/        piezas de interfaz reutilizables
│   ├── features/          pantallas: listado, detalle, calculadora, comparar, marcas, resumen
│   ├── hooks/             estado (filtros, nivel, marcas, Places…)
│   ├── lib/               lógica pura (filtros, orden, ahorro, fechas, Places…), con pruebas
│   ├── config/            textos, umbrales y parámetros
│   ├── types/             tipos del esquema del README del procesador
│   └── styles/            tokens de diseño (modo claro y oscuro) y animaciones
├── scripts/               actualizar datos, investigar/unir cocinas y contactos, copiar cartas
└── tests/                 pruebas unitarias
```
