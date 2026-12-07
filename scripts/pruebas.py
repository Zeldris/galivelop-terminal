#!/usr/bin/env python3
"""Lista las pruebas manuales que siguen abiertas en docs/pruebas-manuales.md, con su apartado.

Una prueba es una línea `- [<estado>] <id> <texto>`; abierta es la que no está en `[x]`: `[ ]` pendiente, `[~]` a
medias, `[!]` falla y `[-]` la hace la persona en otro sitio. Sirve para preparar una tanda de pruebas sin leer el
registro a trozos (gw-opt-tokens de la 1.0.3: 8 lecturas, ~214k arrastrados).

Uso: python3 scripts/pruebas.py pendientes [--estados " ~!-"] [--archivo <ruta>]
"""

import argparse
import os
import re
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARCHIVO = os.path.join(REPO, "docs", "pruebas-manuales.md")
PRUEBA = re.compile(r"^- \[(.)\] (\S+) (.*)$")
ABIERTAS = " ~!-"


def pendientes(texto, estados=ABIERTAS):
    """Devuelve [(apartado, estado, id, texto)] de las pruebas cuyo estado está en `estados`, en orden."""
    filas = []
    apartado = ""
    for linea in texto.splitlines():
        if linea.startswith("## ") or linea.startswith("### "):
            apartado = linea.lstrip("#").strip()
            continue
        m = PRUEBA.match(linea)
        if m and m.group(1) in estados:
            filas.append((apartado, m.group(1), m.group(2), m.group(3)))
    return filas


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    p.add_argument("orden", choices=["pendientes"])
    p.add_argument("--estados", default=ABIERTAS, help="estados que se listan (por omisión, todos menos x)")
    p.add_argument("--archivo", default=ARCHIVO)
    a = p.parse_args(argv)
    with open(a.archivo, encoding="utf-8") as f:
        filas = pendientes(f.read(), a.estados)
    actual = None
    for apartado, estado, ident, texto in filas:
        if apartado != actual:
            print(f"## {apartado}")
            actual = apartado
        print(f"[{estado}] {ident} {texto}")
    print(f"{len(filas)} prueba(s) abierta(s)", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
