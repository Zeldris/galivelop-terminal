"""Mide la pantalla del Instalador en un Chromium real: sin scroll vertical a 960x720 y sin desborde horizontal.

El «sin scroll» se exige al estado normal, sin errores (Q-74); con una ficha o un resultado con error largo la
altura de más sale como AVISO, no como FALLA. El desborde horizontal falla en todos los casos.

Cuándo correrlo: al cambiar `installer/src/estilos/` o los componentes de la pantalla, después de
`bash installer/npm.sh run build` (este script no construye nada: sirve `installer/dist`).

Uso: python3 installer/scripts/medir-pantalla.py [--chromium RUTA] [--capturas CARPETA]
Necesita Playwright (`pip install --user playwright && python3 -m playwright install chromium`); el Chromium
sale de `--chromium`, de la variable GVT_CHROMIUM o del que instala Playwright. `invoke` de Tauri se simula con
los nombres y campos de `installer/src/api.ts` y `installer/src-tauri/src/comandos.rs`.
Salida: una línea por caso (OK, AVISO <motivo> o FALLA <motivo>). Sale en 0 sin FALLA (los AVISO no cuentan), 1 si
algún caso FALLA, 2 si falta algo para medir.
"""

import argparse
import functools
import http.server
import json
import os
import sys
import threading

DIST = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "dist")
ALTO_MAX = 720

INIT = """
window.__TAURI_INTERNALS__ = {
  invoke: async (c, a) => {
    const R = window.__R;
    if (c === 'estado_mod') return R.mod;
    if (c === 'emuladores') return R.em;
    if (c === 'aplicar_tema') {
      // Un resultado por Emulador marcado; el último falla con un error largo.
      return a.ids.map((id, i) => i === a.ids.length - 1
        ? { id, ok: false, cambio: false, error: { tipo: 'desconocido', mensaje: R.largo } }
        : { id, ok: true, cambio: true, error: null });
    }
    throw { tipo: 'desconocido', mensaje: 'sin simular: ' + c };
  },
  transformCallback: () => 1,
};
"""


def emulador(i, nombre, **extra):
    d = dict(id=i, nombre=nombre, estado="encontrado", flatpak=False, preview=False, error=None)
    d.update(extra)
    return d


ERROR_LARGO = ("No se pudo leer la copia de seguridad de la configuración: el archivo manifest.json está dañado "
               "o no se puede abrir (permiso denegado).")


def emuladores(flatpak=False, con_error=False):
    error = {"tipo": "desconocido", "mensaje": ERROR_LARGO} if con_error else None
    return [
        emulador("konsole", "Konsole", flatpak=flatpak),
        emulador("kitty", "Kitty", error=error),
        emulador("alacritty", "Alacritty"),
        emulador("ghostty", "Ghostty", estado="aplicado"),
        emulador("gnome", "GNOME Terminal"),
        emulador("windows-terminal", "Windows Terminal Preview", preview=True, estado="no_encontrado"),
    ]


CON_ACTUALIZACION = {"estado": "con_actualizacion", "instalada": "0.9.0", "publicada": "0.10.0"}
SIN_INSTALAR = {"estado": "sin_instalar", "publicada": "0.10.0"}

# (nombre, ancho, alto, esquema de color, idioma, estado del mod, emuladores, pulsar Aplicar con todos marcados,
#  con errores: la altura de más es AVISO, no FALLA; Q-74)
CASOS = [
    ("960_claro_es", 960, 720, "light", "es-ES", CON_ACTUALIZACION, emuladores(), False, False),
    ("960_oscuro_en", 960, 720, "dark", "en-US", SIN_INSTALAR, emuladores(flatpak=True), False, False),
    ("960_con_error", 960, 720, "light", "es-ES", CON_ACTUALIZACION, emuladores(con_error=True), False, True),
    ("960_tras_aplicar", 960, 720, "light", "es-ES", CON_ACTUALIZACION, emuladores(con_error=True), True, True),
    ("420_claro_es", 420, 720, "light", "es-ES", CON_ACTUALIZACION, emuladores(con_error=True), False, True),
]


