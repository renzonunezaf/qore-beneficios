"""Agrega al índice de fotos por local (fotos-locales.json) el nombre de cada local y su mejor
foto de exterior y de interior, a partir de la clasificación del lote.

Uso: python -I portadas.py <origen> <lote> <salida-todas> <fotos-locales.json>

- nombres["N"]: lo que sigue a "Local N - " en la carpeta del local (si lo hay).
- portadas["N"]: {"exterior": "N/005.webp", "interior": "N/012.webp"} con las mejores fotos aptas
  de ese local (calidad, luego nitidez), sin las vetadas en la revisión. Solo fotos publicadas
  (presentes en <salida-todas>/<slug>/mapa.json).
"""
import json
import re
import sys
import unicodedata
from pathlib import Path


def slug(t):
    t = unicodedata.normalize('NFD', t).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', t).strip('-')


origen, lote, salida, archivo = (Path(a) for a in sys.argv[1:5])
indice = json.loads(archivo.read_text(encoding='utf-8'))
carpetas = {slug(d.name): d for d in origen.iterdir() if d.is_dir()}
con_portada = 0
for clave, r in indice['restaurantes'].items():
    carpeta = carpetas.get(r['carpeta'])
    if not carpeta:
        continue
    nombres = {}
    for sub in carpeta.iterdir():
        m = re.match(r'Local (\d+)(?: - (.+))?$', sub.name)
        if sub.is_dir() and m and m.group(2) and m.group(1) in r['locales']:
            nombres[m.group(1)] = m.group(2).strip()
    r['nombres'] = dict(sorted(nombres.items(), key=lambda x: int(x[0])))

    d = lote / r['carpeta']
    mapa_archivo = salida / r['carpeta'] / 'mapa.json'
    portadas = {}
    if (d / 'clasificacion.json').exists() and mapa_archivo.exists():
        mapa = json.loads(mapa_archivo.read_text(encoding='utf-8'))
        man = {f['n']: f for f in json.loads((d / 'manifiesto.json').read_text(encoding='utf-8'))['fotos']}
        cla = json.loads((d / 'clasificacion.json').read_text(encoding='utf-8'))['fotos']
        vetadas = set(json.loads((d / 'vetadas.json').read_text(encoding='utf-8'))) if (d / 'vetadas.json').exists() else set()
        corr = json.loads((d / 'correcciones.json').read_text(encoding='utf-8')) if (d / 'correcciones.json').exists() else {}
        mejores = {}
        for c in cla:
            c = {**c, **corr.get(str(c.get('n')), {})}
            f = man.get(c.get('n'))
            if not f or c['n'] in vetadas or not c.get('apta') or c.get('estilo') == 'grafico':
                continue
            if c.get('tipo') not in ('exterior', 'interior'):
                continue
            ruta = mapa.get(f['archivo'].replace('\\', '/'))
            if not ruta:
                continue
            n_local = ruta.split('/')[0]
            # Se prefieren las tomas de clientes (fotos reales) sobre las del propio local.
            puntaje = (c.get('calidad') or 0) + min(f.get('nitidez', 0) / 5000, 0.5) + (1 if c.get('estilo') == 'cliente' else 0)
            k = (n_local, c['tipo'])
            if k not in mejores or puntaje > mejores[k][0]:
                mejores[k] = (puntaje, ruta)
        for (n_local, tipo), (_, ruta) in mejores.items():
            portadas.setdefault(n_local, {})[tipo] = ruta
    r['portadas'] = dict(sorted(portadas.items(), key=lambda x: int(x[0])))
    con_portada += len(portadas)

archivo.write_text(json.dumps(indice, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
total = sum(len(r['locales']) for r in indice['restaurantes'].values())
print(f'Locales con fotos: {total} · con exterior o interior elegido: {con_portada}')
