"""Tests de check_changelog.py.

Casos límite:
- rama actual en local (version/X.Y.0 y otras);
- HEAD separado: sin rama de versión que lo apunte pasa; con una, se exige su entrada; con varias, pasa con la entrada
  de alguna y, sin ninguna, falla nombrando ramas y entradas; una etiqueta homónima no esconde la rama; una rama
  `version/notas` no cuenta como rama de versión;
- GIT_DIR heredado de un gancho: manda la carpeta que se comprueba;
- GitHub Actions, push: GITHUB_REF_NAME (una etiqueta no es una rama);
- GitHub Actions, pull_request: GITHUB_HEAD_REF y GITHUB_BASE_REF; solo cuenta el PR de version/X.Y.0 a main,
  no uno de agent/... hacia version/X.Y.0 ni uno de version/X.Y.0 a otra rama;
- ramas que no son version/X.Y.Z (sufijos, prefijos, dos cifras) pasan; una de arreglos (X.Y.1) exige `## X.Y.1` y las
  tareas hechas de la sección `X.Y.1` del roadmap, no las de `X.Y`;
- `## 0.1.0` no vale con `## 0.1.01`, `## 10.1.0`, `### 0.1.0`, `## 0.1.0-rc1` ni una mención en el texto;
- sin CHANGELOG.md falla;
- el mensaje de fallo nombra el título que falta;
- tareas hechas de docs/roadmap.md (sección `X.Y`): cada id tiene que estar en la sección `## X.Y.Z` del CHANGELOG,
  el mensaje nombra los que faltan; una fila pendiente no se exige; `T1` no lo satisface `T15`; un id en otra
  sección no cuenta; sin roadmap o sin sección de la versión pasa;
- la entrada de una tarea hecha no puede llevar la marca «in progress»/«en curso» (`T1: …` o entre paréntesis, también
  en una línea de continuación); la de una pendiente sí, y las palabras en el texto («la Tarea en curso») no cuentan;
- si git no puede decir la rama, falla (no pasa en silencio);
- versión de los archivos: installer/Cargo.toml (`[workspace.package]`, no la de otra sección) y
  mod/.claude-plugin/plugin.json tienen que llevar la versión de la rama; el mensaje nombra el archivo y la versión
  que lleva; sin esos archivos pasa; uno sin versión o un JSON roto fallan con su motivo; fuera de una rama de
  versión no se miran; en installer/Cargo.lock solo cuentan los miembros del workspace (una dependencia por ruta
  o un `[patch]` local con otra versión no falla);
- con HEAD separado, si `git for-each-ref` falla, falla nombrando la carpeta.
"""

import os
import shutil
import subprocess
import sys
import tempfile
import unittest

SCRIPT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "check_changelog.py")

WITH_ENTRY = "# Cambios\n\n## 0.1.0 — Instalador (en curso)\n\n- algo\n\n## 0.0.0 — Diseño\n"
WITHOUT_ENTRY = "# Cambios\n\n## 0.0.0 — Diseño (no se publica)\n"


def clean_env(**extra):
    """El entorno sin lo que ponen GitHub Actions o un gancho de git, más `extra`."""
    env = {k: v for k, v in os.environ.items() if not k.startswith(("GITHUB_", "GIT_"))}
    env.update(GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_NOSYSTEM="1")
    env.update(extra)
    return env


