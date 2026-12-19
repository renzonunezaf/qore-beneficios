"""Corre hojas.procesar en varios procesos (uno por restaurante), saltando los ya hechos."""
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import hojas  # noqa: E402


def uno(args):
    o, s, nombre = args
    try:
        hojas.procesar(Path(o), Path(s), nombre)
    except Exception as e:  # noqa: BLE001
        print(f'ERROR {nombre}: {e}', flush=True)


if __name__ == '__main__':
    o, s = sys.argv[1], sys.argv[2]
    nombres = sorted(d.name for d in Path(o).iterdir() if d.is_dir())
    pendientes = [n for n in nombres if not (Path(s) / hojas.slug(n) / 'manifiesto.json').exists()]
    print(f'{len(pendientes)} pendientes de {len(nombres)}', flush=True)
    with ProcessPoolExecutor(max_workers=6) as ex:
        list(ex.map(uno, [(o, s, n) for n in pendientes]))
    print('LISTO', flush=True)
