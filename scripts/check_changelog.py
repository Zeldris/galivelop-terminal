#!/usr/bin/env python3
"""Falla si en una rama `version/X.Y.Z`, o en su PR a la rama protegida, falta `## X.Y.Z` en CHANGELOG.md.

La rama sale de las variables de GitHub Actions (push: GITHUB_REF_NAME; pull_request: GITHUB_HEAD_REF y
GITHUB_BASE_REF) y, fuera del CI, de git. Con HEAD separado (el `pre-push` comprueba en un worktree así) se busca
entre las ramas locales `version/X.Y.Z` las que apuntan a HEAD: ninguna, no se exige nada; una, es la rama; varias
(se sacó `version/1.0.7` de la punta de `version/1.0.6`), basta con que pase la de una de ellas, y si CHANGELOG.md no
tiene la entrada de ninguna, falla nombrándolas. El CI exige siempre la de su rama exacta.

Además, cada fila de la sección de la versión en docs/roadmap.md (`X.Y` para `X.Y.0`; `X.Y.Z` para una de arreglos) marcada como hecha en docs/roadmap.md (última columna que empieza por
`hecho`) tiene que aparecer, como id de tarea entero (`T1` no casa con `T15`), dentro de la sección `## X.Y.Z` del
CHANGELOG (hasta el siguiente `## `), y su entrada no puede seguir en curso (`T1: in progress`, `(in progress)` o lo
mismo con `en curso`; las palabras sueltas en el texto valen). Sin docs/roadmap.md, o sin sección de esa versión, solo se exige el título.

En esa misma rama, installer/Cargo.toml (`[workspace.package] version`), mod/.claude-plugin/plugin.json (`version`) y
los paquetes de installer/Cargo.lock que son miembros del workspace (`[workspace] members`; los demás sin `source`,
dependencias por ruta o `[patch]` locales, no se miran) tienen que llevar `X.Y.Z`: así el tag `vX.Y.Z` no falla
por una versión sin subir ni por un lock sin subir (`paquetes.yml` compila con `--locked`). Un archivo que no existe no
se exige.
"""

import argparse
import glob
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


def current_branches(root):
    """Las ramas de versión que se comprueban: ninguna, una o, con HEAD separado, varias que apuntan al commit."""
    env = os.environ
    if env.get("GITHUB_HEAD_REF"):  # solo en un pull request
        names = [env["GITHUB_HEAD_REF"]] if env.get("GITHUB_BASE_REF") == protected_branch() else []
    elif env.get("GITHUB_REF_NAME"):
        names = [] if env.get("GITHUB_REF_TYPE") == "tag" else [env["GITHUB_REF_NAME"]]
    else:
        r = run(["git", "-C", root, "symbolic-ref", "--quiet", "--short", "HEAD"])
        if r.returncode == 0:
            names = [r.stdout.strip()]
        elif r.returncode == 1:  # HEAD separado
            names = detached_branches(root)
        else:
            raise CheckError(f"no se puede leer la rama de {root}: {r.stderr.strip()}")
    return [n for n in names if VERSION_BRANCH.fullmatch(n)]


def detached_branches(root):
    """Con HEAD separado, las ramas locales `version/X.Y.Z` que apuntan a HEAD (puede no haber ninguna)."""
    # lstrip=2 y no short: con una etiqueta del mismo nombre, short da `heads/version/...`.
    r = run(["git", "-C", root, "for-each-ref", "--points-at", "HEAD", "--format=%(refname:lstrip=2)",
             "refs/heads/version/"])
    if r.returncode != 0:
        raise CheckError(f"no se pueden leer las ramas de {root}: {r.stderr.strip()}")
    return [n for n in r.stdout.split() if VERSION_BRANCH.fullmatch(n)]


def check(root):
    branches = current_branches(root)
    if not branches:
        return "no es una rama de versión ni su PR; nada que exigir"
    try:
        with open(os.path.join(root, "CHANGELOG.md"), encoding="utf-8") as fh:
            text = fh.read()
    except FileNotFoundError:
        raise CheckError(f"no existe CHANGELOG.md: {needed(branches)}; créalo con esa entrada") from None
    with_entry = [b for b in branches if heading(text, version_of(b))]
    if not with_entry:
        raise CheckError(f"CHANGELOG.md: {needed(branches)}; añade esa entrada")
    first_error = None
    for branch in with_entry:  # con varias ramas en HEAD, basta con que pase una
        try:
            return check_branch(root, text, branch)
        except CheckError as exc:
            first_error = first_error or exc
    raise first_error


def version_of(branch):
    return VERSION_BRANCH.fullmatch(branch).group(1)


def heading(text, version):
    return re.search(rf"^## {re.escape(version)}(?=\s|$)", text, re.MULTILINE)


