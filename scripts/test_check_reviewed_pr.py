"""Tests de check_reviewed_pr.py.

Casos límite:
- fuera de un pull request, o con un PR a una rama que no es version/*, no se exige nada;
- PR a version/*: código sin `Findings:` falla y nombra los archivos; con el trailer en cualquiera de sus commits
  (también `Findings: 0`) pasa; solo contenido pasa;
- `Findings:` en el texto, fuera del último párrafo, no vale;
- un `Findings:` de la rama base o traído de la rama protegida con un merge no cuenta, ni su código se exige;
- la resolución de un conflicto de merge es código propio;
- código movido a contenido sigue contando;
- sin la rama base o sin la protegida en el clon falla diciendo qué traer;
- con el commit de merge de GitHub en HEAD (primer padre en la base) se miran los commits de HEAD^2: un archivo que
  cambiaron la base y lo fusionado de `main` no es del PR, aunque la base haya avanzado después; el código del PR, sus
  merges resueltos y su `Findings:` siguen contando;
- lo mismo con la rama sacada de la punta de la base ya cambiada, que luego fusiona `main`;
- un conflicto resuelto quedándose con un lado entero también es código propio;
- un merge de la base hecho en la propia rama (primer padre fuera de la base) sigue contando su resolución;
- solo el evento `pull_request` exige: `pull_request_target` o `pull_request_review` no.
"""

import os
import shutil
import subprocess
import sys
import tempfile
import unittest

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRIPT = os.path.join(REPO, "scripts", "check_reviewed_pr.py")
BASE = "version/0.3.0"


def clean_env(**extra):
    """El entorno sin lo que ponen GitHub Actions o un gancho de git, más `extra`."""
    env = {k: v for k, v in os.environ.items() if not k.startswith(("GITHUB_", "GIT_"))}
    env.update(GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_NOSYSTEM="1")
    env.update(extra)
    return env


