"""Convierte TODAS las fotos por local a WebP para publicarlas en Cloud Storage.

Uso: python -I todas.py <origen> <salida> <lugares.json> <indice-salida.json>

- <origen>/<Restaurante>/Local N - .../*.jpg  →  <salida>/<slug>/<N>/<nnn>.webp (1200 px)
                                               y <salida>/<slug>/<N>/m/<nnn>.webp (400 px)
- Local N corresponde al N-ésimo place_id del restaurante en lugares.json.
- Quita duplicadas dentro de cada restaurante (dHash, Hamming <= 6), fotos con lado menor < 500 px
  y fotos promocionales de fondo blanco (borde casi blanco y sin color).
- Escribe el índice: {"restaurantes": {clave: {"carpeta": slug, "locales": {"N": cantidad}}}}.
"""
import json
import re
import sys
import unicodedata
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

GRANDE, CHICA = (1200, 78), (400, 70)
LADO_MIN = 500
EXT = {'.jpg', '.jpeg', '.png', '.webp'}


def slug(t):
    t = unicodedata.normalize('NFD', t).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', t).strip('-')


def solo_alfa(t):
    t = unicodedata.normalize('NFD', t).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]', '', t)


def dhash(img):
    a = np.asarray(img.convert('L').resize((9, 8), Image.LANCZOS), dtype=np.int16)
    return int(''.join('1' if b else '0' for b in (a[:, 1:] > a[:, :-1]).flatten()), 2)


def fondo_blanco(img):
    """True si el borde es casi todo blanco y sin color (foto promocional de estudio)."""
    x = img.copy()
    x.thumbnail((240, 240))
    a = np.asarray(x, dtype=np.int16)
    h, w, _ = a.shape
    bh, bw = max(h // 12, 2), max(w // 12, 2)
    borde = np.concatenate([a[:bh].reshape(-1, 3), a[-bh:].reshape(-1, 3), a[:, :bw].reshape(-1, 3), a[:, -bw:].reshape(-1, 3)])
    claro = borde.min(axis=1) > 225
    gris = (borde.max(axis=1) - borde.min(axis=1)) < 18
    return float((claro & gris).mean()) > 0.55


def procesar(args):
    origen, salida, carpeta = args
    base = Path(origen) / carpeta
    s = slug(carpeta)
    vistos, locales, mapa = [], {}, {}
    for sub in sorted(p for p in base.iterdir() if p.is_dir()):
        m = re.match(r'Local (\d+)', sub.name)
        if not m:
            continue
        n_local = int(m.group(1))
        destino = Path(salida) / s / str(n_local)
        (destino / 'm').mkdir(parents=True, exist_ok=True)
        cuenta = 0
        for p in sorted(x for x in sub.rglob('*') if x.suffix.lower() in EXT):
            try:
                with Image.open(p) as im:
                    im = ImageOps.exif_transpose(im).convert('RGB')
                    if min(im.size) < LADO_MIN or fondo_blanco(im):
                        continue
                    d = dhash(im)
                    if any(bin(d ^ d0).count('1') <= 6 for d0 in vistos):
                        continue
                    vistos.append(d)
                    cuenta += 1
                    nombre = f'{cuenta:03d}.webp'
                    mapa[str(p.relative_to(base)).replace('\\', '/')] = f'{n_local}/{nombre}'
                    for (lado, q), dest in ((GRANDE, destino / nombre), (CHICA, destino / 'm' / nombre)):
                        x = im.copy()
                        x.thumbnail((lado, lado))
                        x.save(dest, 'WEBP', quality=q, method=4)
            except Exception as e:  # noqa: BLE001
                print(f'ERROR {carpeta} / {p.name}: {e}', flush=True)
        if cuenta:
            locales[str(n_local)] = cuenta
    # Mapa archivo original → ruta publicada (para elegir exterior/interior por local); no se publica.
    (Path(salida) / s).mkdir(parents=True, exist_ok=True)
    (Path(salida) / s / 'mapa.json').write_text(json.dumps(mapa, ensure_ascii=False), encoding='utf-8')
    print(f'{carpeta}: {sum(locales.values())} fotos en {len(locales)} locales', flush=True)
    return carpeta, s, locales


if __name__ == '__main__':
    origen, salida, archivo_lugares, archivo_indice = sys.argv[1:5]
    claves = list(json.loads(Path(archivo_lugares).read_text(encoding='utf-8'))['restaurantes'])
    carpetas = sorted(d.name for d in Path(origen).iterdir() if d.is_dir())
    indice = {}
    with ProcessPoolExecutor(max_workers=6) as ex:
        for carpeta, s, locales in ex.map(procesar, [(origen, salida, c) for c in carpetas]):
            clave = next((k for k in claves if solo_alfa(k) == solo_alfa(carpeta)), None)
            if clave and locales:
                indice[clave] = {'carpeta': s, 'locales': locales}
            elif not clave:
                print(f'SIN CLAVE: {carpeta}', flush=True)
    Path(archivo_indice).write_text(json.dumps({
        '$comentario': 'Fotos de cada local (todas, sin duplicadas) publicadas en Cloud Storage. Local N = N-ésimo place_id de lugares.json. URL: <base>/<carpeta>/<N>/<nnn>.webp (miniatura en <N>/m/). Lo genera app/scripts/fotos-masivas/todas.py.',
        'restaurantes': dict(sorted(indice.items())),
    }, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f'LISTO: {len(indice)} restaurantes, {sum(sum(r["locales"].values()) for r in indice.values())} fotos', flush=True)
