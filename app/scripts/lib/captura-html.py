"""
Captura un archivo HTML local como imagen JPEG (vista previa para compartir).

    python captura-html.py <entrada.html> <salida.jpg> <ancho> <alto> [calidad] [canal]

Usa Playwright con un navegador ya instalado (canal "msedge" o "chrome"); no descarga
navegadores. Espera a que carguen las fuentes y las imágenes antes de capturar.
"""
import pathlib
import sys

from playwright.sync_api import sync_playwright


def main() -> int:
    if len(sys.argv) < 5:
        print("uso: captura-html.py <entrada.html> <salida.jpg> <ancho> <alto> [calidad] [canal]")
        return 2
    entrada, salida = pathlib.Path(sys.argv[1]).resolve(), sys.argv[2]
    ancho, alto = int(sys.argv[3]), int(sys.argv[4])
    calidad = int(sys.argv[5]) if len(sys.argv) > 5 else 86
    canal = sys.argv[6] if len(sys.argv) > 6 else "msedge"
    with sync_playwright() as p:
        navegador = p.chromium.launch(channel=canal, headless=True)
        pagina = navegador.new_page(viewport={"width": ancho, "height": alto}, device_scale_factor=1)
        pagina.goto(entrada.as_uri(), wait_until="networkidle")
        pagina.evaluate("document.fonts.ready")
        pagina.wait_for_timeout(300)
        pagina.screenshot(path=salida, type="jpeg", quality=calidad, clip={"x": 0, "y": 0, "width": ancho, "height": alto})
        navegador.close()
    print("ok")
    return 0


if __name__ == "__main__":
    sys.exit(main())
