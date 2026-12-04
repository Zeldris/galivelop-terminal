"""Tests de la lógica pura de installer/scripts/medir-pantalla.py (el veredicto y sus motivos)."""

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


if __name__ == "__main__":
    unittest.main()