def needed(branches):
    """El título que falta: el de la rama o, con varias en HEAD, el de alguna de ellas."""
    if len(branches) == 1:
        return f"falta el título `## {version_of(branches[0])}` que exige la rama {branches[0]}"
    wanted = ", ".join(f"`## {version_of(b)}` ({b})" for b in branches)
    return (f"HEAD separado y lo apuntan varias ramas de versión; falta el título de alguna de ellas: {wanted}")


def check_branch(root, text, branch):
    """Las tareas hechas y la versión de los archivos para `branch`, cuyo título ya está en `text`."""
    version = version_of(branch)
    section = re.split(r"^## ", text[heading(text, version).end():], maxsplit=1, flags=re.MULTILINE)[0]
    done = done_tasks(root, roadmap_section(version))
    missing = [t for t in done if not mentions(section, t)]
    if missing:
        raise CheckError(f"CHANGELOG.md: a `## {version}` le faltan las tareas hechas {', '.join(missing)} de "
                         "docs/roadmap.md; añade una línea por cada una")
    unfinished = [t for t in done if in_progress(section, t)]
    if unfinished:
        raise CheckError(f"CHANGELOG.md: en `## {version}` siguen en curso las tareas hechas {', '.join(unfinished)} de "
                         "docs/roadmap.md; escribe qué cambió en su entrada")
    wrong = [f"{path} lleva {found}" for path, found in file_versions(root) if found != version]
    if wrong:
        raise CheckError(f"la rama {branch} pide la versión {version}, pero {'; '.join(wrong)}; súbela a {version}")
    return f"CHANGELOG.md tiene `## {version}` y la versión de los archivos casa"


def mentions(text, task):
    """Si `text` nombra `task` como id entero (`T1` no casa con `T15`)."""
    return re.search(rf"(?<![A-Za-z0-9]){task}(?![A-Za-z0-9])", text)


def in_progress(section, task):
    """Si alguna entrada (`- …`, con sus líneas de continuación) que nombra `task` lleva la marca de en curso."""
    mark = r"(?:in\s+progress|en\s+curso)\b"
    return any(mentions(entry, task) and re.search(rf"(?<![A-Za-z0-9]){task}:\s+{mark}|\({mark}\)", entry, re.I)
               for entry in re.split(r"^- ", section, flags=re.MULTILINE)[1:])


def file_versions(root):
    """(ruta, versión) de installer/Cargo.toml, installer/Cargo.lock (paquetes propios) y plugin.json, los que existan."""
    found = []
    text = None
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
        # Sin installer/Cargo.toml, cuentan todos los paquetes sin source.
        members = None if text is None else workspace_members(root, text)
        own = [(m.group(1), m.group(2)) for block in re.split(r"^\[\[package\]\]\s*$", lock, flags=re.M)[1:]
               if not re.search(r"^source\s*=", block, re.M)
               and (m := re.search(r'^name\s*=\s*"([^"]+)"\s*\nversion\s*=\s*"([^"]+)"', block, re.M))
               and (members is None or m.group(1) in members)]
        if not own:
            raise CheckError(f"{LOCK} no tiene ningún paquete propio (miembro del workspace, sin source)")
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


def workspace_members(root, text):
    """Nombres (`[package] name`) de los miembros de `[workspace] members` de installer/Cargo.toml."""
    section = re.search(r"^\[workspace\]\s*$(.*?)(?=^\[|\Z)", text, re.M | re.S)
    listed = re.search(r"^members\s*=\s*\[(.*?)\]", section.group(1), re.M | re.S) if section else None
    if not listed:
        raise CheckError(f"{CARGO} no tiene members en [workspace]")
    base = os.path.dirname(os.path.join(root, CARGO))
    names = set()
    for pattern in re.findall(r'"([^"]+)"', listed.group(1)):
        paths = sorted(glob.glob(os.path.join(base, pattern))) if glob.has_magic(pattern) else [os.path.join(base, pattern)]
        for path in paths:
            manifest = os.path.join(path, "Cargo.toml")
            try:
                with open(manifest, encoding="utf-8") as fh:
                    member = fh.read()
            except FileNotFoundError:
                if glob.has_magic(pattern):
                    continue  # un glob puede casar carpetas que no son paquetes
                raise CheckError(f"{CARGO}: el miembro {pattern} no tiene Cargo.toml") from None
            package = re.search(r"^\[package\]\s*$(.*?)(?=^\[|\Z)", member, re.M | re.S)
            name = re.search(r'^name\s*=\s*"([^"]+)"', package.group(1), re.M) if package else None
            if not name:
                raise CheckError(f"{os.path.relpath(manifest, root)} no tiene name en [package]")
            names.add(name.group(1))
    return names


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
