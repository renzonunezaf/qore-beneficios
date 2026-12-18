# Beneficios Qore BCP · Restaurantes (niveles 2, 3 y 4)

Dataset de los descuentos Qore en restaurantes, armado desde el sitio público del BCP
(`https://www.viabcp.com/qore/beneficios`), para usarlo en una app propia de consulta y cálculo.

## Estructura

```
qore-beneficios/
├── data/
│   ├── beneficios-restaurantes.json   ← dataset principal (usar este en la app)
│   ├── beneficios-restaurantes.csv    ← mismo dataset en tabla plana (Excel)
│   ├── catalogo-completo.json         ← catálogo original del BCP (todas las categorías)
│   ├── descarga/                      ← lotes guardados por el navegador (fuente cruda)
│   └── raw/                           ← ficha HTML de cada beneficio + _estado-fichas.json
└── scraper/
    ├── package.json
    └── src/
        ├── config.js       configuración (filtros, rutas, archivos)
        ├── catalogo.js     lectura y filtro del catálogo
        ├── importar.js     ordena los lotes del navegador en data/
        ├── detalle.js      lectura de cada ficha (selectores del BCP)
        ├── normalizar.js   interpretación de condiciones en campos estructurados
        ├── exportar.js     escritura de JSON y CSV
        └── index.js        orquesta el procesamiento
```

## Cómo actualizarlo

1. **Descargar** (lo hace el navegador, porque el sitio del BCP rechaza clientes que no son navegador):
   abrir `https://www.viabcp.com/qore/beneficios` en un navegador normal y bajar el catálogo y las fichas
   como lotes `qore-beneficios-parte-*.json` a `data/descarga/` (cada lote trae `fichas: [{ruta, status, ok, html}]`
   y uno de ellos el `catalogo`).
2. **Procesar** (desde `scraper/`): `npm install` (solo la primera vez) y luego `npm run todo`.

Los filtros (categoría y niveles) se cambian en `scraper/src/config.js`.

## Esquema de `beneficios-restaurantes.json`

`{ meta, beneficios: [...] }`

**meta**: fuente, `descargadoEn`, `fechaReferenciaVigencia`, filtros, totales, `sinFichaPublicada` y notas.

**Cada beneficio**

| Campo | Contenido |
|---|---|
| `id`, `slug` | identificador del catálogo y de la ficha |
| `comercio` | nombre del restaurante |
| `niveles`, `nivelesEnAlcance` | niveles Qore donde aplica (todos / solo 2-4) |
| `ciudades` | ciudades donde aplica (según catálogo) |
| `descuento` | `{texto, tipo, valor, textoFicha}`; tipo = `porcentaje`, `precio_fijo_soles`, `soles_de_descuento` o `cortesia`; `texto` viene del catálogo y `textoFicha` de la ficha |
| `tope` | `{monto, alcance, texto}`; tope en soles y si es por mesa, por cuenta, etc. |
| `vigencia` | `{texto, desde, hasta, hastaEfectiva, vigente, venceSegunCatalogo, uso, usoSegunCondiciones, inconsistenciaUso}` |
| `modalidad` | `{salon, paraLlevar, delivery, texto}` |
| `exclusividad` | `{segunCatalogo, etiquetaFicha, cuentaSueldo, mencionaCuentaSueldo}` |
| `medioPago` | `{debitoBcp, creditoBcp, soloTarjetasQore, puntosQore, texto}` |
| `requisitos` | `{dniFisico, titularPresente, noAcumulable}` |
| `restricciones` | `{fechasExcluidas, diasYHorarios, locales, alcanceConsumo, reserva, frecuencia, limitePorMesa, comensales}` |
| `contacto` | oraciones con teléfonos, WhatsApp, correos o enlaces |
| `codigoDescuento` | código si la ficha lo publica |
| `descripcion` | texto "Consideraciones del beneficio" |
| `condiciones` | todas las condiciones, una oración por elemento (texto original del BCP) |
| `condicionesEspecificas` | las condiciones sin las frases estándar que se repiten en todas las fichas |
| `alertas` | problemas de datos detectados en lo que publica el BCP |
| `fichaPublicada`, `notaFicha` | si la ficha existe; si no, por qué |
| `direcciones` | siempre `null`: el sitio público no publica direcciones de locales |
| `urlFicha`, `urlImagen` | enlaces del BCP |

**Booleanos tri-estado**: `true` lo permite o exige; `false` lo excluye; `null` no hay condiciones publicadas
o el texto no lo indica. Todo campo derivado sale del texto de `condiciones`, que es la fuente a consultar ante dudas.