class Base(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = tmp.name

    def git(self, *args, root=None):
        subprocess.run(["git", "-C", root or self.root, "-c", "user.name=t", "-c", "user.email=t@example.com", *args],
                       check=True, capture_output=True, env=clean_env())

    def repo(self, branch, root=None):
        self.git("init", "-q", root=root)
        self.git("symbolic-ref", "HEAD", f"refs/heads/{branch}", root=root)
        self.git("commit", "-q", "--allow-empty", "-m", "x", root=root)

    def changelog(self, text):
        with open(os.path.join(self.root, "CHANGELOG.md"), "w", encoding="utf-8") as fh:
            fh.write(text)

    def run_check(self, **env):
        return subprocess.run([sys.executable, SCRIPT, "--root", self.root], capture_output=True, text=True,
                              env=clean_env(**env))

    def assert_passes(self, **env):
        r = self.run_check(**env)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn("check_changelog:", r.stdout)

    def assert_missing(self, version, **env):
        r = self.run_check(**env)
        self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
        self.assertIn(f"falta el título `## {version}`", r.stderr)


class LocalBranch(Base):
    def test_version_branch_without_entry_fails(self):
        self.repo("version/0.1.0")
        self.changelog(WITHOUT_ENTRY)
        self.assert_missing("0.1.0")

    def test_version_branch_with_entry_passes(self):
        self.repo("version/0.1.0")
        self.changelog(WITH_ENTRY)
        self.assert_passes()

    def test_other_branches_pass(self):
        self.repo("main")
        self.changelog(WITHOUT_ENTRY)
        for branch in ("main", "agent/T4-x", "version/0.1", "version/0.1.0-x",
                       "agent/version/0.1.0", "version/0.1.0/x"):
            with self.subTest(branch=branch):
                self.git("symbolic-ref", "HEAD", f"refs/heads/{branch}")  # basta con apuntar HEAD
                self.assert_passes()

    def test_detached_head_passes(self):
        self.repo("version/0.1.0")
        self.changelog(WITHOUT_ENTRY)
        self.git("checkout", "-q", "--detach")
        self.git("commit", "-q", "--allow-empty", "-m", "y")  # ninguna rama apunta ya a HEAD
        self.assert_passes()

    def test_detached_head_on_version_branch_is_enforced(self):
        self.repo("version/0.1.0")
        self.changelog(WITHOUT_ENTRY)
        self.git("checkout", "-q", "--detach")
        self.assert_missing("0.1.0")

    def test_detached_head_in_linked_worktree_is_enforced(self):
        self.repo("version/0.1.0")
        other = tempfile.TemporaryDirectory()
        self.addCleanup(other.cleanup)
        wt = os.path.join(other.name, "wt")
        self.git("worktree", "add", "-q", "--detach", wt)
        with open(os.path.join(wt, "CHANGELOG.md"), "w", encoding="utf-8") as fh:
            fh.write(WITHOUT_ENTRY)
        r = subprocess.run([sys.executable, SCRIPT, "--root", wt], capture_output=True, text=True, env=clean_env())
        self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
        self.assertIn("falta el título `## 0.1.0`", r.stderr)

    def several_branches(self, changelog):
        self.repo("version/0.1.0")
        self.git("branch", "version/0.2.0")
        self.changelog(changelog)
        self.git("checkout", "-q", "--detach")

    def test_detached_head_with_several_version_branches_passes_with_one_entry(self):
        self.several_branches(WITH_ENTRY)  # la de version/0.1.0
        self.assert_passes()
        self.changelog("## 0.2.0\n")  # la de version/0.2.0
        self.assert_passes()

    def test_detached_head_with_several_version_branches_without_entries_fails(self):
        self.several_branches(WITHOUT_ENTRY)
        r = self.run_check()
        self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
        self.assertIn("varias ramas de versión", r.stderr)
        self.assertIn("`## 0.1.0` (version/0.1.0)", r.stderr)
        self.assertIn("`## 0.2.0` (version/0.2.0)", r.stderr)

    def test_detached_head_with_several_branches_checks_files_of_the_one_with_entry(self):
        self.several_branches("## 0.2.0\n")
        os.makedirs(os.path.join(self.root, "mod", ".claude-plugin"))
        with open(os.path.join(self.root, "mod", ".claude-plugin", "plugin.json"), "w", encoding="utf-8") as fh:
            fh.write('{"version": "0.1.0"}')
        r = self.run_check()
        self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
        self.assertIn("la rama version/0.2.0 pide la versión 0.2.0", r.stderr)

    def test_detached_head_with_homonymous_tag_is_enforced(self):
        self.repo("version/0.1.0")
        self.git("tag", "version/0.1.0")
        self.changelog(WITHOUT_ENTRY)
        self.git("checkout", "-q", "--detach")
        self.assert_missing("0.1.0")

    def test_detached_head_non_version_branch_does_not_count(self):
        self.repo("version/0.1.0")
        self.git("branch", "version/notas")
        self.changelog(WITHOUT_ENTRY)
        self.git("checkout", "-q", "--detach")
        self.assert_missing("0.1.0")

    def test_detached_head_on_other_branch_passes(self):
        self.repo("main")
        self.git("branch", "agent/T4-x")
        self.changelog(WITHOUT_ENTRY)
        self.git("checkout", "-q", "--detach")
        self.assert_passes()

    def test_inherited_git_dir_is_ignored(self):
        self.repo("version/0.1.0")
        self.changelog(WITHOUT_ENTRY)
        other = tempfile.TemporaryDirectory()
        self.addCleanup(other.cleanup)
        self.repo("main", root=other.name)
        self.assert_missing("0.1.0", GIT_DIR=os.path.join(other.name, ".git"))

    def test_unreadable_branches_in_detached_head_fail(self):
        self.repo("version/0.1.0")
        self.changelog(WITH_ENTRY)
        self.git("checkout", "-q", "--detach")
        # Un `git` delante en PATH que falla solo en `for-each-ref`; el resto va al git real.
        real = shutil.which("git")
        bindir = os.path.join(self.root, "bin")
        os.makedirs(bindir)
        fake = os.path.join(bindir, "git")
        with open(fake, "w", encoding="utf-8") as fh:
            fh.write(f'#!/bin/sh\ncase " $* " in *" for-each-ref "*) echo "refs rotas" >&2; exit 128;; esac\n'
                     f'exec "{real}" "$@"\n')
        os.chmod(fake, 0o755)
        r = self.run_check(PATH=bindir + os.pathsep + os.environ.get("PATH", ""))
        self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
        self.assertIn(f"no se pueden leer las ramas de {self.root}: refs rotas", r.stderr)

    def test_unreadable_branch_fails(self):
        self.changelog(WITH_ENTRY)  # sin repositorio
        r = self.run_check(GIT_CEILING_DIRECTORIES=os.path.dirname(os.path.realpath(self.root)))
        self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
        self.assertIn("no se puede leer la rama", r.stderr)


class GitHubActions(Base):
    def push(self, name, kind="branch"):
        return dict(GITHUB_EVENT_NAME="push", GITHUB_REF_NAME=name, GITHUB_REF_TYPE=kind,
                    GITHUB_HEAD_REF="", GITHUB_BASE_REF="")

    def pull(self, head, base):
        return dict(GITHUB_EVENT_NAME="pull_request", GITHUB_REF_NAME="7/merge",
                    GITHUB_HEAD_REF=head, GITHUB_BASE_REF=base)

    def test_push_of_version_branch(self):
        self.changelog(WITHOUT_ENTRY)
        self.assert_missing("0.1.0", **self.push("version/0.1.0"))
        self.changelog(WITH_ENTRY)
        self.assert_passes(**self.push("version/0.1.0"))

    def test_push_of_other_branch_or_tag_passes(self):
        self.changelog(WITHOUT_ENTRY)
        self.assert_passes(**self.push("agent/T4-x"))
        self.assert_passes(**self.push("version/0.1.0", kind="tag"))

    def test_pull_request_from_version_branch_to_main(self):
        self.changelog(WITHOUT_ENTRY)
        self.assert_missing("0.1.0", **self.pull("version/0.1.0", "main"))
        self.changelog(WITH_ENTRY)
        self.assert_passes(**self.pull("version/0.1.0", "main"))

    def test_other_pull_requests_pass(self):
        self.changelog(WITHOUT_ENTRY)
        self.assert_passes(**self.pull("agent/T4-x", "version/0.1.0"))
        self.assert_passes(**self.pull("version/0.1.0", "version/0.2.0"))
        self.assert_passes(**self.pull("agent/T4-x", "main"))

    def test_ci_wins_over_local_branch(self):
        self.repo("version/0.1.0")
        self.changelog(WITHOUT_ENTRY)
        self.assert_passes(**self.pull("agent/T4-x", "version/0.1.0"))


class Heading(Base):
    ENV = dict(GITHUB_EVENT_NAME="push", GITHUB_REF_NAME="version/0.1.0")

    def test_lookalikes_do_not_count(self):
        for line in ("## 0.1.01", "## 10.1.0", "### 0.1.0", "# 0.1.0", "## 0.1.0-rc1", "## 0.1.0.1",
                     "## 0x1x0", "La entrada ## 0.1.0 llegará.", " - ## 0.1.0", "## Hacia la 0.1.0"):
            with self.subTest(line=line):
                self.changelog(f"{WITHOUT_ENTRY}\n{line}\n")
                self.assert_missing("0.1.0", **self.ENV)

    def test_accepted_forms(self):
        for text in ("## 0.1.0", "## 0.1.0\n", "## 0.1.0 — Instalador\r\n", "x\n## 0.1.0\t(hoy)\n"):
            with self.subTest(text=text):
                self.changelog(text)
                self.assert_passes(**self.ENV)

    def test_multi_digit_version(self):
        self.changelog("## 1.2.0\n")
        self.assert_missing("12.30.0", GITHUB_EVENT_NAME="push", GITHUB_REF_NAME="version/12.30.0")

    def test_missing_changelog_fails(self):
        r = self.run_check(**self.ENV)
        self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
        self.assertIn("no existe CHANGELOG.md", r.stderr)
        self.assertIn("`## 0.1.0`", r.stderr)


ROADMAP = """# Roadmap

## `0.1` — Instalador

| Id | Tarea | Estado |
|----|-------|--------|
| T1 | Uno | hecho (2026-01-01) |
| T15 | Quince | hecho (2026-01-02) |
| T9 | Nueve | pendiente |

## `0.2` — Otra

| Id | Tarea | Estado |
|----|-------|--------|
| T20 | Veinte | hecho (2026-02-01) |
"""


class DoneTasks(Base):
    ENV = dict(GITHUB_EVENT_NAME="push", GITHUB_REF_NAME="version/0.1.0")

    def roadmap(self, text=ROADMAP):
        os.makedirs(os.path.join(self.root, "docs"))
        with open(os.path.join(self.root, "docs", "roadmap.md"), "w", encoding="utf-8") as fh:
            fh.write(text)

    def assert_lacks(self, *ids):
        r = self.run_check(**self.ENV)
        self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
        self.assertIn("le faltan las tareas hechas " + ", ".join(ids) + " de docs/roadmap.md", r.stderr)
        self.assertIn("`## 0.1.0`", r.stderr)

    def test_missing_done_task_fails(self):
        self.roadmap()
        self.changelog("## 0.1.0\n\n- uno (T1)\n")
        self.assert_lacks("T15")

    def test_all_present_passes(self):
        self.roadmap()
        self.changelog("## 0.1.0\n\n- uno (T1, T15)\n\n## 0.0.0\n")
        self.assert_passes(**self.ENV)

    def test_pending_row_is_not_required(self):
        self.roadmap()
        self.changelog("## 0.1.0\n\n- (T1)\n- (T15)\n")
        self.assert_passes(**self.ENV)

    def test_other_minor_version_is_not_required(self):
        self.roadmap()
        self.changelog("## 0.1.0\n\n- (T1)\n- (T15)\n")  # sin T20 de la 0.2
        self.assert_passes(**self.ENV)

    def test_id_prefix_does_not_count(self):
        self.roadmap()
        self.changelog("## 0.1.0\n\n- quince (T15)\n")
        self.assert_lacks("T1")

    def test_patch_branch_uses_its_own_section(self):
        self.roadmap(ROADMAP + "\n## `0.1.1` — Arreglos\n\n| Id | Tarea | Estado |\n|----|-------|--------|\n"
                               "| T30 | Treinta | hecho (2026-03-01) |\n")
        env = dict(GITHUB_EVENT_NAME="push", GITHUB_REF_NAME="version/0.1.1")
        self.changelog(WITH_ENTRY)
        self.assert_missing("0.1.1", **env)
        self.changelog("## 0.1.1\n\n- (T1, T15)\n\n" + WITH_ENTRY)
        r = self.run_check(**env)
        self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
        self.assertIn("le faltan las tareas hechas T30 de docs/roadmap.md", r.stderr)
        self.changelog("## 0.1.1\n\n- (T30)\n\n" + WITH_ENTRY)
        self.assert_passes(**env)

    def test_id_in_other_section_does_not_count(self):
        self.roadmap()
        self.changelog("## 0.1.0\n\n- uno (T1)\n\n## 0.0.0\n\n- (T15)\n")
        self.assert_lacks("T15")

    def test_done_task_in_progress_fails(self):
        self.roadmap()
        for entry in ("- T1: in progress. The mod saves a sample", "- T1: en curso.", "- T1: small fixes\n  (in progress)."):
            with self.subTest(entry=entry):
                self.changelog(f"## 0.1.0\n\n{entry}\n- T15: quince\n")
                r = self.run_check(**self.ENV)
                self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
                self.assertIn("en `## 0.1.0` siguen en curso las tareas hechas T1 de docs/roadmap.md", r.stderr)

    def test_in_progress_elsewhere_passes(self):
        self.roadmap()
        self.changelog("## 0.1.0\n\n- T1: la Tarea en curso solo muestra ids\n- T15: quince\n- T9: in progress.\n\n"
                       "## 0.0.0\n\n- T1: in progress\n")
        self.assert_passes(**self.ENV)

    def test_without_roadmap_passes(self):
        self.changelog("## 0.1.0\n")
        self.assert_passes(**self.ENV)

    def test_roadmap_without_version_section_passes(self):
        self.roadmap("# Roadmap\n\n## `0.2` — x\n\n| T20 | x | hecho (2026-01-01) |\n")
        self.changelog("## 0.1.0\n")
        self.assert_passes(**self.ENV)




CARGO_TOML = '[workspace]\nmembers = ["app", "nucleo"]\n\n[workspace.package]\nversion = "{}"\nedition = "2024"\n\n[x]\nversion = "9.9.9"\n'


class FileVersions(Base):
    def write(self, path, text):
        full = os.path.join(self.root, path)
        os.makedirs(os.path.dirname(full), exist_ok=True)
        with open(full, "w", encoding="utf-8") as fh:
            fh.write(text)

    def files(self, cargo="0.1.0", plugin="0.1.0"):
        if cargo is not None:
            self.write("installer/Cargo.toml", CARGO_TOML.format(cargo))
            self.write("installer/app/Cargo.toml", '[package]\nname = "gvterm"\nversion.workspace = true\n')
            self.write("installer/nucleo/Cargo.toml", '[package]\nname = "gvterm-nucleo"\nversion.workspace = true\n')
        if plugin is not None:
            self.write("mod/.claude-plugin/plugin.json", '{"name": "gvterm", "version": "%s"}' % plugin)

    def assert_fails(self, *texts):
        r = self.run_check()
        self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
        for text in texts:
            self.assertIn(text, r.stderr)

    def setUp(self):
        super().setUp()
        self.repo("version/0.1.0")
        self.changelog(WITH_ENTRY)

    def test_matching_versions_pass(self):
        self.files()
        self.assert_passes()

    def test_old_cargo_version_fails(self):
        self.files(cargo="0.0.9")
        self.assert_fails("installer/Cargo.toml lleva 0.0.9", "versión 0.1.0")

    def test_old_plugin_version_fails(self):
        self.files(plugin="0.0.9")
        self.assert_fails("mod/.claude-plugin/plugin.json lleva 0.0.9")

    def test_missing_files_pass(self):
        self.files(cargo=None, plugin=None)
        self.assert_passes()

    def test_cargo_without_workspace_version_fails(self):
        self.write("installer/Cargo.toml", '[package]\nversion = "0.1.0"\n')
        self.assert_fails("no tiene version en [workspace.package]")

    def test_broken_plugin_json_fails(self):
        self.write("mod/.claude-plugin/plugin.json", "{")
        self.assert_fails("no es JSON válido")

    def test_plugin_without_version_fails(self):
        self.write("mod/.claude-plugin/plugin.json", '{"name": "gvterm"}')
        self.assert_fails("plugin.json no tiene version")

    LOCK = '# lock\nversion = 4\n\n[[package]]\nname = "serde"\nversion = "1.0.0"\nsource = "registry+x"\n\n' \
           '[[package]]\nname = "gvterm"\nversion = "{}"\n\n[[package]]\nname = "gvterm-nucleo"\nversion = "{}"\n'

    def test_old_lock_version_fails(self):
        self.files()
        self.write("installer/Cargo.lock", self.LOCK.format("0.1.0", "0.0.9"))
        self.assert_fails("installer/Cargo.lock (gvterm-nucleo) lleva 0.0.9")

    def test_matching_lock_passes_and_ignores_registry_packages(self):
        self.files()
        self.write("installer/Cargo.lock", self.LOCK.format("0.1.0", "0.1.0"))
        self.assert_passes()

    def test_lock_path_dependency_outside_workspace_is_ignored(self):
        self.files()
        self.write("installer/Cargo.lock", self.LOCK.format("0.1.0", "0.1.0")
                   + '\n[[package]]\nname = "parche-local"\nversion = "3.2.1"\n')
        self.assert_passes()

    def test_lock_member_with_other_version_fails_beside_path_dependency(self):
        self.files()
        self.write("installer/Cargo.lock", self.LOCK.format("0.0.8", "0.1.0")
                   + '\n[[package]]\nname = "parche-local"\nversion = "3.2.1"\n')
        r = self.run_check()
        self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
        self.assertIn("installer/Cargo.lock (gvterm) lleva 0.0.8", r.stderr)
        self.assertNotIn("parche-local", r.stderr)

    def test_lock_without_own_packages_fails(self):
        self.write("installer/Cargo.lock", '[[package]]\nname = "a"\nversion = "1.0.0"\nsource = "registry+x"\n')
        self.assert_fails("no tiene ningún paquete propio")

    def test_other_branch_ignores_versions(self):
        self.files(cargo="0.0.9", plugin="0.0.9")
        self.git("symbolic-ref", "HEAD", "refs/heads/main")
        self.assert_passes()


if __name__ == "__main__":
    unittest.main()
