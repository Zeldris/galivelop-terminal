"""Mide la pantalla del Instalador en un Chromium real: sin scroll vertical a 960x720 y sin desborde horizontal.

El «sin scroll» se exige al estado normal, sin errores (Q-74); con una ficha o un resultado con error largo la
altura de más sale como AVISO, no como FALLA. El desborde horizontal falla en todos los casos, igual que un
mensaje `error` de la consola o una excepción de la página (`pageerror`), también si deja la pantalla sin pintar;
solo se ignora el error de pedir `/favicon.ico`.

Cuándo correrlo: al cambiar `installer/src/estilos/` o los componentes de la pantalla, después de
`bash installer/npm.sh run build` (este script no construye nada: sirve `installer/dist`).

Uso: python3 installer/scripts/medir-pantalla.py [--chromium RUTA] [--capturas CARPETA]
Necesita Playwright (`pip install --user playwright && python3 -m playwright install chromium`); el Chromium
sale de `--chromium`, de la variable GVT_CHROMIUM o del que instala Playwright. Un Playwright instalado con
`--user` no se ve con `python3 -I` (ni con `-s` o PYTHONNOUSERSITE): se corre sin ellos, o se instala en un venv.
El sandbox de Chromium solo se quita (`--no-sandbox`) como root o dentro de un contenedor. `invoke` de Tauri se
simula con los nombres y campos de `installer/src/api.ts` (comandos en
`installer/src-tauri/src/lib.rs`, campos en `installer/src-tauri/src/dto.rs`).
Salida: una línea por caso (OK, AVISO <motivo> o FALLA <motivo>). Sale en 0 sin FALLA (los AVISO no cuentan), 1 si
algún caso FALLA (aunque después otro no se pueda medir), 2 si falta algo para medir y no ha habido ningún FALLA.
"""

import argparse
import functools
import http.server
import json
import os
import site
import sys
import threading
import urllib.parse

DIST = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "dist")
ALTO_MAX = 720
MARCAS_CONTENEDOR = ("/.dockerenv", "/run/.containerenv")  # Docker y Podman
VARIABLES_CONTENEDOR = ("container", "KUBERNETES_SERVICE_HOST")  # systemd-nspawn, LXC, Podman y Kubernetes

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


def veredicto(ancho, scroll_alto, scroll_ancho, con_errores=False, errores_js=()):
    """«OK», «AVISO alto» o «FALLA js: <primer error>|alto|ancho»: sin errores de JavaScript; a cualquier ancho,
    sin desborde horizontal; a 960, sin scroll vertical en el estado sin errores (con errores, la altura de más es
    un aviso; Q-74)."""
    if errores_js:
        return f"FALLA js: {errores_js[0]}"
    if scroll_ancho > ancho:
        return "FALLA ancho"
    if ancho >= 960 and scroll_alto > ALTO_MAX:
        return "AVISO alto" if con_errores else "FALLA alto"
    return "OK"


def primera_linea(texto):
    lineas = str(texto).splitlines()
    return lineas[0] if lineas else ""


def sin_sandbox():
    """Solo como root o en un contenedor, donde el sandbox de Chromium no arranca. Windows no tiene `geteuid`."""
    geteuid = getattr(os, "geteuid", None)
    if geteuid is not None and geteuid() == 0:
        return True
    return (any(os.path.exists(m) for m in MARCAS_CONTENEDOR)
            or any(os.environ.get(v) for v in VARIABLES_CONTENEDOR))


def falta_playwright():
    """El consejo cuando `import playwright` falla: depende de si este Python ve el site del usuario."""
    instalar = "pip install {}playwright && python3 -m playwright install chromium"
    if sys.prefix != sys.base_prefix:  # En un venv no vale `--user`.
        return "falta playwright en este venv: " + instalar.format("")
    if not site.ENABLE_USER_SITE:
        return ("falta playwright y este Python no ve el site del usuario (`-I`, `-s` o PYTHONNOUSERSITE), donde lo "
                "deja `pip install --user`: córrelo sin ellos (`python3 installer/scripts/medir-pantalla.py`) o "
                "instálalo en un venv y córrelo con su Python")
    return "falta playwright: " + instalar.format("--user ")


