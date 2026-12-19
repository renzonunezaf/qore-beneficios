"""Elige el top 10 de cada restaurante a partir de manifiesto.json + clasificacion.json.

Uso: python -I seleccion.py <carpeta_origen> <carpeta_lote> [<restaurante> ...]

Reglas:
- Fuera: no aptas, duplicados, no candidatas, tipo carta/otro, estilo gráfico.
- Se prefieren tomas de cliente (+1 al puntaje); las profesionales solo compiten con eso en contra.
- Cupos: 1 exterior, 2 interiores, 1 bebida, el resto platos; nunca dos fotos del mismo tema
  (mismo plato o mismo rincón del local).
- Puntaje: calidad (1-5) manda; la nitidez medida desempata.
Escribe seleccion.json y seleccion.jpg (hoja con las elegidas, en orden).
"""
import json
import sys
import unicodedata
import re
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

TOTAL = 10
CUPOS = {'exterior': 1, 'interior': 2, 'bebida': 1}
ORDEN = {'exterior': 0, 'interior': 1, 'plato': 2, 'bebida': 3}


def slug(t):
    t = unicodedata.normalize('NFD', t).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', t).strip('-')


def tema(c):
    t = (c.get('tema') or c.get('plato') or '').strip().lower()
    return f"{c['tipo']}:{t}" if t else f"{c['tipo']}:#{c['n']}"


def elegir(origen, lote, nombre):
    d = lote / slug(nombre)
    if not (d / 'clasificacion.json').exists():
        print(f'{nombre}: SIN CLASIFICACION')
        return
    man = {f['n']: f for f in json.loads((d / 'manifiesto.json').read_text(encoding='utf-8'))['fotos']}
    cla = json.loads((d / 'clasificacion.json').read_text(encoding='utf-8'))['fotos']
    nit_max = max((f.get('nitidez', 0) for f in man.values()), default=1) or 1
    vetadas = set()
    if (d / 'vetadas.json').exists():
        vetadas = set(json.loads((d / 'vetadas.json').read_text(encoding='utf-8')))
    if (d / 'correcciones.json').exists():
        corr = json.loads((d / 'correcciones.json').read_text(encoding='utf-8'))
        for c in cla:
            c.update(corr.get(str(c.get('n')), {}))
    candidatas = []
    for c in cla:
        m = man.get(c.get('n'))
        if not m or not m.get('candidata') or c.get('n') in vetadas:
            continue
        if not (origen / nombre / m['archivo']).exists():  # la carpeta cambió después del manifiesto
            continue
        if not c.get('apta') or c.get('tipo') not in ORDEN or c.get('estilo') == 'grafico':
            continue
        puntaje = (c.get('calidad') or 0) + 0.5 * min(m['nitidez'] / nit_max, 1)
        if c.get('estilo') == 'cliente':
            puntaje += 1
        candidatas.append({**c, 'archivo': m['archivo'], 'puntaje': round(puntaje, 2)})
    candidatas.sort(key=lambda c: -c['puntaje'])

    elegidas, temas, usados = [], set(), {k: 0 for k in CUPOS}

    def libre(c):
        return c not in elegidas and tema(c) not in temas

    def tomar(c):
        elegidas.append(c)
        temas.add(tema(c))
        if c['tipo'] in usados:
            usados[c['tipo']] += 1

    for tipo, cupo in CUPOS.items():
        for c in candidatas:
            if usados[tipo] >= cupo:
                break
            if c['tipo'] == tipo and libre(c):
                tomar(c)
    for c in candidatas:
        if len(elegidas) >= TOTAL:
            break
        if c['tipo'] == 'plato' and libre(c):
            tomar(c)
    for c in candidatas:
        if len(elegidas) >= TOTAL:
            break
        if libre(c):
            tomar(c)
    elegidas.sort(key=lambda c: (ORDEN[c['tipo']], -c['puntaje']))

    if elegidas:
        celda = 300
        lienzo = Image.new('RGB', (5 * celda, 2 * (celda + 46)), (24, 24, 24))
        dib = ImageDraw.Draw(lienzo)
        f1 = ImageFont.load_default(size=24)
        f2 = ImageFont.load_default(size=15)
        for i, c in enumerate(elegidas):
            x, y = (i % 5) * celda, (i // 5) * (celda + 46)
            with Image.open(origen / nombre / c['archivo']) as im:
                im = ImageOps.exif_transpose(im).convert('RGB')
                im.thumbnail((celda, celda))
                lienzo.paste(im, (x + (celda - im.width) // 2, y + (celda - im.height) // 2))
            dib.rectangle([x, y, x + 52, y + 32], fill=(220, 30, 60))
            dib.text((x + 6, y + 3), str(c['n']), font=f1, fill=(255, 255, 255))
            dib.text((x + 4, y + celda + 4), f"{c['tipo']} · {c['estilo']} · {c['calidad']}", font=f2, fill=(255, 200, 120))
            dib.text((x + 4, y + celda + 24), c.get('descripcion', '')[:40], font=f2, fill=(230, 230, 230))
        lienzo.save(d / 'seleccion.jpg', quality=80)
    (d / 'seleccion.json').write_text(json.dumps(elegidas, ensure_ascii=False, indent=1), encoding='utf-8')
    tipos = {}
    for c in elegidas:
        tipos[c['tipo']] = tipos.get(c['tipo'], 0) + 1
    print(f"{nombre}: {len(candidatas)} aptas de {len(cla)} · elegidas {len(elegidas)} {tipos}")


if __name__ == '__main__':
    o, p = Path(sys.argv[1]), Path(sys.argv[2])
    nombres = sys.argv[3:] or sorted(d.name for d in o.iterdir() if d.is_dir())
    for r in nombres:
        elegir(o, p, r)
