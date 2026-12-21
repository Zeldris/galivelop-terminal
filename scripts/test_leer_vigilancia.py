"""T65: `LEER_VIGILANCIA` de `mod/hooks/register.tsx`, ejecutado con `sh` y una carpeta de `GVC_STATE_HOME` de mentira. Solo en Linux."""
import os
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

REGISTER = Path(__file__).resolve().parents[1] / "mod" / "hooks" / "register.tsx"


def guion():
    fuente = REGISTER.read_text(encoding="utf-8")
    bloque = fuente[fuente.index("const LEER_VIGILANCIA = "):]
    bloque = bloque[:bloque.index("\n\n")]
    return "".join(re.findall(r"'((?:[^'\\]|\\.)*)'", bloque))


def proceso(argv):
    """Un proceso vivo cuya `/proc/<pid>/cmdline` es `argv` con un `-c` detrás de `argv[0]`: un `sh` que espera en su entrada."""
    return subprocess.Popen([argv[0], "-c", "read _; :", *argv[1:]], executable="/bin/sh", stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


@unittest.skipUnless(sys.platform.startswith("linux"), "LEER_VIGILANCIA solo lee en Linux")
class LeerVigilancia(unittest.TestCase):
    def correr(self, carpeta, *args, env=None):
        entorno = {**os.environ, "GVC_STATE_HOME": str(carpeta)}
        entorno.update(env or {})
        r = subprocess.run(["sh", "-c", guion(), "sh", *args], capture_output=True, text=True, timeout=10, env=entorno)
        self.assertEqual((r.returncode, r.stderr), (0, ""))
        return r.stdout.splitlines()

    def carpeta(self, archivos):
        raiz = tempfile.TemporaryDirectory()
        self.addCleanup(raiz.cleanup)
        for nombre, texto in archivos.items():
            destino = Path(raiz.name, "watch", nombre)
            destino.parent.mkdir(parents=True, exist_ok=True)
            destino.write_bytes(texto if isinstance(texto, bytes) else texto.encode())
        return Path(raiz.name)

    def vivo(self, *argv):
        p = proceso(argv or ("gvc",))
        self.addCleanup(lambda: (p.kill(), p.wait(), p.stdin.close()))
        return p.pid

    def test_boot_y_vivo_del_pid_del_nombre_de_cada_archivo_leido(self):
        pid = self.vivo()
        carpeta = self.carpeta({
            f"20261203T000000Z-{pid}.jsonl": "uno\n", "20261204T000000Z-999999999.jsonl": "dos\n",
            "20261202T000000Z-x1.jsonl": "tres\n", "20261201T000000Z-.jsonl": "cuatro\n"})
        salida = self.correr(carpeta)
        self.assertEqual([x for x in salida if x.startswith("vivo ")], [f"vivo {pid}"])
        boot = Path("/proc/sys/kernel/random/boot_id").read_text().strip()
        self.assertIn(f"boot {boot}", salida)

    def test_primera_lectura_sin_args_dice_vivo_de_un_archivo_con_pid_vivo(self):
        pid = self.vivo()
        n = f"20261203T000000Z-{pid}.jsonl"
        salida = self.correr(self.carpeta({n: '{"event": "start"}\n'}))
        self.assertEqual([x for x in salida if x.startswith(("vivo", "file"))], [f"vivo {pid}", f"file {n} 19 0"])

    def test_vivo_por_cada_forma_de_lanzar_gvc_y_no_un_pid_reutilizado(self):
        formas = (
            (("/usr/bin/python3", "-m", "gdev", "run"), True),  # los lanzadores `gvc` y `gdev`
            (("python3", "-m", "gdev"), True),  # desde el repo
            (("/opt/v/bin/python3.12", "-u", "-m", "gdev"), True),
            (("python3", "-mgdev"), True),
            (("/opt/u/bin/gvc",), True),
            (("vim", "gvc.md"), False),
            (("grep", "-r", "gdev", "."), False),
            (("python3", "-m", "gdevx"), False),
            (("python3", "-m", "-n", "gdev"), False),  # las opciones no se interpretan
        )
        for argv, dice in formas:
            pid = self.vivo(*argv)
            n = f"20261203T000000Z-{pid}.jsonl"
            salida = self.correr(self.carpeta({n: "uno\n"}))
            self.assertEqual([x for x in salida if x.startswith("vivo")], [f"vivo {pid}"] if dice else [], argv)

    def test_sin_carpeta_o_sin_archivos_no_dice_nada_de_archivos(self):
        with tempfile.TemporaryDirectory() as raiz:
            self.assertEqual([x for x in self.correr(Path(raiz, "no-existe")) if x.startswith(("file", "L", "fin"))], [])
            self.assertEqual([x for x in self.correr(Path(raiz)) if x.startswith(("file", "L", "fin"))], [])

    def test_primera_vez_los_dos_mas_recientes_por_nombre(self):
        carpeta = self.carpeta({
            "20261201T000000Z-90000001.jsonl": "viejo\n", "20261202T000000Z-90000002.jsonl": "uno\ndos\n",
            "20261203T000000Z-90000003.jsonl": "tres\ncuatro\n", "otro.txt": "no\n",
        })
        salida = [x for x in self.correr(carpeta) if not x.startswith("boot")]
        self.assertEqual(salida, [
            "file 20261202T000000Z-90000002.jsonl 8 0", "L uno", "L dos", "", "fin 1",
            "file 20261203T000000Z-90000003.jsonl 12 0", "L tres", "L cuatro", "", "fin 1"])

    def test_incremental_desde_el_desplazamiento(self):
        carpeta = self.carpeta({"20261203T000000Z-90000003.jsonl": "tres\ncuatro\n"})
        n = "20261203T000000Z-90000003.jsonl"
        self.assertEqual([x for x in self.correr(carpeta, f"f:{n}:5") if x != "" and not x.startswith("boot")],
                         [f"file {n} 12 5", "L cuatro", "fin 1"])
        # Sin nada nuevo: el desplazamiento es el tamaño.
        self.assertEqual([x for x in self.correr(carpeta, f"f:{n}:12") if x != "" and not x.startswith("boot")], [f"file {n} 12 12", "fin 1"])

    def test_encogio_o_desplazamiento_raro_empieza_de_nuevo(self):
        n = "20261203T000000Z-90000003.jsonl"
        carpeta = self.carpeta({n: "tres\n"})
        for raro in ("999", "abc", "-4", ""):
            salida = [x for x in self.correr(carpeta, f"f:{n}:{raro}") if x != "" and not x.startswith("boot")]
            self.assertEqual(salida, [f"file {n} 5 0", "L tres", "fin 1"], raro)

    def test_linea_cortada_al_final_se_marca_con_fin_0(self):
        n = "20261203T000000Z-90000003.jsonl"
        carpeta = self.carpeta({n: "tres\ncuat"})
        self.assertEqual([x for x in self.correr(carpeta) if x != "" and not x.startswith("boot")],
                         [f"file {n} 9 0", "L tres", "L cuat", "fin 0"])

    def test_archivo_vacio(self):
        n = "20261203T000000Z-90000003.jsonl"
        self.assertEqual([x for x in self.correr(self.carpeta({n: ""})) if x != "" and not x.startswith("boot")], [f"file {n} 0 0", "fin 1"])

    def test_topes_de_la_primera_vez_4_mib_el_reciente_y_64_kib_el_anterior(self):
        linea = b"x" * 1023 + b"\n"
        carpeta = self.carpeta({"20261201T000000Z-90000001.jsonl": linea * 200, "20261202T000000Z-90000002.jsonl": linea * 5000})
        salida = self.correr(carpeta)
        cab = [x for x in salida if x.startswith("file ")]
        self.assertEqual(cab, [f"file 20261201T000000Z-90000001.jsonl {200 * 1024} {200 * 1024 - 65536}",
                               f"file 20261202T000000Z-90000002.jsonl {5000 * 1024} {5000 * 1024 - 4194304}"])
        self.assertEqual(sum(1 for x in salida if x.startswith("L ")), 64 + 4096)

    def test_lectura_parcial_antepone_las_lineas_que_no_son_sample_de_lo_saltado(self):
        n = "20261203T000000Z-90000003.jsonl"
        sample = b'{"event": "sample", "ts": "2026-12-19T10:00:05Z", "pad": "' + b"y" * 900 + b'"}\n'
        texto = (b'{"event": "start", "ts": "2026-12-19T10:00:00Z", "model": "m"}\n' + sample * 100
                 + b'{"event":"sample","ts":"2026-12-19T10:00:06Z"}\n' + b'{"event": "cut", "ts": "2026-12-19T10:01:00Z"}\n'
                 + sample * 100 + b'{"event": "end", "ts": "2026-12-19T10:02:00Z"}\n')
        grande = texto + sample * 4600
        salida = self.correr(self.carpeta({n: grande}))
        o = len(grande) - 4194304
        self.assertIn(f"file {n} {len(grande)} {o}", salida)
        cabeza = [x for x in salida if x.startswith("H ")]
        self.assertEqual(len([x for x in cabeza if '"start"' in x]), 1)
        self.assertTrue(any('"cut"' in x for x in cabeza))
        self.assertTrue(any('"end"' in x for x in cabeza))
        self.assertFalse(any("sample" in x for x in cabeza))

    def test_lectura_parcial_trae_entera_la_linea_start_que_cruza_el_corte(self):
        n = "20261203T000000Z-90000003.jsonl"
        sample = b'{"event": "sample", "ts": "2026-12-19T10:00:05Z", "pad": "' + b"y" * 900 + b'"}\n'
        inicio = b'{"event": "start", "ts": "2026-12-19T10:00:00Z", "model": "m", "pad": "' + b"z" * 900 + b'"}\n'
        relleno = sample * 300
        # El corte (tamaño - 4 MiB) cae a la mitad de la línea `start`.
        cola = b"x" * (4194304 - len(inicio) // 2 - 1) + b"\n"
        grande = relleno + inicio + cola
        salida = self.correr(self.carpeta({n: grande}))
        o = len(grande) - 4194304
        self.assertTrue(len(relleno) < o < len(relleno) + len(inicio))
        self.assertIn(f"file {n} {len(grande)} {o}", salida)
        self.assertEqual([x for x in salida if x.startswith("H ")], ["H " + inicio.decode().rstrip("\n")])

    def test_incremental_tambien_tiene_tope(self):
        n = "20261203T000000Z-90000003.jsonl"
        carpeta = self.carpeta({n: b"y" * 5_000_000 + b"\n"})
        self.assertEqual([x for x in self.correr(carpeta, f"f:{n}:10") if x.startswith("file ")], [f"file {n} 5000001 {5000001 - 4194304}"])

    def test_la_carpeta_sale_de_xdg_si_es_absoluta_y_si_no_de_home(self):
        with tempfile.TemporaryDirectory() as raiz:
            watch = Path(raiz, "galivelop-code", "watch")
            watch.mkdir(parents=True)
            (watch / "a.jsonl").write_text("uno\n")
            base = {k: v for k, v in os.environ.items() if k != "GVC_STATE_HOME"}
            def sh(env):
                r = subprocess.run(["sh", "-c", guion(), "sh"], capture_output=True, text=True, timeout=10, env=env)
                return [x for x in r.stdout.splitlines() if x.startswith("file ")]
            self.assertEqual(sh({**base, "XDG_STATE_HOME": raiz}), ["file a.jsonl 4 0"])
            self.assertEqual(sh({**base, "XDG_STATE_HOME": "relativa", "HOME": raiz + "/h"}), [])
            home = Path(raiz, "h", ".local", "state", "galivelop-code", "watch")
            home.mkdir(parents=True)
            (home / "b.jsonl").write_text("dos\n")
            self.assertEqual(sh({**base, "XDG_STATE_HOME": "relativa", "HOME": raiz + "/h"}), ["file b.jsonl 4 0"])


if __name__ == "__main__":
    unittest.main()
