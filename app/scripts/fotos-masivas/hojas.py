"""Hojas de contacto + métricas por restaurante (piloto).

Uso: python -I hojas.py <carpeta_origen> <carpeta_salida> <restaurante> [<restaurante> ...]

Por cada restaurante: recorre sus fotos (recursivo), mide resolución, nitidez (varianza del
laplaciano), brillo y un dHash para duplicados, y arma hojas de 4x4 miniaturas numeradas.
Escribe <salida>/<slug>/manifiesto.json y hoja-NN.jpg.
"""
import json
import sys
import unicodedata
import re
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps

CELDA = 384
COLS = 4
FILAS = 4
EXT = {'.jpg', '.jpeg', '.png', '.webp'}
LADO_MIN = 700
TOPE = 96


def slug(t):
    t = unicodedata.normalize('NFD', t).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', t).strip('-')


def dhash(img):
    g = img.convert('L').resize((9, 8), Image.LANCZOS)
    a = np.asarray(g, dtype=np.int16)
    bits = (a[:, 1:] > a[:, :-1]).flatten()
    return int(''.join('1' if b else '0' for b in bits), 2)


def nitidez(img):
    g = img.convert('L')
    g.thumbnail((800, 800))
    a = np.asarray(g, dtype=np.float32)
    lap = -4 * a[1:-1, 1:-1] + a[:-2, 1:-1] + a[2:, 1:-1] + a[1:-1, :-2] + a[1:-1, 2:]
    return float(lap.var())


def procesar(origen, salida, nombre):
    base = origen / nombre
    archivos = sorted(p for p in base.rglob('*') if p.suffix.lower() in EXT)
    destino = salida / slug(nombre)
    destino.mkdir(parents=True, exist_ok=True)
    fuente = ImageFont.load_default(size=34)
    fotos = []
    miniaturas = []
    for i, p in enumerate(archivos, 1):
        try:
            with Image.open(p) as im:
                im = ImageOps.exif_transpose(im).convert('RGB')
                w, h = im.size
                d = dhash(im)
                n = nitidez(im)
                brillo = float(np.asarray(im.convert('L').resize((64, 64))).mean())
                im.thumbnail((CELDA, CELDA))
                miniaturas.append((i, im.copy()))
        except Exception as e:  # noqa: BLE001
            fotos.append({'n': i, 'archivo': str(p.relative_to(base)), 'error': str(e)})
            continue
        fotos.append({'n': i, 'archivo': str(p.relative_to(base)), 'ancho': w, 'alto': h,
                      'nitidez': round(n, 1), 'brillo': round(brillo, 1), 'dhash': f'{d:016x}'})
    # Duplicados: dHash con distancia de Hamming <= 6 contra fotos anteriores.
    vistos = []
    for f in fotos:
        if 'dhash' not in f:
            continue
        d = int(f['dhash'], 16)
        for n0, d0 in vistos:
            if bin(d ^ d0).count('1') <= 6:
                f['duplicadoDe'] = n0
                break
        else:
            vistos.append((f['n'], d))
    # Filtro: fuera duplicados y fotos chicas; si sobran, tope repartido entre locales
    # (ronda por local, cada uno ordenado por nitidez).
    for f in fotos:
        partes = Path(f['archivo']).parts
        f['local'] = partes[0] if len(partes) > 1 else ''
    validas = [f for f in fotos if 'dhash' in f and 'duplicadoDe' not in f and min(f['ancho'], f['alto']) >= LADO_MIN]
    if len(validas) > TOPE:
        por_local = {}
        for f in sorted(validas, key=lambda x: -x['nitidez']):
            por_local.setdefault(f['local'], []).append(f)
        elegidas = []
        while len(elegidas) < TOPE:
            for lista in por_local.values():
                if lista and len(elegidas) < TOPE:
                    elegidas.append(lista.pop(0))
        validas = elegidas
    candidatas = {f['n'] for f in validas}
    for f in fotos:
        f['candidata'] = f['n'] in candidatas
    miniaturas = [(n, im) for n, im in miniaturas if n in candidatas]
    por_hoja = COLS * FILAS
    hojas = []
    for k in range(0, len(miniaturas), por_hoja):
        lote = miniaturas[k:k + por_hoja]
        lienzo = Image.new('RGB', (COLS * CELDA, ((len(lote) - 1) // COLS + 1) * CELDA), (24, 24, 24))
        dib = ImageDraw.Draw(lienzo)
        for j, (n, im) in enumerate(lote):
            x, y = (j % COLS) * CELDA, (j // COLS) * CELDA
            lienzo.paste(im, (x + (CELDA - im.width) // 2, y + (CELDA - im.height) // 2))
            dib.rectangle([x, y, x + 70, y + 44], fill=(220, 30, 60))
            dib.text((x + 8, y + 4), str(n), font=fuente, fill=(255, 255, 255))
        nombre_hoja = f'hoja-{k // por_hoja + 1:02d}.jpg'
        lienzo.save(destino / nombre_hoja, quality=82)
        hojas.append({'hoja': nombre_hoja, 'desde': lote[0][0], 'hasta': lote[-1][0]})
    (destino / 'manifiesto.json').write_text(json.dumps(
        {'restaurante': nombre, 'total': len(fotos), 'hojas': hojas, 'fotos': fotos},
        ensure_ascii=False, indent=1), encoding='utf-8')
    dup = sum(1 for f in fotos if 'duplicadoDe' in f)
    print(f'{nombre}: {len(fotos)} fotos, {dup} duplicados, {len(candidatas)} candidatas, {len(hojas)} hojas', flush=True)


if __name__ == '__main__':
    o, s = Path(sys.argv[1]), Path(sys.argv[2])
    nombres = sys.argv[3:] or sorted(d.name for d in o.iterdir() if d.is_dir())
    for r in nombres:
        procesar(o, s, r)
