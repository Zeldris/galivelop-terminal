"""T81: `LEER_MAQUINA` de `mod/hooks/register.tsx`, ejecutado con `sh`. Solo en Linux."""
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
    bloque = fuente[fuente.index("const LEER_MAQUINA = "):]
    bloque = bloque[:bloque.index("\n\n")]
    return "".join(re.findall(r"'((?:[^'\\]|\\.)*)'", bloque))


def lineas(texto):
    r = subprocess.run(["sh", "-c", texto], capture_output=True, text=True, timeout=10)
    assert r.returncode == 0, r.stderr
    assert r.stderr == "", r.stderr
    return r.stdout.splitlines()


@unittest.skipUnless(sys.platform.startswith("linux"), "LEER_MAQUINA solo lee en Linux")
class LeerMaquina(unittest.TestCase):
    def test_contra_la_maquina_real(self):
        forma = re.compile(
            r"mem (MemTotal|MemAvailable|SwapTotal|SwapFree) \d+"
            r"|(home|tmp) .+\s\d+\s+\d+\s+-?\d+\s+\d+%\s.*"
            r"|bat \d+ .*|gpu \d+ (\d+|-) (\d+|-)|red|iface \S+|dev \s*[^:\s]+:.*")
        salida = lineas(guion())
        for linea in salida:
            self.assertRegex(linea, "^(?:" + forma.pattern + ")$")
        for dato in ("mem MemTotal ", "mem MemAvailable ", "tmp "):
            self.assertTrue(any(x.startswith(dato) for x in salida), dato)

    def falsa(self, archivos):
        """El guion con `/sys/class` en una carpeta de mentira: solo las líneas `bat` y `gpu`."""
        with tempfile.TemporaryDirectory() as raiz:
            for ruta, texto in archivos.items():
                destino = Path(raiz, ruta)
                destino.parent.mkdir(parents=True, exist_ok=True)
                destino.write_text(texto)
            salida = lineas(guion().replace("/sys/class", raiz))
        return [x for x in salida if x.startswith(("bat ", "gpu "))]

    def bateria(self, n, **datos):
        return {f"power_supply/{n}/{k}": v for k, v in datos.items()}

    def gpu(self, n, **datos):
        return {f"drm/card{n}/device/{k}": v for k, v in datos.items()}

    def test_red_solo_interfaces_reales_y_activas(self):
        archivos = {"net/lo/operstate": "unknown\n"}
        for n, datos in {
            "eth_up": {"device/x": "", "operstate": "up\n"},
            "eth_down": {"device/x": "", "operstate": "down\n"},
            "unk_con": {"device/x": "", "operstate": "unknown\n", "carrier": "1\n"},
            "unk_sin": {"device/x": "", "operstate": "unknown\n", "carrier": "0\n"},
            "virtual": {"operstate": "up\n"},
        }.items():
            archivos.update({f"net/{n}/{k}": v for k, v in datos.items()})
        with tempfile.TemporaryDirectory() as raiz:
            for ruta, texto in archivos.items():
                destino = Path(raiz, ruta)
                destino.parent.mkdir(parents=True, exist_ok=True)
                destino.write_text(texto)
            salida = lineas(guion().replace("/sys/class", raiz))
        self.assertEqual(sorted(x for x in salida if x.startswith("iface ")), ["iface eth_up", "iface unk_con"])
        self.assertIn("red", salida)

    def test_fuera_de_linux_no_escribe_nada(self):
        with tempfile.TemporaryDirectory() as raiz:
            falso = Path(raiz, "uname")
            falso.write_text("#!/bin/sh\necho Darwin\n")
            falso.chmod(0o755)
            r = subprocess.run(["sh", "-c", guion()], capture_output=True, text=True, timeout=10,
                               env={**os.environ, "PATH": f"{raiz}:{os.environ['PATH']}"})
        self.assertEqual((r.returncode, r.stdout, r.stderr), (0, "", ""))

    def test_archivo_que_falta_no_hereda_el_anterior(self):
        archivos = {
            **self.bateria("a", type="Battery\n", capacity="40\n", status="Charging\n"),
            **self.bateria("b", type="Battery\n", capacity="50\n"),
            **self.bateria("c", type="Battery\n"),
            **self.bateria("d", capacity="60\n"),
            **self.gpu(0, mem_info_vram_total="10\n", mem_info_vram_used="5\n", gpu_busy_percent="7\n"),
            **self.gpu(1, mem_info_vram_total="20\n"),
            **self.gpu(2, gpu_busy_percent="9\n"),
        }
        self.assertEqual(self.falsa(archivos), ["bat 40 Charging", "bat 50 ", "gpu 10 5 7", "gpu 20 - -"])

    def test_el_ambito_no_se_arrastra(self):
        archivos = {
            **self.bateria("a", type="Battery\n", scope="Device\n", capacity="1\n"),
            **self.bateria("b", type="Battery\n", capacity="50\n", status="Full\n"),
        }
        self.assertEqual(self.falsa(archivos), ["bat 50 Full"])

    def test_archivo_vacio(self):
        archivos = {
            **self.bateria("a", type="Battery\n", capacity=""),
            **self.gpu(0, mem_info_vram_total=""),
            **self.gpu(1, mem_info_vram_total="20\n", mem_info_vram_used="", gpu_busy_percent="3\n"),
        }
        self.assertEqual(self.falsa(archivos), ["gpu 20 - 3"])

    def test_sin_salto_final_y_varias_lineas(self):
        archivos = {
            **self.bateria("a", type="Battery", capacity="40", status="Not charging"),
            **self.gpu(0, mem_info_vram_total="10\n11\n", mem_info_vram_used="5", gpu_busy_percent="7\n8\n"),
        }
        self.assertEqual(self.falsa(archivos), ["bat 40 Not charging", "gpu 10 5 7"])


if __name__ == "__main__":
    unittest.main()