class Test(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = tmp.name
        self.git("init", "-q")
        self.git("symbolic-ref", "HEAD", "refs/heads/main")
        # El clasificador de verdad (is-code.sh) con la config de este repo de prueba.
        shutil.copytree(os.path.join(REPO, ".claude", "gw"), self.path(".claude/gw"),
                        ignore=shutil.ignore_patterns("__pycache__"))
        shutil.copy(os.path.join(REPO, ".claude", "gw.json"), self.path(".claude/gw.json"))
        self.commit("inicio", {"app.py": "base\n"})
        self.publish("main")
        self.git("checkout", "-q", "-b", BASE)
        self.publish(BASE)
        self.git("checkout", "-q", "-b", "agent/T1-x")

    def path(self, name):
        return os.path.join(self.root, name)

    def git(self, *args, check=True):
        return subprocess.run(["git", "-C", self.root, "-c", "user.name=t", "-c", "user.email=t@example.com", *args],
                              check=check, capture_output=True, text=True, env=clean_env())

    def commit(self, message, files=None):
        for name, text in (files or {}).items():
            os.makedirs(os.path.dirname(self.path(name)), exist_ok=True)
            with open(self.path(name), "w", encoding="utf-8") as fh:
                fh.write(text)
        self.git("add", "-A")
        self.git("commit", "-q", "--allow-empty", "-m", message)

    def publish(self, branch):
        self.git("update-ref", f"refs/remotes/origin/{branch}", "HEAD")

    def run_check(self, base=BASE, event="pull_request"):
        env = {"GITHUB_EVENT_NAME": event, "GITHUB_BASE_REF": base} if event else {}
        return subprocess.run([sys.executable, SCRIPT, "--root", self.root], capture_output=True, text=True,
                              env=clean_env(**env))

    def assert_passes(self, reason, **kwargs):
        r = self.run_check(**kwargs)
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertIn(reason, r.stdout)

    def assert_fails(self, *reasons, **kwargs):
        r = self.run_check(**kwargs)
        self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
        for reason in reasons:
            self.assertIn(reason, r.stderr)
        return r

    def test_outside_a_pull_request_nothing_is_required(self):
        self.commit("codigo", {"app.py": "nuevo\n"})
        self.assert_passes("no es un PR a version/*", event=None)
        self.assert_passes("no es un PR a version/*", event="push", base="")
        self.assert_passes("no es un PR a version/*", base="main")

    def test_code_without_findings_fails(self):
        self.commit("codigo", {"app.py": "nuevo\n"})
        self.assert_fails("app.py", "Findings:")

    def test_findings_in_any_commit_passes(self):
        self.commit("codigo", {"app.py": "nuevo\n"})
        self.commit("revision\n\nFindings: 0\nSiguiente: nada")
        self.commit("mas", {"docs/a.md": "a\n"})
        self.assert_passes("Findings:")

    def test_findings_outside_the_trailers_does_not_count(self):
        self.commit("codigo\n\nFindings: 0\n\nOtro párrafo de texto.", {"app.py": "nuevo\n"})
        self.assert_fails("app.py")

    def test_only_content_passes(self):
        self.commit("docs", {"docs/a.md": "a\n", "README.md": "r\n"})
        self.assert_passes("no cambia código")

    def test_code_moved_to_content_still_counts(self):
        os.makedirs(self.path("docs"))
        self.git("mv", "app.py", "docs/app.py")
        self.commit("mover")
        self.assert_fails("app.py")

    def test_findings_of_the_base_does_not_count(self):
        self.git("checkout", "-q", BASE)
        self.commit("de la base\n\nFindings: 0", {"otro.py": "o\n"})
        self.publish(BASE)
        self.git("checkout", "-q", "agent/T1-x")
        self.commit("codigo", {"app.py": "nuevo\n"})
        r = self.assert_fails("app.py")
        self.assertNotIn("otro.py", r.stderr)

    def merge_main(self, message, files):
        self.git("checkout", "-q", "main")
        self.commit(message, files)
        self.publish("main")
        self.git("checkout", "-q", "agent/T1-x")

    def test_findings_brought_from_main_does_not_count(self):
        self.merge_main("de main\n\nFindings: 0", {"otro.py": "o\n"})
        self.commit("codigo", {"app.py": "nuevo\n"})
        self.git("merge", "-q", "--no-ff", "-m", "merge main", "main")
        r = self.assert_fails("app.py")
        self.assertNotIn("otro.py", r.stderr)

    def test_code_brought_from_main_is_not_required(self):
        self.merge_main("de main", {"otro.py": "o\n"})
        self.commit("docs", {"docs/a.md": "a\n"})
        self.git("merge", "-q", "--no-ff", "-m", "merge main", "main")
        self.assert_passes("no cambia código")

    def test_conflict_resolution_is_own_code(self):
        self.merge_main("de main", {"app.py": "main\n"})
        self.commit("la rama\n\nSiguiente: x", {"app.py": "rama\n"})
        self.git("merge", "main", check=False)
        self.commit("merge resuelto", {"app.py": "mezcla\n"})
        self.assert_fails("app.py")

    def test_missing_base_branch_fails_with_the_command(self):
        self.assert_fails("git fetch origin version/9.9.0", base="version/9.9.0")

    def test_missing_protected_branch_fails_with_the_command(self):
        self.git("update-ref", "-d", "refs/remotes/origin/main")
        self.assert_fails("falta origin/main", "git fetch origin main")

    def test_other_pull_request_events_require_nothing(self):
        self.commit("codigo", {"app.py": "nuevo\n"})
        for event in ("pull_request_target", "pull_request_review"):
            self.assert_passes("no es un PR a version/*", event=event)

    def diverge(self):
        """La base y `main` cambian cada una un extremo de app.py; la rama sale de antes de ambos."""
        lines = [f"{n}\n" for n in range(20)]
        self.git("checkout", "-q", "main")
        self.commit("largo", {"app.py": "".join(lines)})
        self.publish("main")
        self.git("checkout", "-q", "-B", BASE)
        self.commit("de la base", {"app.py": "".join([*lines[:-1], "base\n"])})
        self.publish(BASE)
        self.git("checkout", "-q", "-B", "agent/T1-x", "main")
        self.merge_main("de main", {"app.py": "".join(["main\n", *lines[1:]])})

    def github_merge(self):
        """Deja en HEAD el merge que GitHub Actions saca en un pull request: la base y, de segundo padre, la rama."""
        self.git("checkout", "-q", "--detach", BASE)
        self.git("merge", "-q", "--no-ff", "-m", "Merge de GitHub", "agent/T1-x")

    def test_github_merge_of_docs_pr_does_not_own_code_of_base_and_main(self):
        self.diverge()
        self.commit("docs", {"docs/a.md": "a\n"})
        self.git("merge", "-q", "--no-ff", "-m", "merge main", "main")
        self.github_merge()
        self.assert_passes("no cambia código")
        merge = self.git("rev-parse", "HEAD").stdout.strip()
        self.git("checkout", "-q", BASE)
        self.commit("la base avanza", {"docs/b.md": "b\n"})
        self.publish(BASE)
        self.git("checkout", "-q", merge)
        self.assert_passes("no cambia código")

    def test_merge_of_main_in_a_branch_from_the_base_is_not_own_code(self):
        self.diverge()
        self.git("checkout", "-q", "-B", "agent/T1-x", BASE)
        self.commit("docs", {"docs/a.md": "a\n"})
        self.git("merge", "-q", "--no-ff", "-m", "merge main", "main")
        self.assert_passes("no cambia código")
        self.github_merge()
        self.assert_passes("no cambia código")

    def test_conflict_resolved_with_one_side_is_own_code(self):
        self.git("checkout", "-q", BASE)
        self.commit("la base", {"app.py": "de la base\n"})
        self.publish(BASE)
        self.merge_main("de main", {"app.py": "main\n"})
        self.git("checkout", "-q", "-B", "agent/T1-x", BASE)
        self.git("merge", "main", check=False)
        self.commit("merge quedandose con main", {"app.py": "main\n"})
        self.github_merge()  # como en el CI: sin commits propios, HEAD se tomaría por el merge de GitHub
        self.assert_fails("app.py")

    def test_github_merge_still_requires_findings_for_the_pr_code(self):
        self.commit("codigo", {"app.py": "nuevo\n"})
        self.github_merge()
        self.assert_fails("app.py", "Findings:")
        self.git("checkout", "-q", "agent/T1-x")
        self.commit("revision\n\nFindings: 0")
        self.github_merge()
        self.assert_passes("lleva `Findings:`")

    def test_github_merge_keeps_the_conflict_resolved_in_the_pr(self):
        self.merge_main("de main", {"app.py": "main\n"})
        self.commit("la rama", {"app.py": "rama\n"})
        self.git("merge", "main", check=False)
        self.commit("merge resuelto", {"app.py": "mezcla\n"})
        self.github_merge()
        self.assert_fails("app.py")

    def test_merge_of_the_base_in_the_branch_keeps_its_resolution(self):
        self.git("checkout", "-q", BASE)
        self.commit("de la base", {"app.py": "de la base\n"})
        self.publish(BASE)
        self.git("checkout", "-q", "agent/T1-x")
        self.commit("la rama", {"app.py": "rama\n"})
        self.git("merge", BASE, check=False)
        self.commit("merge resuelto", {"app.py": "mezcla\n"})
        self.assert_fails("app.py")


if __name__ == "__main__":
    unittest.main()
