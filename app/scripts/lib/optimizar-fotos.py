"""Optimiza fotos para la web: orientación correcta, ancho máximo, WebP y SIN metadatos
(se descartan EXIF y GPS de la foto original).

Uso: python optimizar-fotos.py <trabajos.json>
  trabajos.json = {"ancho": 1600, "calidad": 80, "fotos": [{"origen": "...jpg", "destino": "...webp"}]}
Imprime una línea JSON por foto: {"destino", "ancho", "alto", "bytes"} o {"destino", "error"}.
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageOps

trabajos = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
ancho_max, calidad = int(trabajos["ancho"]), int(trabajos["calidad"])

for t in trabajos["fotos"]:
    destino = Path(t["destino"])
    try:
        with Image.open(t["origen"]) as im:
            im = ImageOps.exif_transpose(im).convert("RGB")
            im.thumbnail((ancho_max, ancho_max), Image.Resampling.LANCZOS)
            destino.parent.mkdir(parents=True, exist_ok=True)
            # Sin `exif=`: el WebP sale sin metadatos.
            im.save(destino, "WEBP", quality=calidad, method=6)
            print(json.dumps({"destino": str(destino), "ancho": im.width, "alto": im.height, "bytes": destino.stat().st_size}))
    except Exception as e:  # noqa: BLE001 - se informa y se sigue con las demás
        print(json.dumps({"destino": str(destino), "error": str(e)}))
