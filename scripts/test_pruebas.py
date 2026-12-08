import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pruebas as p  # noqa: E402

TEXTO = """# Registro

**Estados:** `[ ]` pendiente · `[x]` probado

## B. Mod

### Panel

- [x] B12 Cerrado y bien.
- [ ] B16 Cerrar con la `✕`.
- [~] B17 A medias.

## C. Instalador

- [!] C15 Falla (H1).
- [-] D4 En Windows.
- no es una prueba
"""


class Pendientes(unittest.TestCase):
    def test_lista_las_abiertas_con_su_apartado(self):
        self.assertEqual(
            p.pendientes(TEXTO),
            [
                ("Panel", " ", "B16", "Cerrar con la `✕`."),
                ("Panel", "~", "B17", "A medias."),
                ("C. Instalador", "!", "C15", "Falla (H1)."),
                ("C. Instalador", "-", "D4", "En Windows."),
            ],
        )

    def test_filtra_por_estado(self):
        self.assertEqual([f[2] for f in p.pendientes(TEXTO, " ")], ["B16"])

    def test_el_registro_real_se_lee(self):
        with open(p.ARCHIVO, encoding="utf-8") as f:
            texto = f.read()
        # Con todas cerradas no queda ninguna abierta: el formato se comprueba con todas las pruebas, también las [x].
        todas = p.pendientes(texto, p.ABIERTAS + "x")
        self.assertTrue(todas, "docs/pruebas-manuales.md no tiene pruebas o cambió de formato")
        self.assertTrue(all(f[2][0].isalpha() for f in todas))
        self.assertTrue(set(p.pendientes(texto)) <= set(todas))


if __name__ == "__main__":
    unittest.main()
