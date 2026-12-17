"""T61: `LEER_CHECK` y `LEER_CARPETA` de `mod/hooks/register.tsx`, ejecutados en `sh`, `bash` y `dash` (los que existan). Solo en Linux.

Los tests del mod no pueden lanzar procesos, así que el cerrojo, los hijos y el `du` se prueban aquí con procesos reales.
"""
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path

REGISTER = Path(__file__).resolve().parents[1] / "mod" / "hooks" / "register.tsx"
SHELLS = [x for x in ("sh", "bash", "dash") if shutil.which(x)]


def guion(nombre):
    fuente = REGISTER.read_text(encoding="utf-8")
    inicio = fuente.find(f"export const {nombre} = ")
    if inicio < 0:
        raise AssertionError(f"no encuentro `export const {nombre} = ` en {REGISTER}: ¿se renombró o se movió el guion?")
    bloque = fuente[inicio:]
    fin = bloque.find("\n\n")
    bloque = bloque if fin < 0 else bloque[:fin]
    return re.sub(r"\\(.)", r"\1", "".join(re.findall(r"'((?:[^'\\]|\\.)*)'", bloque)))


def proc_start(pid):
    """Como `proc_start` de check-green.sh."""
    out = subprocess.run(["ps", "-o", "lstart=", "-p", str(pid)], capture_output=True, text=True,
                         env={**os.environ, "LC_ALL": "C"}).stdout
    return " ".join(out.split())