def es_favicon(mensaje):
    """El navegador pide `/favicon.ico` por su cuenta y `dist` puede no tenerlo: no es un fallo de la pantalla."""
    return urllib.parse.urlsplit(mensaje.location.get("url", "")).path == "/favicon.ico"


def vigilar(pg):
    """Imprime la consola de la página y devuelve la lista donde se van juntando sus errores de JavaScript."""
    errores = []

    def consola(m):
        if m.type == "error" and es_favicon(m):
            return
        print("console:", m.text)
        if m.type == "error":
            errores.append(primera_linea(m.text))

    def excepcion(e):
        print("pageerror:", e)
        errores.append(primera_linea(e))

    pg.on("console", consola)
    pg.on("pageerror", excepcion)
    return errores


def opciones_chromium(ruta=None):
    """Con qué se arranca Chromium; la prueba de humo (`scripts/test_humo_medir_pantalla.py`) usa las mismas."""
    quitar = sin_sandbox()
    # Playwright añade `--no-sandbox` por su cuenta salvo que se pida `chromium_sandbox`.
    opciones = {"chromium_sandbox": not quitar, "args": ["--no-sandbox"] if quitar else []}
    if ruta:
        opciones["executable_path"] = ruta
    return opciones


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
        print(falta_playwright(), file=sys.stderr)
        return 2
    if args.capturas:
        os.makedirs(args.capturas, exist_ok=True)

    srv = servir(dist)
    url = f"http://127.0.0.1:{srv.server_address[1]}/"
    fallos = []  # Nombres de los casos con FALLA; sobreviven a una excepción posterior.
    try:
        medir(args, url, fallos)
    except Exception as e:  # Chromium que no arranca, página que no carga: falta algo para medir, no es un FALLA.
        print(f"no se pudo medir: {type(e).__name__}: {primera_linea(e)}", file=sys.stderr)
        return 1 if fallos else 2
    finally:
        srv.shutdown()
        srv.server_close()
    return 1 if fallos else 0


def medir(args, url, fallos):
    """Mide todos los CASOS y apunta en `fallos` los que fallan."""
    from playwright.sync_api import sync_playwright

    with sync_playwright() as p:
        b = p.chromium.launch(**opciones_chromium(args.chromium))
        try:
            for nombre, w, h, esquema, idioma, mod, ems, aplicar, con_errores in CASOS:
                ctx = b.new_context(viewport={"width": w, "height": h}, color_scheme=esquema, locale=idioma)
                try:
                    pg = ctx.new_page()
                    pg.add_init_script("window.__R=" + json.dumps({"mod": mod, "em": ems, "largo": ERROR_LARGO}) + ";" + INIT)
                    errores = vigilar(pg)
                    try:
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
                    except Exception as e:
                        if not errores:
                            raise
                        # Un error de JavaScript que deja la pantalla a medias es un FALLA, no «no se pudo medir».
                        fallos.append(nombre)
                        print(f"{nombre} {w}x{h} FALLA js: {errores[0]} (sin medidas: {type(e).__name__})")
                        continue
                    v = veredicto(w, sh, sw, con_errores, errores)
                    if v.startswith("FALLA"):
                        fallos.append(nombre)
                    print(f"{nombre} {w}x{h} scrollHeight={sh} scrollWidth={sw} temas.bottom={fondo:.0f} {v}")
                    if args.capturas:
                        pg.screenshot(path=os.path.join(args.capturas, nombre + ".png"), full_page=True)
                finally:
                    ctx.close()
        finally:
            b.close()


if __name__ == "__main__":
    sys.exit(main())
