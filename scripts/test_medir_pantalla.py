"""Tests de installer/scripts/medir-pantalla.py: el veredicto y sus motivos y, con un doble de Playwright (sin
navegador), el arranque, la consola de la página y el código de salida."""

import contextlib
import importlib.util
import io
import os
import site
import sys
import tempfile
import types
import unittest
from unittest import mock

RUTA = os.path.join(os.path.dirname(__file__), "..", "installer", "scripts", "medir-pantalla.py")
spec = importlib.util.spec_from_file_location("medir_pantalla", RUTA)
medir = importlib.util.module_from_spec(spec)
spec.loader.exec_module(medir)


class Veredicto(unittest.TestCase):
    def test_cabe_a_960(self):
        self.assertEqual(medir.veredicto(960, 720, 960), "OK")

    def test_scroll_vertical_a_960_sin_errores_falla_por_alto(self):
        self.assertEqual(medir.veredicto(960, 721, 960), "FALLA alto")

    def test_scroll_vertical_a_960_con_errores_es_aviso(self):
        self.assertEqual(medir.veredicto(960, 939, 960, con_errores=True), "AVISO alto")

    def test_scroll_vertical_a_420_es_normal(self):
        self.assertEqual(medir.veredicto(420, 1500, 420), "OK")

    def test_desborde_horizontal_falla_por_ancho_a_cualquier_ancho_y_con_errores(self):
        self.assertEqual(medir.veredicto(420, 700, 421), "FALLA ancho")
        self.assertEqual(medir.veredicto(960, 700, 961), "FALLA ancho")
        self.assertEqual(medir.veredicto(960, 939, 961, con_errores=True), "FALLA ancho")

    def test_casos_sin_errores_a_960_y_peor_caso_medido(self):
        sin_errores = [c[0] for c in medir.CASOS if not c[8]]
        self.assertEqual(sin_errores, ["960_claro_es", "960_oscuro_en"])
        self.assertTrue(all(c[1] == 960 for c in medir.CASOS if not c[8]))
        con_error = [c for c in medir.CASOS if c[8]]
        self.assertTrue(con_error and all(any(e["error"] for e in c[6]) for c in con_error))
        self.assertFalse(any(e["error"] for c in medir.CASOS if not c[8] for e in c[6]))


class Mensaje:
    def __init__(self, tipo, texto, url=""):
        self.type, self.text, self.location = tipo, texto, {"url": url}


class Caso:
    """Lo que hace la página en un caso: eventos al cargar, medidas y el selector que no llega a aparecer."""

    def __init__(self, eventos=(), alto=700, ancho=None, sin=None, rompe_captura=False):
        self.eventos, self.alto, self.ancho, self.sin = eventos, alto, ancho, sin
        self.rompe_captura = rompe_captura


class TimeoutFalso(Exception):
    pass


class Pagina:
    def __init__(self, caso, ancho):
        self.caso, self.ancho, self.oyentes = caso, caso.ancho or ancho, {}

    def on(self, evento, f):
        self.oyentes[evento] = f

    def goto(self, url):
        for evento, dato in self.caso.eventos:
            if evento in self.oyentes:
                self.oyentes[evento](dato)

    def wait_for_selector(self, selector):
        if selector == self.caso.sin:
            raise TimeoutFalso(f"Timeout 30000ms exceeded waiting for {selector}\nCall log: ...")

    def evaluate(self, js):
        if "scrollHeight" in js:
            return self.caso.alto
        return self.ancho if "scrollWidth" in js else 600.0

    def screenshot(self, **k):
        if self.caso.rompe_captura:
            raise OSError("disco lleno")

    def query_selector_all(self, selector):
        return []

    def add_init_script(self, js):
        pass

    def click(self, selector):
        pass

    def wait_for_timeout(self, ms):
        pass