@unittest.skipUnless(sys.platform.startswith("linux") and shutil.which("git") and shutil.which("ps"), "solo Linux con git y ps")
class LeerCheck(unittest.TestCase):
    def setUp(self):
        self.dir = Path(tempfile.mkdtemp(prefix="gw-check-"))
        self.addCleanup(shutil.rmtree, self.dir, True)
        subprocess.run(["git", "init", "-q", str(self.dir)], check=True)
        (self.dir / ".git" / "gw").mkdir()
        self.lock = self.dir / ".git" / "gw" / "check.lock"

    def poner_cerrojo(self, pid, arranque):
        self.lock.symlink_to(f"{pid}|{arranque}|abc123|/tmp/registro.log")

    def leer(self, sh):
        r = subprocess.run([sh, "-c", guion("LEER_CHECK")], cwd=self.dir, capture_output=True, text=True, timeout=10)
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual(r.stderr, "")
        return r.stdout

    def test_sin_cerrojo_no_dice_nada(self):
        for sh in SHELLS:
            with self.subTest(sh=sh):
                self.assertEqual(self.leer(sh), "")

    def test_pid_muerto_no_dice_nada(self):
        h = subprocess.Popen(["true"])
        h.wait()
        self.poner_cerrojo(h.pid, "Wed Dec 16 10:00:00 2026")
        for sh in SHELLS:
            with self.subTest(sh=sh):
                self.assertEqual(self.leer(sh), "")

    def test_pid_reutilizado_dice_otro_arranque(self):
        h = subprocess.Popen(["sleep", "30"])
        self.addCleanup(lambda: (h.terminate(), h.wait()))
        self.poner_cerrojo(h.pid, "Mon Jan 1 00:00:00 2001")
        for sh in SHELLS:
            with self.subTest(sh=sh):
                l = self.leer(sh).splitlines()
                self.assertEqual(l[1], f"start {proc_start(h.pid)}")
                self.assertNotEqual(l[0].split("|")[1], l[1][len("start "):])

    def test_cerrojo_vivo_con_sus_hijos_y_sin_entorno(self):
        # El pid del cerrojo es este proceso de prueba; su hijo directo es un `python` con un secreto en el entorno.
        self.poner_cerrojo(os.getpid(), proc_start(os.getpid()))
        sub = self.dir / "sub"
        sub.mkdir()
        h = subprocess.Popen([sys.executable, "-c", "import time; time.sleep(30)", "uno", "dos"], cwd=sub, env={**os.environ, "SECRETO_T61": "valor-secreto"})
        self.addCleanup(lambda: (h.terminate(), h.wait()))
        for _ in range(100):  # el hijo acaba de lanzarse: su cmdline queda vacía hasta que termina el exec
            if Path(f"/proc/{h.pid}/cmdline").read_bytes():
                break
            time.sleep(0.05)
        for sh in SHELLS:
            with self.subTest(sh=sh):
                s = self.leer(sh)
                l = s.splitlines()
                self.assertTrue(l[0].startswith(f"lock {os.getpid()}|{proc_start(os.getpid())}|abc123|"), l[0])
                self.assertEqual(l[1], f"start {proc_start(os.getpid())}")
                self.assertRegex(l[2], r"^et \d*$")
                self.assertIn(f"cmd {h.pid} {sys.executable} -c import time; time.sleep(30) uno dos", s)
                self.assertIn(f"cwd {h.pid} {sub.resolve()}", s)
                self.assertRegex(s, rf"(?m)^child {h.pid} \d*$")
                self.assertNotIn("valor-secreto", s)
                self.assertNotIn("SECRETO_T61", s)

    def test_carpeta_du_de_la_raiz_de_git(self):
        (self.dir / "a").mkdir()
        (self.dir / "a" / "datos").write_bytes(b"x" * 50_000)
        for sh in SHELLS:
            with self.subTest(sh=sh):
                r = subprocess.run([sh, "-c", guion("LEER_CARPETA"), "sh", str(self.dir / "a")], capture_output=True, text=True, timeout=10)
                self.assertEqual(r.returncode, 0, r.stderr)
                m = re.fullmatch(r"(\d+)\t(.+)\n", r.stdout)
                self.assertTrue(m, r.stdout)
                self.assertGreaterEqual(int(m.group(1)), 48)
                self.assertEqual(Path(m.group(2)).resolve(), self.dir.resolve())

    def test_guion_ausente_falla_con_mensaje_claro(self):
        with self.assertRaisesRegex(AssertionError, r"no encuentro `export const NO_EXISTE = `"):
            guion("NO_EXISTE")

    def test_enlace_con_saltos_de_linea_no_cuela_lineas(self):
        # El destino del enlace lleva líneas que imitan a las del guion: salen en la misma línea `lock`.
        self.lock.symlink_to(f"{os.getpid()}|{proc_start(os.getpid())}|abc|/tmp/x\nchild 1 5\ncwd 1 /etc\ncmd 1 rm -rf")
        for sh in SHELLS:
            with self.subTest(sh=sh):
                l = self.leer(sh).splitlines()
                self.assertTrue(l[0].startswith("lock "), l[0])
                self.assertTrue(l[1].startswith("start "), l[1])
                self.assertEqual([x for x in l if re.match(r"(child|cwd|cmd) 1 ", x)], [])
                self.assertIn("child 1 5 cwd 1 /etc cmd 1 rm -rf", l[0])

    def test_carpeta_du_sustituye_al_sh(self):
        # Con `exec`, el `du` es el propio proceso del `sh -c` (mismo pid): el tope de tiempo del anfitrión lo mata a él, no solo al `sh`.
        falso = self.dir / "bin"
        falso.mkdir()
        (falso / "du").write_text("#!/bin/sh\necho $$\n")
        (falso / "du").chmod(0o755)
        for sh in SHELLS:
            with self.subTest(sh=sh):
                p = subprocess.Popen([sh, "-c", guion("LEER_CARPETA"), "sh", str(self.dir)], stdout=subprocess.PIPE, text=True,
                                     env={**os.environ, "PATH": f"{falso}:{os.environ['PATH']}"})
                out, _ = p.communicate(timeout=10)
                self.assertEqual(out.strip(), str(p.pid))

    def test_carpeta_du_muere_con_el_tope(self):
        # El tope del anfitrión es un kill al pid del `sh -c`: con `exec` el `du` es ese pid y no queda un hijo huérfano.
        falso = self.dir / "bin"
        falso.mkdir()
        (falso / "du").write_text("#!/bin/sh\nexec sleep 30\n")
        (falso / "du").chmod(0o755)
        for sh in SHELLS:
            with self.subTest(sh=sh):
                p = subprocess.Popen([sh, "-c", guion("LEER_CARPETA"), "sh", str(self.dir)], stdout=subprocess.PIPE,
                                     env={**os.environ, "PATH": f"{falso}:{os.environ['PATH']}"})
                time.sleep(0.5)
                self.assertIsNone(p.poll(), "el du falso debía seguir durmiendo")
                self.assertEqual(Path(f"/proc/{p.pid}/comm").read_text().strip(), "sleep")  # el pid del sh ya es el du: sin hijo que sobreviva
                p.kill()
                p.wait(timeout=5)
                with self.assertRaises(ProcessLookupError):
                    os.kill(p.pid, 0)
                p.stdout.close()

    def test_carpeta_fuera_de_git_falla(self):
        with tempfile.TemporaryDirectory() as fuera:
            r = subprocess.run(["sh", "-c", guion("LEER_CARPETA"), "sh", fuera], capture_output=True, text=True, timeout=10)
            self.assertNotEqual(r.returncode, 0)
            self.assertEqual(r.stdout, "")


if __name__ == "__main__":
    unittest.main()
