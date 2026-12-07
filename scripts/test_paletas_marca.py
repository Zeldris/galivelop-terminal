"""Las paletas de la Línea de estado y del Panel copian las tablas de docs/marca.md: este test las ata.

Compara los hex de `OSCURO` y `CLARO` (mod/hooks/register.tsx) y los de `DARK` y `LIGHT` (mod/hooks/palette.test.ts)
con la tabla «Estado y Nivel» (verde, celeste, ámbar, magenta) y la de tinta y alga de docs/marca.md. El acento es
el índigo «claro» sobre oscuro y el «hondo» sobre claro.
"""

import os
import re
import unittest

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REGISTER = os.path.join(RAIZ, "mod", "hooks", "register.tsx")
PALETTE = os.path.join(RAIZ, "mod", "hooks", "palette.test.ts")
MARCA = os.path.join(RAIZ, "docs", "marca.md")

SIN_TILDE = str.maketrans("áéíóú", "aeiou")


def leer(ruta):
    with open(ruta, encoding="utf-8") as f:
        return f.read()


def hex_de(texto):
    return re.findall(r"#[0-9a-fA-F]{6}\b", texto)


def paleta_en_codigo(fuente, nombre):
    """`const NOMBRE… = { clave: '#hex', … }` -> {clave: '#hex'} (sin la clave `magenta` si el objeto no la tiene)."""
    m = re.search(r"const\s+%s\b[^=]*=\s*\{(.*?)\}" % re.escape(nombre), fuente, re.S)
    if not m:
        raise AssertionError("no encuentro la paleta %s" % nombre)
    pares = re.findall(r"(\w+):\s*'(#[0-9a-fA-F]{6})'", m.group(1))
    if not pares:
        raise AssertionError("la paleta %s no tiene colores" % nombre)
    return {k: v.lower() for k, v in pares}


def paletas_de_marca(marca):
    """{'oscuro': {...}, 'claro': {...}} con las claves del código, sacado de las tablas de marca.md."""
    paletas = {"oscuro": {}, "claro": {}}
    for linea in marca.splitlines():
        celdas = [c.strip() for c in linea.strip().strip("|").split("|")]
        nombre = celdas[0].translate(SIN_TILDE).lower() if celdas else ""
        if not linea.startswith("|"):
            continue
        hexes = [h.lower() for c in celdas[1:] for h in hex_de(c)]
        if nombre in ("verde", "celeste", "ambar", "magenta") and len(hexes) == 2:
            paletas["oscuro"][nombre], paletas["claro"][nombre] = hexes
        elif nombre in ("tinta", "alga") and len(hexes) == 2:
            paletas["oscuro"][nombre], paletas["claro"][nombre] = hexes
        elif nombre == "claro" and len(hexes) == 1:  # índigo claro: texto sobre fondo oscuro
            paletas["oscuro"]["acento"] = hexes[0]
        elif nombre == "hondo" and len(hexes) == 1:  # índigo hondo: texto sobre fondo claro
            paletas["claro"]["acento"] = hexes[0]
    return paletas


def diferencias(esperada, real, donde):
    """Las claves de `real` que no coinciden con `esperada`; una clave que marca.md no tiene también cuenta."""
    fallos = []
    for clave, valor in sorted(real.items()):
        if esperada.get(clave) != valor:
            fallos.append("%s.%s = %s, marca.md dice %s" % (donde, clave, valor, esperada.get(clave)))
    return fallos


def comprobar(ruta_register=REGISTER, ruta_palette=PALETTE, ruta_marca=MARCA):
    marca = paletas_de_marca(leer(ruta_marca))
    codigo, prueba = leer(ruta_register), leer(ruta_palette)
    fallos = []
    for nombre, tema in (("OSCURO", "oscuro"), ("CLARO", "claro")):
        fallos += diferencias(marca[tema], paleta_en_codigo(codigo, nombre), nombre)
    for nombre, tema in (("DARK", "oscuro"), ("LIGHT", "claro")):
        fallos += diferencias(marca[tema], paleta_en_codigo(prueba, nombre), nombre)
    return fallos


class PaletasMarca(unittest.TestCase):
    def test_marca_tiene_las_siete_claves_de_cada_tema(self):
        marca = paletas_de_marca(leer(MARCA))
        for tema in ("oscuro", "claro"):
            self.assertEqual(sorted(marca[tema]), sorted(["verde", "celeste", "ambar", "magenta", "acento", "tinta", "alga"]), tema)

    def test_register_y_palette_test_copian_marca_md(self):
        self.assertEqual(comprobar(), [])

    def test_un_hex_cambiado_en_register_se_detecta_y_dice_cual(self):
        original = leer(REGISTER)
        copia = original.replace("verde: '#3fb27f'", "verde: '#3fb27e'", 1)
        self.assertNotEqual(copia, original)
        import tempfile
        with tempfile.TemporaryDirectory() as d:
            ruta = os.path.join(d, "register.tsx")
            with open(ruta, "w", encoding="utf-8") as f:
                f.write(copia)
            fallos = comprobar(ruta_register=ruta)
        self.assertEqual(len(fallos), 1, fallos)
        self.assertIn("OSCURO.verde = #3fb27e, marca.md dice #3fb27f", fallos[0])

    def test_un_hex_cambiado_en_palette_test_se_detecta(self):
        original = leer(PALETTE)
        copia = original.replace("acento: '#5341c9'", "acento: '#5341c8'", 1)
        self.assertNotEqual(copia, original)
        import tempfile
        with tempfile.TemporaryDirectory() as d:
            ruta = os.path.join(d, "palette.test.ts")
            with open(ruta, "w", encoding="utf-8") as f:
                f.write(copia)
            fallos = comprobar(ruta_palette=ruta)
        self.assertEqual(len(fallos), 1, fallos)
        self.assertIn("LIGHT.acento = #5341c8", fallos[0])


if __name__ == "__main__":
    unittest.main()
