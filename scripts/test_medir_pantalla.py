"""Tests de la lógica pura de installer/scripts/medir-pantalla.py (el veredicto OK/FALLA)."""

import importlib.util
import os
import unittest

RUTA = os.path.join(os.path.dirname(__file__), "..", "installer", "scripts", "medir-pantalla.py")
spec = importlib.util.spec_from_file_location("medir_pantalla", RUTA)
medir = importlib.util.module_from_spec(spec)
spec.loader.exec_module(medir)


class Veredicto(unittest.TestCase):
    def test_cabe_a_960(self):
        self.assertEqual(medir.veredicto(960, 720, 960), "OK")

    def test_scroll_vertical_a_960_falla(self):
        self.assertEqual(medir.veredicto(960, 721, 960), "FALLA")

    def test_scroll_vertical_a_420_es_normal(self):
        self.assertEqual(medir.veredicto(420, 1500, 420), "OK")

    def test_desborde_horizontal_falla_a_cualquier_ancho(self):
        self.assertEqual(medir.veredicto(420, 700, 421), "FALLA")
        self.assertEqual(medir.veredicto(960, 700, 961), "FALLA")

    def test_los_casos_son_los_tres_acordados(self):
        self.assertEqual([(c[1], c[3], c[4][:2]) for c in medir.CASOS],
                         [(960, "light", "es"), (960, "dark", "en"), (960, "light", "es"), (420, "light", "es")])


if __name__ == "__main__":
    unittest.main()