def veredicto(ancho, scroll_alto, scroll_ancho, con_errores=False):
    """«OK», «AVISO alto» o «FALLA alto|ancho»: a cualquier ancho, sin desborde horizontal; a 960, sin scroll
    vertical en el estado sin errores (con errores, la altura de más es un aviso; Q-74)."""
    if scroll_ancho > ancho:
        return "FALLA ancho"
    if ancho >= 960 and scroll_alto > ALTO_MAX:
        return "AVISO alto" if con_errores else "FALLA alto"
    return "OK"


def servir(carpeta):
    class Callado(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a, **k):
            pass

    h = functools.partial(Callado, directory=carpeta)
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--chromium", default=os.environ.get("GVT_CHROMIUM"), help="ruta al ejecutable de Chromium")
    ap.add_argument("--capturas", help="carpeta donde guardar un PNG por caso")
    args = ap.parse_args(argv)

    dist = os.path.normpath(DIST)
    if not os.path.isfile(os.path.join(dist, "index.html")):
        print(f"falta {dist}: corre `bash installer/npm.sh run build` y vuelve a intentarlo", file=sys.stderr)
        return 2
    try:
        import playwright.sync_api  # noqa: F401
    except ImportError:
        print("falta playwright: pip install --user playwright && python3 -m playwright install chromium",
              file=sys.stderr)
        return 2
    if args.capturas:
        os.makedirs(args.capturas, exist_ok=True)

    srv = servir(dist)
    url = f"http://127.0.0.1:{srv.server_address[1]}/"
    try:
        return medir(args, url)
    except Exception as e:  # Chromium que no arranca, página que no carga: falta algo para medir, no es un FALLA.
        print(f"no se pudo medir: {type(e).__name__}: {str(e).splitlines()[0] if str(e) else ''}", file=sys.stderr)
        return 2
    finally:
        srv.shutdown()


def medir(args, url):
    from playwright.sync_api import sync_playwright

    fallos = 0
    with sync_playwright() as p:
        opciones = {"args": ["--no-sandbox"]}
        if args.chromium:
            opciones["executable_path"] = args.chromium
        b = p.chromium.launch(**opciones)
        try:
            for nombre, w, h, esquema, idioma, mod, ems, aplicar, con_errores in CASOS:
                ctx = b.new_context(viewport={"width": w, "height": h}, color_scheme=esquema, locale=idioma)
                try:
                    pg = ctx.new_page()
                    pg.add_init_script("window.__R=" + json.dumps({"mod": mod, "em": ems, "largo": ERROR_LARGO}) + ";" + INIT)
                    pg.on("console", lambda m: None if "favicon" in m.text or "Failed to load resource" in m.text
                          else print("console:", m.text))
                    pg.goto(url)
                    pg.wait_for_selector(".ficha")
                    if aplicar:
                        for c in pg.query_selector_all(".ficha input[type=checkbox]:not([disabled])"):
                            c.check()
                        pg.click("button.principal:has-text('Aplicar'), button.principal:has-text('Apply')")
                        pg.wait_for_selector(".resultados")
                    pg.wait_for_timeout(500)
                    sh = pg.evaluate("document.documentElement.scrollHeight")
                    sw = pg.evaluate("document.documentElement.scrollWidth")
                    fondo = pg.evaluate("document.querySelector('.temas').getBoundingClientRect().bottom")
                    v = veredicto(w, sh, sw, con_errores)
                    fallos += v.startswith("FALLA")
                    print(f"{nombre} {w}x{h} scrollHeight={sh} scrollWidth={sw} temas.bottom={fondo:.0f} {v}")
                    if args.capturas:
                        pg.screenshot(path=os.path.join(args.capturas, nombre + ".png"), full_page=True)
                finally:
                    ctx.close()
        finally:
            b.close()
    return 1 if fallos else 0


if __name__ == "__main__":
    sys.exit(main())