class Navegador:
    """Doble de `playwright.sync_api`: `casos` va por posición en CASOS; los que faltan van bien."""

    def __init__(self, casos=None):
        self.casos, self.abiertos, self.opciones = casos or {}, 0, None
        self.chromium = self

    def modulos(self):
        api = types.ModuleType("playwright.sync_api")
        api.sync_playwright = lambda: contextlib.nullcontext(self)
        paquete = types.ModuleType("playwright")
        paquete.sync_api = api
        return {"playwright": paquete, "playwright.sync_api": api}

    def launch(self, **opciones):
        self.opciones = opciones
        return self

    def new_context(self, viewport, **k):
        caso = self.casos.get(self.abiertos, Caso())
        self.abiertos += 1
        return types.SimpleNamespace(new_page=lambda: Pagina(caso, viewport["width"]), close=lambda: None)

    def close(self):
        pass


class ConDist(unittest.TestCase):
    def setUp(self):
        carpeta = tempfile.TemporaryDirectory()
        self.addCleanup(carpeta.cleanup)
        self.dist = carpeta.name
        with open(os.path.join(self.dist, "index.html"), "w") as f:
            f.write("<!doctype html>")

    def correr(self, modulos, argv=()):
        out, err = io.StringIO(), io.StringIO()
        with mock.patch.object(medir, "DIST", self.dist), mock.patch.dict(sys.modules, modulos), \
                contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            codigo = medir.main(list(argv))
        return codigo, out.getvalue(), err.getvalue()


class SinPlaywright(ConDist):
    def consejo(self, user_site, prefix="/usr"):
        with mock.patch.object(site, "ENABLE_USER_SITE", user_site), mock.patch.object(sys, "prefix", prefix), \
                mock.patch.object(sys, "base_prefix", "/usr"):
            codigo, _, err = self.correr({"playwright": None, "playwright.sync_api": None})
        self.assertEqual(codigo, 2)
        self.assertIn("falta playwright", err)
        return err

    def test_el_consejo_cambia_si_el_site_del_usuario_esta_desactivado(self):
        activo = self.consejo(True)
        self.assertIn("pip install --user playwright &&", activo)
        self.assertNotIn("no ve el site", activo)
        for valor in (False, None):  # None: desactivado por seguridad.
            err = self.consejo(valor)
            self.assertIn("no ve el site del usuario", err)
            self.assertIn("-I", err)
            self.assertIn("venv", err)
            self.assertNotIn("pip install --user playwright &&", err)

    def test_en_un_venv_aconseja_instalar_en_el_venv_sin_user(self):
        err = self.consejo(False, prefix="/tmp/venv")
        self.assertIn("en este venv: pip install playwright &&", err)
        self.assertNotIn("--user", err)

    def test_el_docstring_documenta_python_i(self):
        self.assertIn("python3 -I", medir.__doc__)


class Sandbox(ConDist):
    def opciones(self, uid=1000, marca=None, entorno=None, argv=()):
        navegador = Navegador()
        real = os.path.exists
        marcas = ("/.dockerenv", "/run/.containerenv")
        with mock.patch.object(os.path, "exists", lambda r: r == marca if r in marcas else real(r)), \
                mock.patch.dict(os.environ, entorno or {}, clear=True):
            geteuid = mock.patch.object(os, "geteuid", lambda: uid, create=True)
            with geteuid:
                if uid is None:  # Windows: `os.geteuid` no existe.
                    del os.geteuid
                try:
                    codigo, _, err = self.correr(navegador.modulos(), argv)
                finally:
                    if uid is None:
                        os.geteuid = None  # Lo restaura el parche al salir.
        self.assertEqual(codigo, 0, err)
        return navegador.opciones

    def assert_con_sandbox(self, o):
        self.assertNotIn("--no-sandbox", o.get("args", []))
        self.assertIs(o.get("chromium_sandbox"), True)

    def assert_sin_sandbox(self, o):
        self.assertIn("--no-sandbox", o.get("args", []))
        self.assertIs(o.get("chromium_sandbox"), False)

    def test_usuario_normal_fuera_de_contenedor_conserva_el_sandbox(self):
        self.assert_con_sandbox(self.opciones())

    def test_windows_sin_geteuid_conserva_el_sandbox(self):
        self.assert_con_sandbox(self.opciones(uid=None))

    def test_root_va_sin_sandbox(self):
        self.assert_sin_sandbox(self.opciones(uid=0))

    def test_contenedor_va_sin_sandbox(self):
        for marca in ("/.dockerenv", "/run/.containerenv"):
            with self.subTest(marca):
                self.assert_sin_sandbox(self.opciones(marca=marca))
        for variable in ("container", "KUBERNETES_SERVICE_HOST"):
            with self.subTest(variable):
                self.assert_sin_sandbox(self.opciones(entorno={variable: "x"}))

    def test_chromium_propio_se_sigue_pasando(self):
        o = self.opciones(argv=["--chromium", "/opt/chromium"])
        self.assertEqual(o["executable_path"], "/opt/chromium")
        self.assert_con_sandbox(o)


