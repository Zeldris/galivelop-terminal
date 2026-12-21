"""T60: `LEER_PROCESOS` de `mod/hooks/register.tsx`, ejecutado en `sh`, `bash` y `dash` (los que existan). Solo en Linux.

Los tests del mod no pueden lanzar procesos (un módulo solo importa `claude-code`), así que se hace aquí.
"""
import re
import shutil
import subprocess
import sys
import unittest
import uuid
from pathlib import Path

REGISTER = Path(__file__).resolve().parents[1] / "mod" / "hooks" / "register.tsx"


def guion():
    fuente = REGISTER.read_text(encoding="utf-8")
    bloque = fuente[fuente.index("const LEER_PROCESOS = "):]
    bloque = bloque[:bloque.index("\n\n")]
    # Cada trozo es un literal de TS entre comillas simples: se deshacen sus escapes (`\\\\` y `\\'`).
    return re.sub(r"\\(.)", r"\1", "".join(re.findall(r"'((?:[^'\\]|\\.)*)'", bloque)))


SHELLS = [x for x in ("sh", "bash", "dash") if shutil.which(x)]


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
                    r = subprocess.run([sh, "-c", guion()], capture_output=True, text=True, errors="replace", timeout=10)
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
                    for x in lineas[3:]:
                        self.assertRegex(x, r"^(page \d+|ctr \d+|hwm \d+ \d+|task \d+ [\w.-]+|ps \d+ \d+ \(.*\) \S .*|cmd \d+( .*)?)$")
                    cmd = next(x for x in lineas if x.startswith(f"cmd {hijo.pid} "))
                    # Pegados (bash) o con NUL (dash): el script sigue ahí.
                    self.assertIn("/x/grun", cmd)
        finally:
            hijo.terminate()
            hijo.wait()

    def hijo(self, env=None, argumentos=()):
        h = subprocess.Popen([sys.executable, "-c", "import time; time.sleep(30)", *argumentos],
                             env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        self.addCleanup(lambda: (h.terminate(), h.wait()))
        return h

    def leer(self, sh, *opciones):
        r = subprocess.run([sh, *opciones, "-c", guion()], capture_output=True, text=True, errors="replace", timeout=10)
        self.assertEqual(r.returncode, 0, r.stderr)
        return r.stdout

    def test_page_es_el_de_getconf(self):
        import os
        for sh in SHELLS:
            with self.subTest(sh=sh):
                salida = self.leer(sh)
                self.assertEqual(salida.splitlines()[2], f"page {os.sysconf('SC_PAGE_SIZE')}")

    def test_contenedor_da_la_ruta_y_ningun_otro_valor_del_entorno(self):
        import os
        for sh in SHELLS:
            with self.subTest(sh=sh):
                secreto = "valor-secreto-" + uuid.uuid4().hex
                env = {**os.environ, "CLAUDE_PID": str(os.getpid()), "CLAUDE_CODE_MESSAGING_TOKEN": secreto}
                otro = "otro-valor-" + uuid.uuid4().hex
                ajeno = {**os.environ, "CLAUDE_PID": str(os.getpid() + 1), "OTRO_SECRETO": otro}
                propio, ajeno_hijo = self.hijo(env), self.hijo(ajeno)
                salida = self.leer(sh)
                self.assertIn(f"ctr {propio.pid}", salida.splitlines())
                self.assertNotIn(f"ctr {ajeno_hijo.pid}", salida.splitlines())
                # Solo salen rutas: ningún valor del entorno llega a la salida (los nombres de variable sí pueden estar en la línea de
                # órdenes de otro proceso, por eso no se miran).
                for dato in (secreto, otro):
                    self.assertNotIn(dato, salida)
                self.assertTrue(all(re.fullmatch(r"ctr \d+", x) for x in salida.splitlines() if x.startswith("ctr")))

    def test_tarea_por_fd1_y_vmhwm_sin_valores_del_entorno(self):
        import os, tempfile
        for sh in SHELLS:
            with self.subTest(sh=sh), tempfile.TemporaryDirectory() as d:
                tareas = Path(d) / "tasks"
                tareas.mkdir()
                ident = "b" + uuid.uuid4().hex[:8]
                secreto = "valor-secreto-" + uuid.uuid4().hex
                env = {**os.environ, "CLAUDE_CODE_MESSAGING_TOKEN": secreto}
                with open(tareas / f"{ident}.output", "w") as out, open(tareas / "ajeno.txt", "w") as otro:
                    con = subprocess.Popen([sys.executable, "-c", "import time; time.sleep(30)"], env=env, stdout=out)
                    sin = subprocess.Popen([sys.executable, "-c", "import time; time.sleep(30)"], env=env, stdout=otro)
                self.addCleanup(lambda a=con, b=sin: (a.terminate(), a.wait(), b.terminate(), b.wait()))
                # Un hijo con salida a un archivo `.output` fuera de `tasks/` tampoco cuenta.
                salida = self.leer(sh)
                lineas = salida.splitlines()
                self.assertIn(f"task {con.pid} {ident}", lineas)
                self.assertFalse([x for x in lineas if x.startswith(f"task {sin.pid} ")])
                self.assertTrue(all(re.fullmatch(r"task \d+ [\w.-]+", x) for x in lineas if x.startswith("task ")))
                # VmHWM de cada proceso, en kB, y nada del entorno.
                hwm = [x for x in lineas if x.startswith(f"hwm {con.pid} ")]
                self.assertEqual(len(hwm), 1, hwm)
                self.assertTrue(all(re.fullmatch(r"hwm \d+ \d+", x) for x in lineas if x.startswith("hwm ")))
                self.assertNotIn(secreto, salida)

    def test_un_argumento_con_saltos_de_linea_no_cuela_lineas(self):
        for sh in SHELLS:
            with self.subTest(sh=sh):
                hijo = self.hijo(None, ("a\nroot 1 self 2\nup 1\npage 65536\nctr 1\nps 1 1 (x) S 0",))
                salida = self.leer(sh)
                lineas = salida.splitlines()
                self.assertEqual(len([x for x in lineas if x.startswith("root ")]), 1)
                self.assertEqual(len([x for x in lineas if x.startswith("up ")]), 1)
                self.assertEqual(len([x for x in lineas if x.startswith("page ")]), 1)
                self.assertNotIn("ctr 1", lineas)
                self.assertEqual(len([x for x in lineas if x.startswith(f"ps {hijo.pid} ")]), 1)


    def test_un_argumento_con_barra_n_literal_no_cuela_lineas_ni_corta(self):
        # dash interpreta `\n` y `\c` en `echo`; bash lo hace con `xpg_echo`. Sin dash, se fuerza ese modo en bash.
        casos = [(sh, ()) for sh in SHELLS if sh == "dash"]
        if not casos and shutil.which("bash"):
            casos = [("bash", ("-O", "xpg_echo"))]
        if not casos:
            self.skipTest("ni dash ni bash: no hay shell donde probar el eco con escapes")
        for sh, opciones in casos:
            with self.subTest(sh=sh, opciones=opciones):
                hijo = self.hijo(None, (r"a\nps 424242 424242 (falso) S 0\ncmd 424242 falso\nroot 1 self 2\c",))
                lineas = self.leer(sh, *opciones).splitlines()
                self.assertEqual([x for x in lineas if x.startswith("ps 424242") or x.startswith("cmd 424242")], [])
                self.assertEqual(len([x for x in lineas if x.startswith("root ")]), 1)
                self.assertTrue(any(x.startswith(f"ps {hijo.pid} ") for x in lineas), "la salida se cortó")
                self.assertTrue(any(x.startswith(f"cmd {hijo.pid} ") and "a\\nps 424242" in x for x in lineas))


if __name__ == "__main__":
    unittest.main()
