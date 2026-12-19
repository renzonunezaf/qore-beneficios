"""Agrupa los restaurantes del lote en tandas de hasta N hojas para los agentes."""
import json
import sys
from pathlib import Path

lote, maximo = Path(sys.argv[1]), int(sys.argv[2])
tandas, actual, hojas = [], [], 0
for d in sorted(p for p in lote.iterdir() if (p / 'manifiesto.json').exists()):
    m = json.loads((d / 'manifiesto.json').read_text(encoding='utf-8'))
    h = len(m['hojas'])
    if h == 0:
        continue
    if actual and hojas + h > maximo:
        tandas.append(actual)
        actual, hojas = [], 0
    actual.append((d.name, m['restaurante'], h))
    hojas += h
if actual:
    tandas.append(actual)
for i, t in enumerate(tandas, 1):
    print(f"TANDA {i} ({sum(x[2] for x in t)} hojas): " + ' | '.join(f'{x[0]}={x[1]}' for x in t))
