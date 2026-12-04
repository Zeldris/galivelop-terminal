"""Prueba de humo de installer/scripts/medir-pantalla.py con Playwright y Chromium reales (el doble está en
test_medir_pantalla.py), sobre un `dist` mínimo propio. Sin Playwright o sin su Chromium se omite; en GitHub Actions
(GITHUB_ACTIONS=true) falla. Un Chromium que está y no arranca falla siempre, con el error entero de Playwright."""

import contextlib
import importlib.util
import io
import os
import tempfile
import unittest
from unittest import mock

RUTA = os.path.join(os.path.dirname(__file__), "..", "installer", "scripts", "medir-pantalla.py")
spec = importlib.util.spec_from_file_location("medir_pantalla_humo", RUTA)
medir = importlib.util.module_from_spec(spec)
spec.loader.exec_module(medir)

# La pantalla mínima que `medir` sabe recorrer. Pide `/favicon.ico`, que no existe, y no pinta la ficha hasta que esa
# petición falla: así el 404 ocurre siempre antes de medir.
PAGINA = """<!doctype html>
<meta charset="utf-8">
<body style="margin:0">
<div class="temas"><div id="fichas"></div><button class="principal">Aplicar</button></div>
<script>
document.querySelector('button').onclick = () => {
  const r = document.createElement('div'); r.className = 'resultados'; r.textContent = 'hecho'; document.body.append(r);
};
const icono = new Image();
icono.onerror = () => {
  AL_PINTAR
  document.getElementById('fichas').innerHTML = '<div class="ficha"><input type="checkbox"></div>';
};
icono.src = '/favicon.ico';
</script>
"""


def sin_navegador(motivo):
    if os.environ.get("GITHUB_ACTIONS") == "true":
        raise AssertionError(f"humo sin Chromium real en el CI: {motivo}")
    raise unittest.SkipTest(f"humo omitido: {motivo}")


def comprobar_navegador():
    """Arranca Chromium como lo hace `medir`; si no está, omite (en el CI, falla)."""
    try:
        from playwright.sync_api import sync_playwright
    except ImportError as e:
        sin_navegador(f"falta Playwright ({e})")
    opciones = medir.opciones_chromium(os.environ.get("GVT_CHROMIUM"))
    with sync_playwright() as p:
        try:
            p.chromium.launch(**opciones).close()
        except Exception as e:
            if "Executable doesn't exist" in str(e):
                sin_navegador(f"falta el Chromium de Playwright ({medir.primera_linea(e)})")
            # El motivo (el sandbox, una biblioteca) va en el registro que sigue a la primera línea.
            raise AssertionError(f"Chromium está y no arranca con {opciones}:\n{e}") from e


class Humo(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        comprobar_navegador()

    def dist(self, al_pintar=""):
        carpeta = tempfile.TemporaryDirectory()
        self.addCleanup(carpeta.cleanup)
        with open(os.path.join(carpeta.name, "index.html"), "w", encoding="utf-8") as f:
            f.write(PAGINA.replace("AL_PINTAR", al_pintar))
        return carpeta.name

    def correr(self, dist):
        out, err = io.StringIO(), io.StringIO()
        with mock.patch.object(medir, "DIST", dist), contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            codigo = medir.main([])
        casos = [l for l in out.getvalue().splitlines() if l.split(" ")[0] in {c[0] for c in medir.CASOS}]
        return codigo, casos, out.getvalue() + err.getvalue()

    def test_el_404_del_favicon_trae_su_url_y_no_cuenta(self):
        from playwright.sync_api import sync_playwright

        dist = self.dist()
        srv = medir.servir(dist)
        self.addCleanup(srv.server_close)
        self.addCleanup(srv.shutdown)
        mensajes = []
        with sync_playwright() as p:
            b = p.chromium.launch(**medir.opciones_chromium(os.environ.get("GVT_CHROMIUM")))
            pg = b.new_page()
            pg.on("console", lambda m: mensajes.append(m))  # Playwright no admite un método integrado.
            pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/")
            pg.wait_for_selector(".ficha")
            pg.wait_for_timeout(500)
            errores = [m for m in mensajes if m.type == "error"]
            vistos = [(m.text, m.location) for m in errores]
            self.assertTrue(errores and all(medir.es_favicon(m) for m in errores), vistos)
            b.close()
        codigo, casos, salida = self.correr(dist)
        self.assertEqual(codigo, 0, salida)
        self.assertEqual(len(casos), len(medir.CASOS), salida)
        self.assertTrue(all(l.endswith(" OK") for l in casos), salida)

    def assert_falla_js(self, al_pintar, motivo):
        codigo, casos, salida = self.correr(self.dist(al_pintar))
        self.assertEqual(codigo, 1, salida)
        self.assertEqual(len(casos), len(medir.CASOS), salida)
        self.assertTrue(all("FALLA js: " in l and motivo in l for l in casos), salida)

    def test_pageerror_da_falla_js(self):
        self.assert_falla_js("setTimeout(() => { throw new Error('humo-excepcion') });", "humo-excepcion")

    def test_console_error_da_falla_js(self):
        self.assert_falla_js("console.error('humo-consola');", "humo-consola")


if __name__ == "__main__":
    unittest.main()
