#!/usr/bin/env python3
"""Falla si en una rama `version/X.Y.0`, o en su PR a la rama protegida, falta `## X.Y.Z` en CHANGELOG.md.

La rama sale de las variables de GitHub Actions (push: GITHUB_REF_NAME; pull_request: GITHUB_HEAD_REF y
GITHUB_BASE_REF) y, fuera del CI, de git. Con HEAD separado no hay rama y no se exige nada.
"""

import argparse
import os
import re
import subprocess
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VERSION_BRANCH = re.compile(r"version/([0-9]+\.[0-9]+\.0)")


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
    if not re.search(rf"^## {re.escape(version)}(?=\s|$)", text, re.MULTILINE):
        raise CheckError(f"CHANGELOG.md: {needed}; añade esa entrada")
    return f"CHANGELOG.md tiene `## {version}`"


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
