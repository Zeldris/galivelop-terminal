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

    def test_boot_y_vivo_solo_de_pids_que_existen(self):
        salida = self.correr(self.carpeta({}), f"p:{os.getpid()}", "p:999999999", "p:x1", "p:")
        self.assertEqual([x for x in salida if x.startswith("vivo ")], [f"vivo {os.getpid()}"])
        boot = Path("/proc/sys/kernel/random/boot_id").read_text().strip()
        self.assertIn(f"boot {boot}", salida)

    def test_sin_carpeta_o_sin_archivos_no_dice_nada_de_archivos(self):
        with tempfile.TemporaryDirectory() as raiz:
            self.assertEqual([x for x in self.correr(Path(raiz, "no-existe")) if x.startswith(("file", "L", "fin"))], [])
            self.assertEqual([x for x in self.correr(Path(raiz)) if x.startswith(("file", "L", "fin"))], [])

    def test_primera_vez_los_dos_mas_recientes_por_nombre(self):
        carpeta = self.carpeta({
            "20261201T000000Z-1.jsonl": "viejo\n", "20261202T000000Z-2.jsonl": "uno\ndos\n",
            "20261203T000000Z-3.jsonl": "tres\ncuatro\n", "otro.txt": "no\n",
        })
        salida = [x for x in self.correr(carpeta) if not x.startswith("boot")]
        self.assertEqual(salida, [
            "file 20261202T000000Z-2.jsonl 8 0", "L uno", "L dos", "", "fin 1",
            "file 20261203T000000Z-3.jsonl 12 0", "L tres", "L cuatro", "", "fin 1"])

    def test_incremental_desde_el_desplazamiento(self):
        carpeta = self.carpeta({"20261203T000000Z-3.jsonl": "tres\ncuatro\n"})
        n = "20261203T000000Z-3.jsonl"
        self.assertEqual([x for x in self.correr(carpeta, f"f:{n}:5") if x != "" and not x.startswith("boot")],
                         [f"file {n} 12 5", "L cuatro", "fin 1"])
        # Sin nada nuevo: el desplazamiento es el tamaño.
        self.assertEqual([x for x in self.correr(carpeta, f"f:{n}:12") if x != "" and not x.startswith("boot")], [f"file {n} 12 12", "fin 1"])

    def test_encogio_o_desplazamiento_raro_empieza_de_nuevo(self):
        n = "20261203T000000Z-3.jsonl"
        carpeta = self.carpeta({n: "tres\n"})
        for raro in ("999", "abc", "-4", ""):
            salida = [x for x in self.correr(carpeta, f"f:{n}:{raro}") if x != "" and not x.startswith("boot")]
            self.assertEqual(salida, [f"file {n} 5 0", "L tres", "fin 1"], raro)

    def test_linea_cortada_al_final_se_marca_con_fin_0(self):
        n = "20261203T000000Z-3.jsonl"
        carpeta = self.carpeta({n: "tres\ncuat"})
        self.assertEqual([x for x in self.correr(carpeta) if x != "" and not x.startswith("boot")],
                         [f"file {n} 9 0", "L tres", "L cuat", "fin 0"])

    def test_archivo_vacio(self):
        n = "20261203T000000Z-3.jsonl"
        self.assertEqual([x for x in self.correr(self.carpeta({n: ""})) if x != "" and not x.startswith("boot")], [f"file {n} 0 0", "fin 1"])

    def test_topes_de_la_primera_vez_4_mib_el_reciente_y_64_kib_el_anterior(self):
        linea = b"x" * 1023 + b"\n"
        carpeta = self.carpeta({"20261201T000000Z-1.jsonl": linea * 200, "20261202T000000Z-2.jsonl": linea * 5000})
        salida = self.correr(carpeta)
        cab = [x for x in salida if x.startswith("file ")]
        self.assertEqual(cab, [f"file 20261201T000000Z-1.jsonl {200 * 1024} {200 * 1024 - 65536}",
                               f"file 20261202T000000Z-2.jsonl {5000 * 1024} {5000 * 1024 - 4194304}"])
        self.assertEqual(sum(1 for x in salida if x.startswith("L ")), 64 + 4096)

    def test_incremental_tambien_tiene_tope(self):
        n = "20261203T000000Z-3.jsonl"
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
