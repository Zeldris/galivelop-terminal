#!/usr/bin/env python3
"""Falla si en una rama `version/X.Y.Z`, o en su PR a la rama protegida, falta `## X.Y.Z` en CHANGELOG.md.

La rama sale de las variables de GitHub Actions (push: GITHUB_REF_NAME; pull_request: GITHUB_HEAD_REF y
GITHUB_BASE_REF) y, fuera del CI, de git. Con HEAD separado no hay rama y no se exige nada.

Además, cada fila de la sección de la versión en docs/roadmap.md (`X.Y` para `X.Y.0`; `X.Y.Z` para una de arreglos) marcada como hecha en docs/roadmap.md (última columna que empieza por
`hecho`) tiene que aparecer, como id de tarea entero (`T1` no casa con `T15`), dentro de la sección `## X.Y.Z` del
CHANGELOG (hasta el siguiente `## `). Sin docs/roadmap.md, o sin sección de esa versión, solo se exige el título.

En esa misma rama, installer/Cargo.toml (`[workspace.package] version`) y mod/.claude-plugin/plugin.json (`version`)
tienen que llevar `X.Y.Z`: así el tag `vX.Y.Z` no falla por una versión sin subir. Un archivo que no existe no se exige.
"""

import argparse
import json
import os
import re
import subprocess
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VERSION_BRANCH = re.compile(r"version/([0-9]+\.[0-9]+\.[0-9]+)")
CARGO = "installer/Cargo.toml"
PLUGIN = "mod/.claude-plugin/plugin.json"


class CheckError(Exception):
    pass


def run(command):
    # Sin GIT_DIR y compañía: un gancho los hereda y git miraría otro checkout.
    env = {k: v for k, v in os.environ.items() if k not in ("GIT_DIR", "GIT_WORK_TREE", "GIT_COMMON_DIR")}
    return subprocess.run(command, capture_output=True, text=True, env=env)


def protected_branch():
    config = os.path.join(REPO, ".claude", "gw", "scripts", "config.py")
    r = run([sys.executable, config, "--root", REPO, "get", "protectedBranch"])
    if r.returncode != 0 or not r.stdout.strip():
        raise CheckError(f"no se puede leer protectedBranch: {r.stderr.strip()}; revisa: python3 {config} validate")
    return r.stdout.strip()


def current_branch(root):
    """La rama que se comprueba, o None si no hay ninguna a la que exigir la entrada."""
    env = os.environ
    if env.get("GITHUB_HEAD_REF"):  # solo en un pull request
        return env["GITHUB_HEAD_REF"] if env.get("GITHUB_BASE_REF") == protected_branch() else None
    if env.get("GITHUB_REF_NAME"):
        return None if env.get("GITHUB_REF_TYPE") == "tag" else env["GITHUB_REF_NAME"]
    r = run(["git", "-C", root, "symbolic-ref", "--quiet", "--short", "HEAD"])
    if r.returncode == 0:
        return r.stdout.strip()
    if r.returncode == 1:  # HEAD separado
        return None
    raise CheckError(f"no se puede leer la rama de {root}: {r.stderr.strip()}")


def check(root):
    branch = current_branch(root)
    match = VERSION_BRANCH.fullmatch(branch or "")
    if not match:
        return "no es una rama de versión ni su PR; nada que exigir"
    version = match.group(1)
    needed = f"falta el título `## {version}` que exige la rama {branch}"
    try:
        with open(os.path.join(root, "CHANGELOG.md"), encoding="utf-8") as fh:
            text = fh.read()
    except FileNotFoundError:
        raise CheckError(f"no existe CHANGELOG.md: {needed}; créalo con esa entrada") from None
    heading = re.search(rf"^## {re.escape(version)}(?=\s|$)", text, re.MULTILINE)
    if not heading:
        raise CheckError(f"CHANGELOG.md: {needed}; añade esa entrada")
    section = re.split(r"^## ", text[heading.end():], maxsplit=1, flags=re.MULTILINE)[0]
    missing = [t for t in done_tasks(root, roadmap_section(version))
               if not re.search(rf"(?<![A-Za-z0-9]){t}(?![A-Za-z0-9])", section)]
    if missing:
        raise CheckError(f"CHANGELOG.md: a `## {version}` le faltan las tareas hechas {', '.join(missing)} de "
                         "docs/roadmap.md; añade una línea por cada una")
    wrong = [f"{path} lleva {found}" for path, found in file_versions(root) if found != version]
    if wrong:
        raise CheckError(f"la rama {branch} pide la versión {version}, pero {'; '.join(wrong)}; súbela a {version}")
    return f"CHANGELOG.md tiene `## {version}` y la versión de los archivos casa"


def file_versions(root):
    """(ruta, versión) de installer/Cargo.toml y mod/.claude-plugin/plugin.json, los que existan."""
    found = []
    try:
        with open(os.path.join(root, CARGO), encoding="utf-8") as fh:
            text = fh.read()
    except FileNotFoundError:
        pass
    else:
        section = re.search(r"^\[workspace\.package\]\s*$(.*?)(?=^\[|\Z)", text, re.M | re.S)
        value = re.search(r'^version\s*=\s*"([^"]+)"', section.group(1), re.M) if section else None
        if not value:
            raise CheckError(f"{CARGO} no tiene version en [workspace.package]")
        found.append((CARGO, value.group(1)))
    try:
        with open(os.path.join(root, PLUGIN), encoding="utf-8") as fh:
            data = json.load(fh)
    except FileNotFoundError:
        pass
    except json.JSONDecodeError as exc:
        raise CheckError(f"{PLUGIN} no es JSON válido: {exc}") from None
    else:
        if not isinstance(data, dict) or not isinstance(data.get("version"), str):
            raise CheckError(f"{PLUGIN} no tiene version")
        found.append((PLUGIN, data["version"]))
    return found


def roadmap_section(version):
    """La sección del roadmap de `version`: `X.Y` para `X.Y.0`; la versión entera para una de arreglos."""
    minor, patch = version.rsplit(".", 1)
    return minor if patch == "0" else version


def done_tasks(root, minor):
    """Ids de las filas hechas de la versión `minor` (X.Y) en docs/roadmap.md; vacío si no hay roadmap o sección."""
    try:
        with open(os.path.join(root, "docs", "roadmap.md"), encoding="utf-8") as fh:
            text = fh.read()
    except FileNotFoundError:
        return []
    start = re.search(rf"^## `{re.escape(minor)}`(?=\s|$)", text, re.MULTILINE)
    if not start:
        return []
    section = re.split(r"^## ", text[start.end():], maxsplit=1, flags=re.MULTILINE)[0]
    ids = []
    for line in section.splitlines():
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if line.lstrip().startswith("|") and len(cells) >= 3 and cells[-1].startswith("hecho") \
                and re.fullmatch(r"T[0-9]+", cells[0]):
            ids.append(cells[0])
    return ids


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--root", default=REPO, help="carpeta que se comprueba (por defecto, este repo)")
    args = parser.parse_args()
    try:
        print(f"check_changelog: {check(args.root)}")
    except CheckError as exc:
        print(f"check_changelog: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
