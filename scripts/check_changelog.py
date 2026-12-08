#!/usr/bin/env python3
"""Falla si en una rama `version/X.Y.Z`, o en su PR a la rama protegida, falta `## X.Y.Z` en CHANGELOG.md.

La rama sale de las variables de GitHub Actions (push: GITHUB_REF_NAME; pull_request: GITHUB_HEAD_REF y
GITHUB_BASE_REF) y, fuera del CI, de git. Con HEAD separado (el `pre-push` comprueba en un worktree así) se busca
entre las ramas locales `version/*` la que apunta a HEAD: una sola es la rama; ninguna, no se exige nada; varias, el
commit es ambiguo y falla.

Además, cada fila de la sección de la versión en docs/roadmap.md (`X.Y` para `X.Y.0`; `X.Y.Z` para una de arreglos) marcada como hecha en docs/roadmap.md (última columna que empieza por
`hecho`) tiene que aparecer, como id de tarea entero (`T1` no casa con `T15`), dentro de la sección `## X.Y.Z` del
CHANGELOG (hasta el siguiente `## `). Sin docs/roadmap.md, o sin sección de esa versión, solo se exige el título.

En esa misma rama, installer/Cargo.toml (`[workspace.package] version`), mod/.claude-plugin/plugin.json (`version`) y
los paquetes propios (sin `source`) de installer/Cargo.lock tienen que llevar `X.Y.Z`: así el tag `vX.Y.Z` no falla
por una versión sin subir ni por un lock sin subir (`paquetes.yml` compila con `--locked`). Un archivo que no existe no
se exige.
"""

import argparse
import json
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from check_tag_version import CheckError as TagCheckError, workspace_version  # noqa: E402

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VERSION_BRANCH = re.compile(r"version/([0-9]+\.[0-9]+\.[0-9]+)")
CARGO = "installer/Cargo.toml"
LOCK = "installer/Cargo.lock"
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
        return detached_branch(root)
    raise CheckError(f"no se puede leer la rama de {root}: {r.stderr.strip()}")


def detached_branch(root):
    """Con HEAD separado, la única rama local `version/*` que apunta a HEAD; None si no hay ninguna."""
    r = run(["git", "-C", root, "for-each-ref", "--points-at", "HEAD", "--format=%(refname:short)",
             "refs/heads/version/"])
    if r.returncode != 0:
        raise CheckError(f"no se pueden leer las ramas de {root}: {r.stderr.strip()}")
    names = r.stdout.split()
    if len(names) > 1:
        raise CheckError(f"HEAD separado en {root} y lo apuntan varias ramas de versión ({', '.join(names)}); "
                         "el commit es ambiguo: comprueba desde una de ellas")
    return names[0] if names else None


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
    """(ruta, versión) de installer/Cargo.toml, installer/Cargo.lock (paquetes propios) y plugin.json, los que existan."""
    found = []
    try:
        with open(os.path.join(root, CARGO), encoding="utf-8") as fh:
            text = fh.read()
    except FileNotFoundError:
        pass
    else:
        try:
            version = workspace_version(text)
        except TagCheckError as exc:
            raise CheckError(str(exc)) from None
        found.append((CARGO, version))
    try:
        with open(os.path.join(root, LOCK), encoding="utf-8") as fh:
            lock = fh.read()
    except FileNotFoundError:
        pass
    else:
        own = [(m.group(1), m.group(2)) for block in re.split(r"^\[\[package\]\]\s*$", lock, flags=re.M)[1:]
               if not re.search(r"^source\s*=", block, re.M)
               and (m := re.search(r'^name\s*=\s*"([^"]+)"\s*\nversion\s*=\s*"([^"]+)"', block, re.M))]
        if not own:
            raise CheckError(f"{LOCK} no tiene ningún paquete propio (sin source)")
        found.extend((f"{LOCK} ({name})", ver) for name, ver in own)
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
