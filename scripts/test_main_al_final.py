"""El bloque `if __name__ == "__main__"` es lo último de cada `scripts/test_*.py` (retro de la 1.0.5, Q-156).

Si hay código después, `unittest.main()` sale antes de que exista y esos tests no corren al lanzar el archivo.
"""

import ast
import pathlib
import unittest

SCRIPTS = pathlib.Path(__file__).resolve().parent


def es_main(nodo):
    t = nodo.test if isinstance(nodo, ast.If) else None
    return (isinstance(t, ast.Compare) and isinstance(t.left, ast.Name) and t.left.id == "__name__"
            and len(t.comparators) == 1 and isinstance(t.comparators[0], ast.Constant)
            and t.comparators[0].value == "__main__")


def lineas_tras_main(fuente):
    """Líneas de las sentencias que siguen al bloque `__main__`; vacía si no hay bloque o es el último."""
    cuerpo = ast.parse(fuente).body
    for i, nodo in enumerate(cuerpo):
        if es_main(nodo):
            return [n.lineno for n in cuerpo[i + 1:]]
    return []


class MainAlFinal(unittest.TestCase):
    def test_los_tests_del_proyecto(self):
        malos = {}
        for p in sorted(SCRIPTS.glob("test_*.py")):
            lineas = lineas_tras_main(p.read_text(encoding="utf-8"))
            if lineas:
                malos[p.name] = lineas
        self.assertEqual(malos, {}, "código después de `if __name__ == \"__main__\"` (archivo: líneas)")

    def test_detecta_codigo_tras_main(self):
        fuente = 'import unittest\n\nif __name__ == "__main__":\n    unittest.main()\n\n\nclass X(unittest.TestCase):\n    pass\n'
        self.assertEqual(lineas_tras_main(fuente), [7])

    def test_main_al_final_o_sin_main(self):
        self.assertEqual(lineas_tras_main('x = 1\n\nif __name__ == "__main__":\n    pass\n'), [])
        self.assertEqual(lineas_tras_main("x = 1\n"), [])


if __name__ == "__main__":
    unittest.main()
