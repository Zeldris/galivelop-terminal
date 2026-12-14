#!/usr/bin/env python3
"""Falla si un pull request a `version/*` cambia código y ninguno de sus commits lleva el trailer `Findings:`.

Solo actúa en un pull request de GitHub Actions (GITHUB_EVENT_NAME y GITHUB_BASE_REF); fuera no exige nada.
Los commits del PR son los de HEAD que no están en la rama base ni en la protegida: lo traído con un merge de `main`
ya pasó su revisión y no cuenta, ni como código ni como `Findings:`. GitHub deja en HEAD su propio merge de la rama
en la base: los commits del PR se miran entonces desde HEAD^2. Qué es código lo decide
`.claude/gw/scripts/is-code.sh` con la lista `content` de `.claude/gw.json`.
"""

import argparse
import os
import subprocess
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class CheckError(Exception):
    pass


def run(command):
    # Sin GIT_DIR y compañía: un gancho los hereda y git miraría otro checkout.
    env = {k: v for k, v in os.environ.items() if k not in ("GIT_DIR", "GIT_WORK_TREE", "GIT_COMMON_DIR")}
    return subprocess.run(command, capture_output=True, text=True, env=env)


def output(command, hint):
    r = run(command)
    if r.returncode != 0:
        raise CheckError(f"{r.stderr.strip()}\n{hint}")
    return r.stdout


def pr_head(root, base_ref):
    """HEAD^2 si HEAD es el merge que GitHub hace del PR (el primer padre está en la base); si no, HEAD.

    Ese merge daría por propio un archivo que cambiaron la base y lo que el PR trajo de la rama protegida.
    """
    git = ["git", "-C", root]
    if run([*git, "rev-parse", "--verify", "--quiet", "HEAD^2"]).returncode != 0:
        return "HEAD"
    if run([*git, "merge-base", "--is-ancestor", "HEAD^1", base_ref]).returncode != 0:
        return "HEAD"
    return "HEAD^2"


def check(root):
    base = os.environ.get("GITHUB_BASE_REF", "")
    if os.environ.get("GITHUB_EVENT_NAME") != "pull_request" or not base.startswith("version/"):
        return "no es un PR a version/*; nada que exigir"
    scripts = os.path.join(root, ".claude", "gw", "scripts")
    config = os.path.join(scripts, "config.py")
    protected = output([sys.executable, config, "--root", root, "get", "protectedBranch"],
                       f"revisa: python3 {config} validate").strip()
    excluded = []
    for branch in (base, protected):
        ref = f"refs/remotes/origin/{branch}"
        output(["git", "-C", root, "rev-parse", "--verify", "--quiet", f"{ref}^{{commit}}"],
               f"falta origin/{branch} en el clon; tráela: git fetch origin {branch}")
        excluded.append(f"^{ref}")
    log = ["git", "-C", root, "-c", "core.quotePath=false", "log", pr_head(root, f"refs/remotes/origin/{base}"), *excluded]
    hint = "no se pueden leer los commits del PR; con un clon parcial: git fetch --unshallow origin"
    # De un merge solo sale lo que difiere del merge automático de sus padres: los conflictos resueltos (git >= 2.36).
    changed = output([*log, "--format=", "--name-only", "--no-renames", "--diff-merges=remerge"], hint)
    files = sorted({line for line in changed.splitlines() if line})
    code = []
    if files:
        classifier = os.path.join(scripts, "is-code.sh")
        code = output(["bash", classifier, "--list", *files], f"revisa: bash {classifier} --explain <ruta>").split("\n")
        code = [line for line in code if line]
    if not code:
        return f"el PR a {base} no cambia código"
    if output([*log, "--format=%(trailers:key=Findings,valueonly)"], hint).strip():
        return f"el PR a {base} cambia código y lleva `Findings:`"
    raise CheckError(f"el PR a {base} cambia código y ningún commit lleva `Findings:`:\n  " + "\n  ".join(code)
                     + "\nRevisa el diff (/code-review) y haz un commit con el trailer `Findings: <n aceptados>` "
                       "(`Findings: 0` si no hay) en el último párrafo")


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--root", default=REPO, help="carpeta que se comprueba (por defecto, este repo)")
    args = parser.parse_args()
    try:
        print(f"check_reviewed_pr: {check(args.root)}")
    except CheckError as exc:
        print(f"check_reviewed_pr: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
