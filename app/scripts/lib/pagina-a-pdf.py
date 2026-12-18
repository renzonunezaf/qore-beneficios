"""
Guarda una página web de carta como PDF (para la copia local) y devuelve su huella.

    python pagina-a-pdf.py <url> <salida.pdf> [canal]

Abre la página en un navegador sin interfaz (Playwright, canal "msedge" o "chrome" ya
instalado en el sistema: no descarga navegadores), espera a que cargue, recorre la página
para que carguen las imágenes diferidas y la imprime en PDF.

Imprime en stdout un JSON: {"ok": true, "titulo": ..., "huellaTexto": sha256 del texto
visible normalizado, "caracteres": n}. La huella se calcula sobre el texto (no sobre el
PDF, que cambia en cada impresión) para detectar cambios reales en la carta.
Solo lee páginas públicas: no inicia sesión ni completa formularios.
"""
import hashlib
import json
import re
import sys

from playwright.sync_api import sync_playwright

TIEMPO_MAXIMO_MS = 45_000
PASOS_SCROLL = 12


def main() -> int:
    if len(sys.argv) < 3:
        print(json.dumps({"ok": False, "error": "uso: pagina-a-pdf.py <url> <salida.pdf> [canal]"}))
        return 2
    url, salida = sys.argv[1], sys.argv[2]
    canal = sys.argv[3] if len(sys.argv) > 3 else "msedge"
    if not re.match(r"^https?://", url):
        print(json.dumps({"ok": False, "error": "URL no permitida"}))
        return 2
    try:
        with sync_playwright() as p:
            navegador = p.chromium.launch(channel=canal, headless=True)
            contexto = navegador.new_context(locale="es-PE", viewport={"width": 1280, "height": 900})
            pagina = contexto.new_page()
            respuesta = pagina.goto(url, wait_until="domcontentloaded", timeout=TIEMPO_MAXIMO_MS)
            if respuesta is not None and respuesta.status >= 400:
                raise RuntimeError(f"HTTP {respuesta.status}")
            try:
                pagina.wait_for_load_state("networkidle", timeout=15_000)
            except Exception:
                pass  # Páginas con conexiones permanentes: se continúa con lo cargado.
            # Recorre la página para cargar imágenes diferidas (lazy loading).
            for _ in range(PASOS_SCROLL):
                pagina.mouse.wheel(0, 1200)
                pagina.wait_for_timeout(250)
            pagina.evaluate("window.scrollTo(0, 0)")
            texto = pagina.evaluate("document.body ? document.body.innerText : ''") or ""
            # Cartas hechas de imágenes: la huella también considera las imágenes grandes
            # (su dirección), para detectar cuando cambian aunque el texto sea mínimo.
            imagenes = pagina.evaluate(
                "[...document.images].filter(i => i.naturalWidth >= 300 && i.naturalHeight >= 300)"
                ".map(i => i.currentSrc || i.src).sort()"
            ) or []
            normalizado = re.sub(r"\s+", " ", texto).strip().lower() + "\n" + "\n".join(imagenes)
            titulo = pagina.title()
            pagina.emulate_media(media="screen")
            pagina.pdf(path=salida, format="A4", print_background=True, margin={"top": "8mm", "bottom": "8mm", "left": "8mm", "right": "8mm"})
            navegador.close()
        print(json.dumps({
            "ok": True,
            "titulo": titulo,
            "huellaTexto": hashlib.sha256(normalizado.encode("utf-8")).hexdigest(),
            "caracteres": len(normalizado),
            "imagenes": len(imagenes),
        }, ensure_ascii=False))
        return 0
    except Exception as e:  # noqa: BLE001 - se informa el error al script que llama
        print(json.dumps({"ok": False, "error": str(e).splitlines()[0][:300]}, ensure_ascii=False))
        return 1


if __name__ == "__main__":
    sys.exit(main())
