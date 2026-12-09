#!/usr/bin/env python3
"""Genera installer/app/licencias/Terceros-crates.txt con cargo-about (T43, Q-167, Q-168).

Uso: python3 scripts/licencias_terceros.py

El archivo no se guarda en el repo (Q-168: sus avisos de copyright traen correos de terceros, que el private-check
del pre-push rechaza, y generado al empaquetar nunca se desfasa); `.gitignore` lo excluye. `paquetes.yml` lo genera
en cada job antes de `cargo packager` con la misma orden de cargo-about; este script es para generarlo en local.
Corre `bash installer/cargo.sh about generate` (cargo.sh entra en el contenedor gvterm-dev si hace falta; cargo-about
0.9.3 se instala con `cargo install cargo-about --version =0.9.3 --locked --features cli`).
"""

import os
import subprocess
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SALIDA = "installer/app/licencias/Terceros-crates.txt"


def generar(root):
    r = subprocess.run(["bash", os.path.join(root, "installer", "cargo.sh"), "about", "generate", "--locked",
                        "--workspace", "-c", "about.toml", "about.hbs", "-o", os.path.join(root, SALIDA)])
    if r.returncode != 0:
        sys.exit("cargo about falló; ¿está cargo-about 0.9.3 instalado? (ver la cabecera de este script)")
    print(f"escrito {SALIDA}")


if __name__ == "__main__":
    generar(REPO)