class ErroresDeJs(ConDist):
    def medir_con(self, casos, argv=()):
        navegador = Navegador(casos)
        codigo, out, err = self.correr(navegador.modulos(), argv)
        return codigo, out, err, navegador

    def linea(self, out, nombre):
        return next(l for l in out.splitlines() if l.startswith(nombre + " "))

    def test_error_de_consola_falla_con_su_motivo(self):
        codigo, out, _, _ = self.medir_con({0: Caso([("console", Mensaje("error", "boom de consola\npila"))])})
        self.assertEqual(codigo, 1)
        self.assertTrue(self.linea(out, "960_claro_es").endswith("FALLA js: boom de consola"), out)
        self.assertTrue(self.linea(out, "960_oscuro_en").endswith(" OK"), out)  # No pasa al caso siguiente.

    def test_pageerror_falla_aunque_el_caso_admita_errores(self):
        codigo, out, _, _ = self.medir_con({2: Caso([("pageerror", Exception("x is undefined"))], alto=900)})
        self.assertEqual(codigo, 1)
        self.assertTrue(self.linea(out, "960_con_error").endswith("FALLA js: x is undefined"), out)

    def test_error_que_deja_la_pagina_sin_ficha_es_falla_y_sigue_midiendo(self):
        eventos = [("pageerror", Exception("no pinta"))]
        codigo, out, err, navegador = self.medir_con({0: Caso(eventos, sin=".ficha")})
        self.assertEqual(codigo, 1, err)
        self.assertNotIn("no se pudo medir", err)
        self.assertIn("FALLA js: no pinta (sin medidas: TimeoutFalso)", self.linea(out, "960_claro_es"))
        self.assertEqual(navegador.abiertos, len(medir.CASOS))

    def test_error_de_consola_sin_resultados_tras_aplicar_es_falla(self):
        eventos = [("console", Mensaje("error", "fallo al aplicar"))]
        codigo, out, _, _ = self.medir_con({3: Caso(eventos, sin=".resultados")})
        self.assertEqual(codigo, 1)
        self.assertIn("FALLA js: fallo al aplicar", self.linea(out, "960_tras_aplicar"))

    def test_recurso_que_no_carga_falla_y_el_favicon_no(self):
        texto = "Failed to load resource: the server responded with a status of 404 (File not found)"
        favicon = Mensaje("error", texto, "http://127.0.0.1:5/favicon.ico")
        asset = Mensaje("error", texto, "http://127.0.0.1:5/assets/index.js")
        codigo, out, _, _ = self.medir_con({0: Caso([("console", favicon)]), 1: Caso([("console", asset)])})
        self.assertEqual(codigo, 1)
        self.assertTrue(self.linea(out, "960_claro_es").endswith(" OK"), out)
        self.assertTrue(self.linea(out, "960_oscuro_en").endswith("FALLA js: " + texto), out)

    def test_error_que_nombra_favicon_en_el_texto_cuenta(self):
        m = Mensaje("error", "no encuentro el favicon del Emulador", "http://127.0.0.1:5/assets/index.js")
        codigo, out, _, _ = self.medir_con({0: Caso([("console", m)])})
        self.assertEqual(codigo, 1)
        self.assertIn("FALLA js: no encuentro el favicon", out)

    def test_aviso_de_consola_se_imprime_y_no_cuenta_pero_el_error_si(self):
        codigo, out, _, _ = self.medir_con({0: Caso([("console", Mensaje("warning", "ojo"))]),
                                            1: Caso([("console", Mensaje("error", "mal"))])})
        self.assertEqual(codigo, 1)
        self.assertIn("console: ojo", out)
        self.assertTrue(self.linea(out, "960_claro_es").endswith(" OK"), out)


