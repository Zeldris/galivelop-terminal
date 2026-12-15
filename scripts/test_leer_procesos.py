"""T60: `LEER_PROCESOS` de `mod/hooks/register.tsx`, ejecutado en `sh`, `bash` y `dash` (los que existan). Solo en Linux.

Los tests del mod no pueden lanzar procesos (un módulo solo importa `claude-code`), así que se hace aquí.
"""
import re
import shutil
import subprocess
import sys
import unittest
from pathlib import Path

REGISTER = Path(__file__).resolve().parents[1] / "mod" / "hooks" / "register.tsx"


def guion():
    fuente = REGISTER.read_text(encoding="utf-8")
    bloque = fuente[fuente.index("const LEER_PROCESOS = "):]
    bloque = bloque[:bloque.index("\n\n")]
    return "".join(re.findall(r"'((?:[^'\\]|\\.)*)'", bloque))


@unittest.skipUnless(sys.platform.startswith("linux"), "LEER_PROCESOS solo lee en Linux")
class LeerProcesos(unittest.TestCase):
    def test_en_cada_shell(self):
        import os
        hijo = subprocess.Popen([sys.executable, "-c", "import time; time.sleep(30)", "/x/grun"])
        try:
            for sh in ("sh", "bash", "dash"):
                if not shutil.which(sh):
                    continue
                with self.subTest(sh=sh):
                    r = subprocess.run([sh, "-c", guion()], capture_output=True, text=True, timeout=10)
                    self.assertEqual(r.returncode, 0, r.stderr)
                    self.assertEqual(r.stderr, "")
                    lineas = r.stdout.splitlines()
                    self.assertRegex(lineas[0], r"^up \d+(\.\d+)?$")
                    m = re.fullmatch(r"root (\d+) self (\d+)", lineas[1])
                    self.assertTrue(m, lineas[1])
                    self.assertEqual(int(m.group(1)), os.getpid())
                    ps = {int(x.split()[1]) for x in lineas if x.startswith("ps ")}
                    self.assertIn(os.getpid(), ps)
                    self.assertIn(hijo.pid, ps)
                    for x in lineas[2:]:
                        self.assertRegex(x, r"^(ps \d+ \d+ \(.*\) \S .*|cmd \d+( .*)?)$")
                    cmd = next(x for x in lineas if x.startswith(f"cmd {hijo.pid} "))
                    # Pegados (bash) o con NUL (dash): el script sigue ahí.
                    self.assertIn("/x/grun", cmd)
        finally:
            hijo.terminate()
            hijo.wait()


if __name__ == "__main__":
    unittest.main()
