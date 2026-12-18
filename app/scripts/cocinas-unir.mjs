/**
 * Une los resultados de la investigación de estilos de cocina en un solo archivo.
 *
 *   npm run cocinas:unir
 *
 * Lee data/enriquecido/cocinas/resultado-*.json, valida cada entrada (clave conocida,
 * estilos de la lista cerrada, confianza válida, fuentes con URL) y las agrega a
 * data/enriquecido/cocinas.json, conservando lo ya investigado. Informa los problemas
 * y no incluye las entradas inválidas.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raizApp = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(readFileSync(path.join(raizApp, 'proyecto.config.json'), 'utf8'));
const dirEnriquecido = path.resolve(raizApp, config.enriquecido.directorio);
const archivoCocinas = path.join(dirEnriquecido, config.enriquecido.cocinas);
const dirTrabajo = path.join(dirEnriquecido, config.enriquecido.trabajoCocinas);

const CONFIANZAS = new Set(['alta', 'media', 'baja']);

/** Dominios que no se enlazan como fuente (p. ej. marcados como phishing por el navegador). */
const DOMINIOS_BLOQUEADOS = ['bonbeef.pe'];
const fuenteSegura = (url) => {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '');
    return !DOMINIOS_BLOQUEADOS.some((d) => host === d || host.endsWith(`.${d}`));
  } catch {
    return false;
  }
};

/** Unifica apóstrofos como claveRestaurante (src/lib/cocina.ts); une variantes del mismo comercio. */
const unificarClave = (clave) => clave.replace(/[´’‘`]/g, "'");

const fuenteConfig = readFileSync(path.join(raizApp, 'src/config/cocinas.ts'), 'utf8');
const estilosValidos = new Set([...fuenteConfig.matchAll(/id: '([^']+)',\s*etiqueta:/g)].map((m) => m[1]));

/** Claves conocidas: las de los archivos de pendientes (contexto de la investigación). */
const pendientes = new Map();
for (const f of readdirSync(dirTrabajo).filter((n) => /^pendientes-\d+\.json$/.test(n))) {
  for (const r of JSON.parse(readFileSync(path.join(dirTrabajo, f), 'utf8')).restaurantes) pendientes.set(r.clave, r);
}

const existente = existsSync(archivoCocinas) ? JSON.parse(readFileSync(archivoCocinas, 'utf8')) : { restaurantes: {} };
const restaurantes = { ...existente.restaurantes };
const problemas = [];
let agregados = 0;

for (const f of readdirSync(dirTrabajo).filter((n) => /^resultado-\d+\.json$/.test(n)).sort()) {
  let datos;
  try {
    datos = JSON.parse(readFileSync(path.join(dirTrabajo, f), 'utf8'));
  } catch (e) {
    problemas.push(`${f}: JSON inválido (${e.message})`);
    continue;
  }
  for (const r of datos.restaurantes ?? []) {
    const id = `${f} → ${r.comercio ?? r.clave}`;
    if (!pendientes.has(r.clave)) {
      problemas.push(`${id}: clave desconocida "${r.clave}"`);
      continue;
    }
    const esRestaurante = r.esRestaurante !== false;
    const estilos = (r.estilos ?? []).filter((e) => estilosValidos.has(e));
    const invalidos = (r.estilos ?? []).filter((e) => !estilosValidos.has(e));
    if (invalidos.length) problemas.push(`${id}: estilos inválidos descartados ${JSON.stringify(invalidos)}`);
    if (esRestaurante && !estilos.length) {
      problemas.push(`${id}: sin estilos válidos, no se incluye`);
      continue;
    }
    if (!CONFIANZAS.has(r.confianza)) problemas.push(`${id}: confianza inválida "${r.confianza}" (se usa "baja")`);
    const fuentes = (r.fuentes ?? []).filter(
      (x) => typeof x?.url === 'string' && /^https?:\/\//.test(x.url) && fuenteSegura(x.url),
    );
    if (!fuentes.length) problemas.push(`${id}: sin fuentes con URL`);
    restaurantes[unificarClave(r.clave)] = {
      comercio: pendientes.get(r.clave).comercio,
      estilos: [...new Set(estilos)].slice(0, 3),
      confianza: CONFIANZAS.has(r.confianza) ? r.confianza : 'baja',
      descripcionBreve: typeof r.descripcionBreve === 'string' ? r.descripcionBreve.slice(0, 200) : null,
      fuentes: fuentes.slice(0, 3).map((x) => ({ titulo: String(x.titulo ?? new URL(x.url).hostname), url: x.url })),
      notas: typeof r.notas === 'string' && r.notas.trim() ? r.notas.trim() : null,
      esRestaurante,
    };
    if (!esRestaurante) restaurantes[unificarClave(r.clave)].estilos = [];
    agregados++;
  }
}

/*
 * Ajustes revisados a mano (data/enriquecido/cocinas/ajustes.json): se aplican al final y
 * prevalecen sobre la investigación. Forma: { "<clave>": { campos a reemplazar, "motivo": "..." } }.
 */
const archivoAjustes = path.join(dirTrabajo, 'ajustes.json');
if (existsSync(archivoAjustes)) {
  const ajustes = JSON.parse(readFileSync(archivoAjustes, 'utf8'));
  for (const [claveCruda, cambios] of Object.entries(ajustes)) {
    if (claveCruda.startsWith('$')) continue;
    const clave = unificarClave(claveCruda);
    const base = restaurantes[clave] ?? {
      comercio: pendientes.get(claveCruda)?.comercio ?? clave,
      estilos: [],
      confianza: 'alta',
      descripcionBreve: null,
      fuentes: [],
      notas: null,
      esRestaurante: true,
    };
    const { motivo, ...resto } = cambios;
    restaurantes[clave] = { ...base, ...resto, notas: [base.notas, motivo].filter(Boolean).join(' ') || null };
    if (restaurantes[clave].esRestaurante === false) restaurantes[clave].estilos = [];
    console.log(`Ajuste aplicado: ${restaurantes[clave].comercio}`);
  }
}

const faltantes = [...pendientes.keys()].filter((k) => !restaurantes[unificarClave(k)]);
const salida = {
  generadoEn: new Date().toISOString(),
  metodo: 'Investigación en internet (sitio oficial, redes, Google Maps, TripAdvisor, delivery, prensa) por agentes de IA; revisable por el usuario.',
  restaurantes: Object.fromEntries(Object.entries(restaurantes).sort(([a], [b]) => a.localeCompare(b))),
};
writeFileSync(archivoCocinas, JSON.stringify(salida, null, 2) + '\n');

console.log(`Agregados/actualizados: ${agregados}. Total investigados: ${Object.keys(restaurantes).length}.`);
const porConfianza = Object.values(restaurantes).reduce((m, r) => ({ ...m, [r.confianza]: (m[r.confianza] ?? 0) + 1 }), {});
console.log('Por confianza:', JSON.stringify(porConfianza));
if (faltantes.length) console.log(`Sin investigar (${faltantes.length}):`, faltantes.join(', '));
if (problemas.length) {
  console.log(`\nProblemas (${problemas.length}):`);
  problemas.forEach((p) => console.log(' -', p));
}
