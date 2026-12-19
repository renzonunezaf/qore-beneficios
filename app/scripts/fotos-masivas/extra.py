"""Segunda tanda de candidatas para restaurantes que quedaron con pocas fotos de clientes.

Uso:
  python -I extra.py hojas <origen> <lote> <tope> <restaurante> [...]
      Toma fotos aún no clasificadas, sin duplicadas, de tamaño suficiente y SIN fondo blanco,
      hasta <tope> repartidas entre locales; las marca candidatas en el manifiesto y arma
      hoja-extra-NN.jpg.
  python -I extra.py unir <lote> <restaurante> [...]
      Agrega clasificacion-extra.json a clasificacion.json.
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

sys.path.insert(0, str(Path(__file__).parent))
from hojas import CELDA, COLS, FILAS, LADO_MIN, slug  # noqa: E402
from todas import fondo_blanco  # noqa: E402


def hojas(origen, lote, tope, nombre):
    d = lote / slug(nombre)
    man = json.loads((d / 'manifiesto.json').read_text(encoding='utf-8'))
    clasificadas = {c['n'] for c in json.loads((d / 'clasificacion.json').read_text(encoding='utf-8'))['fotos']}
    libres = [f for f in man['fotos'] if 'dhash' in f and 'duplicadoDe' not in f and f['n'] not in clasificadas
              and min(f['ancho'], f['alto']) >= LADO_MIN and (origen / nombre / f['archivo']).exists()]
    por_local = {}
    for f in sorted(libres, key=lambda x: -x['nitidez']):
        por_local.setdefault(f.get('local', ''), []).append(f)
    elegidas, miniaturas = [], []
    while len(elegidas) < tope and any(por_local.values()):
        for lista in por_local.values():
            if not lista or len(elegidas) >= tope:
                continue
            f = lista.pop(0)
            with Image.open(origen / nombre / f['archivo']) as im:
                im.draft('RGB', (CELDA * 2, CELDA * 2))
                im = ImageOps.exif_transpose(im).convert('RGB')
                if fondo_blanco(im):
                    continue
                im.thumbnail((CELDA, CELDA))
                miniaturas.append((f['n'], im.copy()))
            elegidas.append(f)
            f['candidata'] = True
    fuente = ImageFont.load_default(size=34)
    por_hoja = COLS * FILAS
    for k in range(0, len(miniaturas), por_hoja):
        lote_m = miniaturas[k:k + por_hoja]
        lienzo = Image.new('RGB', (COLS * CELDA, ((len(lote_m) - 1) // COLS + 1) * CELDA), (24, 24, 24))
        dib = ImageDraw.Draw(lienzo)
        for j, (n, im) in enumerate(lote_m):
            x, y = (j % COLS) * CELDA, (j // COLS) * CELDA
            lienzo.paste(im, (x + (CELDA - im.width) // 2, y + (CELDA - im.height) // 2))
            dib.rectangle([x, y, x + 70, y + 44], fill=(220, 30, 60))
            dib.text((x + 8, y + 4), str(n), font=fuente, fill=(255, 255, 255))
        lienzo.save(d / f'hoja-extra-{k // por_hoja + 1:02d}.jpg', quality=82)
    (d / 'manifiesto.json').write_text(json.dumps(man, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'{nombre}: {len(elegidas)} candidatas nuevas, {(len(miniaturas) - 1) // por_hoja + 1 if miniaturas else 0} hojas extra')


def unir(lote, nombre):
    d = lote / slug(nombre)
    extra = d / 'clasificacion-extra.json'
    if not extra.exists():
        print(f'{nombre}: sin clasificacion-extra.json')
        return
    base = json.loads((d / 'clasificacion.json').read_text(encoding='utf-8'))
    ya = {c['n'] for c in base['fotos']}
    nuevas = [c for c in json.loads(extra.read_text(encoding='utf-8'))['fotos'] if c.get('n') not in ya]
    base['fotos'].extend(nuevas)
    (d / 'clasificacion.json').write_text(json.dumps(base, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'{nombre}: +{len(nuevas)} clasificadas')


if __name__ == '__main__':
    if sys.argv[1] == 'hojas':
        o, l, t = Path(sys.argv[2]), Path(sys.argv[3]), int(sys.argv[4])
        for r in sys.argv[5:]:
            hojas(o, l, t, r)
    else:
        l = Path(sys.argv[2])
        for r in sys.argv[3:]:
            unir(l, r)
