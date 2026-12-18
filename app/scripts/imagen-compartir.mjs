/**
 * Genera la imagen de vista previa para compartir el enlace (WhatsApp, redes).
 *
 *   npm run imagen-compartir
 *
 * Arma una tarjeta en HTML con el estilo de la app y datos reales del dataset (cantidad de
 * beneficios y restaurantes de la ciudad configurada, descuento máximo y el beneficio con
 * mayor descuento como ejemplo) y la captura con Playwright como JPEG en public/.
 * Conviene volver a generarla en cada renovación del catálogo.
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const raizApp = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(readFileSync(path.join(raizApp, 'proyecto.config.json'), 'utf8'));
const C = config.compartir;
const { beneficios } = JSON.parse(
  readFileSync(path.resolve(raizApp, config.datos.directorio, config.datos.archivo), 'utf8'),
);

// ---- Datos (solo lo que trae el dataset) ----------------------------------------------
const deLaCiudad = beneficios.filter((b) => b.ciudades.includes(C.ciudad) && b.vigencia.vigente !== false);
const restaurantes = new Set(deLaCiudad.map((b) => b.comercio.trim().toLowerCase())).size;
const porcentuales = deLaCiudad.filter((b) => b.descuento.tipo === 'porcentaje' && typeof b.descuento.valor === 'number');
const maximo = Math.max(...porcentuales.map((b) => b.descuento.valor));
// Ejemplo: el de mayor descuento con tope y foto (si empata, el de mayor tope).
const ejemplo = [...porcentuales]
  .filter((b) => b.urlImagen && b.tope.monto)
  .sort((a, z) => z.descuento.valor - a.descuento.valor || z.tope.monto - a.tope.monto)[0];

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fuente = pathToFileURL(
  path.join(raizApp, 'node_modules/@fontsource-variable/montserrat/files/montserrat-latin-wght-normal.woff2'),
).href;
const modalidades = ejemplo
  ? [
      ['Salón', ejemplo.modalidad.salon],
      ['Para llevar', ejemplo.modalidad.paraLlevar],
      ['Delivery', ejemplo.modalidad.delivery],
    ].filter(([, v]) => v === true)
  : [];

// ---- Tarjeta (colores y fuente de la app: tokens del tema oscuro) ---------------------
const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><style>
@font-face { font-family: 'Montserrat'; src: url('${fuente}') format('woff2'); font-weight: 100 900; }
* { box-sizing: border-box; margin: 0; }
body { width: ${C.ancho}px; height: ${C.alto}px; overflow: hidden; background: #18191b; color: #fff;
  font-family: 'Montserrat', sans-serif; position: relative; }
.mancha { position: absolute; border-radius: 50%; filter: blur(90px); }
.m1 { width: 620px; height: 520px; left: -160px; top: -200px; background: rgb(0 42 141 / .55); }
.m2 { width: 560px; height: 460px; left: 260px; top: 300px; background: rgb(104 71 149 / .5); }
.m3 { width: 520px; height: 420px; right: -120px; top: -140px; background: rgb(255 98 63 / .32); }
.m4 { width: 420px; height: 360px; right: 40px; bottom: -220px; background: rgb(181 156 226 / .45); }
.contenido { position: relative; display: flex; gap: 56px; padding: 64px 72px; height: 100%; }
.izq { flex: 1; display: flex; flex-direction: column; }
.marca { display: flex; align-items: center; gap: 16px; }
.logo { width: 64px; height: 64px; border-radius: 16px; display: grid; place-items: center;
  background: linear-gradient(135deg, #d9472a, #b59ce2); font-weight: 800; font-size: 34px; }
.eyebrow { font-size: 18px; font-weight: 700; letter-spacing: .14em; color: #c1c2c8; text-transform: uppercase; }
h1 { margin-top: 40px; font-size: 58px; line-height: 1.06; font-weight: 800; letter-spacing: -.025em; }
h1 em { font-style: normal; color: #ff623f; }
p { margin-top: 22px; font-size: 25px; line-height: 1.4; color: #c1c2c8; max-width: 560px; }
.datos { margin-top: auto; display: flex; gap: 12px; }
.dato { padding: 12px 20px; border-radius: 999px; background: rgb(255 255 255 / .1);
  border: 1px solid rgb(255 255 255 / .14); font-size: 20px; color: #c1c2c8; }
.dato b { color: #fff; font-weight: 700; }
.tarjeta { width: 360px; align-self: center; border-radius: 22px; overflow: hidden;
  background: rgb(14 15 18 / .72); border: 1px solid rgb(255 255 255 / .12);
  box-shadow: 0 30px 80px -20px rgb(0 0 0 / .6); transform: rotate(2.5deg); }
/* Foto del BCP si carga; si no (el BCP puede rechazar navegadores automatizados), solo la franja. */
.foto { display: block; width: 100%; height: 190px; object-fit: cover; }
.franja { height: 6px; background: linear-gradient(90deg, #d9472a, #b59ce2); }
.cuerpo { padding: 20px 22px 24px; }
.nombre { font-size: 24px; font-weight: 700; }
.ciudad { margin-top: 4px; font-size: 16px; color: #c1c2c8; }
.cifras { margin-top: 16px; display: flex; align-items: flex-end; justify-content: space-between;
  padding: 14px 16px; border-radius: 14px; background: rgb(255 255 255 / .06); }
.pct { font-size: 52px; font-weight: 800; color: #ff623f; line-height: 1; letter-spacing: -.03em; }
.etq { font-size: 14px; color: #c1c2c8; margin-top: 4px; }
.tope { text-align: right; }
.tope .monto { font-size: 24px; font-weight: 800; }
.chips { margin-top: 14px; display: flex; gap: 8px; }
.chip { font-size: 14px; padding: 5px 12px; border-radius: 999px; background: rgb(52 199 120 / .16); color: #6fe3a4; }
</style></head><body>
<div class="mancha m1"></div><div class="mancha m2"></div><div class="mancha m3"></div><div class="mancha m4"></div>
<div class="contenido">
  <div class="izq">
    <div class="marca"><div class="logo">Q</div><div class="eyebrow">Beneficios Qore · BCP</div></div>
    <h1>Restaurantes con descuento, <em>en un solo lugar</em></h1>
    <p>Carta, WhatsApp, horario y letra pequeña de cada beneficio en ${esc(C.ciudad)}.</p>
    <div class="datos">
      <div class="dato"><b>${deLaCiudad.length}</b> beneficios</div>
      <div class="dato"><b>${restaurantes}</b> restaurantes</div>
      <div class="dato">hasta <b>${maximo}%</b></div>
    </div>
  </div>
  ${
    ejemplo
      ? `<div class="tarjeta">
    <img class="foto" src="${esc(ejemplo.urlImagen)}" alt="" onerror="this.remove()">
    <div class="franja"></div>
    <div class="cuerpo">
      <div class="nombre">${esc(ejemplo.comercio)}</div>
      <div class="ciudad">${esc(C.ciudad)}</div>
      <div class="cifras">
        <div><div class="pct">${ejemplo.descuento.valor}%</div><div class="etq">de descuento</div></div>
        <div class="tope"><div class="etq">Tope</div><div class="monto">S/ ${ejemplo.tope.monto}</div></div>
      </div>
      <div class="chips">${modalidades.map(([m]) => `<span class="chip">${m}</span>`).join('')}</div>
    </div>
  </div>`
      : ''
  }
</div></body></html>`;

// ---- Captura ---------------------------------------------------------------------------
const dir = mkdtempSync(path.join(tmpdir(), 'qore-compartir-'));
const archivoHtml = path.join(dir, 'tarjeta.html');
writeFileSync(archivoHtml, html);
const salida = path.join(raizApp, 'public', C.imagen);
const r = spawnSync(
  config.enriquecido.cartas.python,
  [
    path.join(raizApp, 'scripts/lib/captura-html.py'),
    archivoHtml,
    salida,
    String(C.ancho),
    String(C.alto),
    String(C.calidadJpg),
    config.enriquecido.cartas.navegador,
  ],
  { encoding: 'utf8', windowsHide: true },
);
if (r.status !== 0) {
  console.error('No se pudo generar la imagen:', r.stderr || r.stdout);
  process.exit(1);
}
const kb = Math.round(readFileSync(salida).length / 1024);
console.log(`Imagen: public/${C.imagen} (${C.ancho}×${C.alto}, ${kb} KB)`);
console.log(`Datos: ${deLaCiudad.length} beneficios, ${restaurantes} restaurantes, hasta ${maximo}%; ejemplo: ${ejemplo?.comercio ?? '—'}`);
