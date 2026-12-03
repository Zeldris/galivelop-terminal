"""Tests de check_changelog.py.

Casos límite:
- rama actual en local (version/X.Y.0 y otras);
- HEAD separado: no hay rama, pasa;
- GIT_DIR heredado de un gancho: manda la carpeta que se comprueba;
- GitHub Actions, push: GITHUB_REF_NAME (una etiqueta no es una rama);
- GitHub Actions, pull_request: GITHUB_HEAD_REF y GITHUB_BASE_REF; solo cuenta el PR de version/X.Y.0 a main,
  no uno de agent/... hacia version/X.Y.0 ni uno de version/X.Y.0 a otra rama;
- ramas que no son version/X.Y.0 (parche X.Y.1, sufijos, prefijos) pasan;
- `## 0.1.0` no vale con `## 0.1.01`, `## 10.1.0`, `### 0.1.0`, `## 0.1.0-rc1` ni una mención en el texto;
- sin CHANGELOG.md falla;
- el mensaje de fallo nombra el título que falta;
- si git no puede decir la rama, falla (no pasa en silencio).
"""

import os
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
        for branch in ("main", "agent/T4-x", "version/0.1.1", "version/0.1", "version/0.1.0-x",
                       "agent/version/0.1.0", "version/0.1.0/x"):
            with self.subTest(branch=branch):
                self.git("symbolic-ref", "HEAD", f"refs/heads/{branch}")  # basta con apuntar HEAD
                self.assert_passes()

    def test_detached_head_passes(self):
        self.repo("version/0.1.0")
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


if __name__ == "__main__":
    unittest.main()
