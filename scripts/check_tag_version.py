#!/usr/bin/env python3
"""Falla si el tag `vX.Y.Z[-pre]` no lleva la versión de installer/Cargo.toml.

Esa versión (`[workspace.package] version`) es el único sitio de la versión de la aplicación (T25). Uso:
`python3 scripts/check_tag_version.py <tag>`. Sin tag (una ejecución a mano en una rama) no se llama.
"""

import os
import re
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CARGO = "installer/Cargo.toml"


class CheckError(Exception):
    pass


def workspace_version(text):
    section = re.search(r"^\[workspace\.package\]\s*$(.*?)(?=^\[|\Z)", text, re.M | re.S)
    found = re.search(r'^version\s*=\s*"([^"]+)"', section.group(1), re.M) if section else None
    if not found:
        raise CheckError(f"{CARGO} no tiene version en [workspace.package]")
    return found.group(1)


def check(tag, text):
    version = workspace_version(text)
    if tag.removeprefix("v") != version:
        raise CheckError(
            f"El tag {tag} (versión {tag.removeprefix('v')}) no coincide con la versión {version} de {CARGO}, "
            "que es el único sitio de la versión de la aplicación"
        )
    return version


def main(argv):
    if len(argv) != 2:
        print("uso: check_tag_version.py <tag>", file=sys.stderr)
        return 2
    try:
        with open(os.path.join(REPO, CARGO), encoding="utf-8") as f:
            version = check(argv[1], f.read())
    except (CheckError, OSError) as e:
        print(f"::error::{e}")
        return 1
    print(f"Tag {argv[1]} y {CARGO} {version} coinciden")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