class SalidaTrasExcepcion(ConDist):
    def medir_con(self, casos, argv=()):
        return self.correr(Navegador(casos).modulos(), argv)

    def test_excepcion_sale_1_tras_un_falla_y_2_sin_el(self):
        codigo, out, err = self.medir_con({1: Caso(sin=".ficha")})
        self.assertEqual(codigo, 2)
        self.assertNotIn("FALLA", out)
        self.assertIn("no se pudo medir: TimeoutFalso", err)
        codigo, out, err = self.medir_con({0: Caso(ancho=1000), 1: Caso(sin=".ficha")})
        self.assertEqual(codigo, 1)
        self.assertIn("FALLA ancho", out)
        self.assertIn("no se pudo medir: TimeoutFalso: Timeout 30000ms exceeded waiting for .ficha", err)

    def test_captura_que_lanza_en_el_mismo_caso_que_falla_sale_1(self):
        codigo, _, err = self.medir_con({0: Caso(alto=900, rompe_captura=True)}, ["--capturas", self.dist])
        self.assertEqual(codigo, 1)
        self.assertIn("disco lleno", err)


spec_humo = importlib.util.spec_from_file_location(
    "humo_medir_pantalla", os.path.join(os.path.dirname(__file__), "test_humo_medir_pantalla.py"))
humo = importlib.util.module_from_spec(spec_humo)
spec_humo.loader.exec_module(humo)


class ArranqueDelHumo(unittest.TestCase):
    """Cuándo la prueba de humo se omite y cuándo falla."""

    def arrancar(self, modulos, en_ci):
        entorno = {"GITHUB_ACTIONS": "true"} if en_ci else {}
        with mock.patch.dict(sys.modules, modulos), mock.patch.dict(os.environ, entorno, clear=True):
            humo.comprobar_navegador()

    def navegador_que_no_arranca(self, error):
        navegador = Navegador()

        def launch(**opciones):
            raise RuntimeError(error)

        navegador.launch = launch
        return navegador.modulos()

    def assert_omite_en_local_y_falla_en_el_ci(self, modulos, motivo):
        with self.assertRaisesRegex(unittest.SkipTest, "humo omitido: " + motivo):
            self.arrancar(modulos, en_ci=False)
        with self.assertRaisesRegex(AssertionError, "sin Chromium real en el CI: " + motivo):
            self.arrancar(modulos, en_ci=True)

    def test_sin_playwright(self):
        self.assert_omite_en_local_y_falla_en_el_ci({"playwright": None, "playwright.sync_api": None},
                                                    "falta Playwright")

    def test_sin_su_chromium(self):
        modulos = self.navegador_que_no_arranca("BrowserType.launch: Executable doesn't exist at /x/chrome")
        self.assert_omite_en_local_y_falla_en_el_ci(modulos, "falta el Chromium de Playwright")

    def test_chromium_que_no_arranca_falla_con_el_error_entero(self):
        modulos = self.navegador_que_no_arranca("BrowserType.launch: cerrado\nBrowser logs:\nNo usable sandbox!")
        for en_ci in (False, True):
            with self.assertRaisesRegex(AssertionError, "(?s)no arranca.*No usable sandbox!"):
                self.arrancar(modulos, en_ci)


if __name__ == "__main__":
    unittest.main()
