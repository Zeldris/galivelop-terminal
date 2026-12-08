"""Tests de limpiar.py.

Casos límite:
- installer/target por encima del umbral se vacía; por debajo (o justo en él) no se toca;
- installer/target con el cerrojo de cargo tomado (flock en otro descriptor) no se toca y se dice;
- installer/target se aparta con un rename a target.borrando-<pid> antes de borrarlo; si cargo toma el cerrojo justo
  entonces se devuelve, y si el rename falla se avisa y no se borra; un target que es enlace simbólico no se sigue;
- una copia target.borrando-<pid> de un proceso muerto (o con pid no numérico) se borra; la de un proceso vivo no;
- raiz_principal desde un worktree da la raíz del repo principal; sin git, o si allí no está scripts/limpiar.py
  (submódulo, repo bare), da la misma raíz;
- los hard links cuentan una vez; los archivos de los tests no son comprimibles y pasan el umbral por varios bloques;
- la ruta del script en ExecStart= se cita (espacios, `%`);
- /tmp/gw-* viejo se borra y reciente no; uno viejo con un archivo reciente dentro tampoco (cuenta el contenido);
- /tmp/gw-* de otro usuario no se toca; una FIFO vieja se borra sin abrirla; un enlace simbólico no se sigue;
- scratchpads de más de 7 días se borran (hijos de s/ y carpetas de sesión dentro de cada proyecto), los recientes
  no; la carpeta del proyecto y los archivos sueltos de claude-<uid>/ nunca;
- solo es proyecto una hija de claude-<uid>/ que empieza por `-`: bundled-skills/ y bash-edit-diff/ viejas no se tocan;
- claude-<uid>/ (o s/, o un proyecto) que pueden escribir otros no se recorre y se avisa;
- --simular no borra nada pero dice lo mismo, y pide el prune de worktrees con --dry-run;
- un error de permisos se avisa y no para el resto;
- instalar escribe las dos unidades y corre daemon-reload y enable --now; desinstalar corre disable --now, las quita y
  daemon-reload; repetir cualquiera de los dos no falla;
- sin systemctl, instalar y desinstalar salen en 1 diciendo que no hay systemd, sin escribir nada;
- un argumento desconocido es un error de uso (2).
Nada toca el /tmp real, ~/.config ni el systemctl de la máquina.
"""

import contextlib
import fcntl
import io
import os
import subprocess
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import limpiar  # noqa: E402

AHORA = 2_000_000_000.0
DIA = 86400
GRANDE = 64 * 1024  # varios bloques por encima del umbral de 1000 de los tests, aunque el sistema de archivos agrupe


def escribir(ruta, tamano=10, edad=0.0):
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    with open(ruta, "wb") as fh:
        fh.write(os.urandom(tamano))  # no comprimible: en ZFS o con compresión ocupa bloques de verdad
    envejecer(ruta, edad)


def envejecer(ruta, edad):
    os.utime(ruta, (AHORA - edad, AHORA - edad), follow_symlinks=False)


def envejecer_arbol(ruta, edad):
    """Pone la misma edad a la carpeta y a todo su contenido (de abajo arriba)."""
    for raiz, dirs, archivos in os.walk(ruta, topdown=False):
        for nombre in archivos + dirs:
            envejecer(os.path.join(raiz, nombre), edad)
    envejecer(ruta, edad)


class OrdenesFalsas:
    """Apunta las órdenes y devuelve éxito; `faltan` simula que no está el programa."""

    def __init__(self, salida=""):
        self.ordenes = []
        self.salida = salida

    def __call__(self, orden):
        self.ordenes.append(list(orden))
        return subprocess.CompletedProcess(orden, 0, self.salida, "")


class Base(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.base = tmp.name
        self.raiz = os.path.join(self.base, "repo")
        self.tmp = os.path.join(self.base, "tmp")
        os.makedirs(self.raiz)
        os.makedirs(self.tmp)
        self.uid = os.getuid()
        self.ordenes = OrdenesFalsas()

    def limpiar(self, simular=False, umbral=1000, uid=None):
        salida = io.StringIO()
        limpiar.limpiar(self.raiz, self.tmp, self.uid if uid is None else uid, AHORA, self.ordenes,
                        simular=simular, salida=salida, umbral_target=umbral)
        return salida.getvalue()


class Target(Base):
    def setUp(self):
        super().setUp()
        self.target = os.path.join(self.raiz, "installer", "target")
        os.makedirs(os.path.join(self.target, "debug"))

    def test_por_encima_del_umbral_se_vacia(self):
        escribir(os.path.join(self.target, "debug", "grande"), GRANDE)
        texto = self.limpiar()
        self.assertFalse(os.path.exists(os.path.join(self.target, "debug", "grande")))
        self.assertIn("installer/target", texto)
        self.assertIn("Total", texto)

    def test_por_debajo_del_umbral_no_se_toca(self):
        escribir(os.path.join(self.target, "debug", "chico"), 500)
        texto = self.limpiar(umbral=1 << 20)
        self.assertTrue(os.path.exists(os.path.join(self.target, "debug", "chico")))
        self.assertNotIn("installer/target", texto)

    def test_con_el_cerrojo_tomado_no_se_toca(self):
        escribir(os.path.join(self.target, "debug", "grande"), GRANDE)
        cerrojo = os.path.join(self.target, "debug", ".cargo-lock")
        escribir(cerrojo, 0)
        fd = os.open(cerrojo, os.O_RDWR)
        self.addCleanup(os.close, fd)
        fcntl.flock(fd, fcntl.LOCK_EX)
        texto = self.limpiar()
        self.assertTrue(os.path.exists(os.path.join(self.target, "debug", "grande")))
        self.assertIn("cargo", texto)
        self.assertIn("no se toca", texto)

    def test_con_el_cerrojo_libre_se_vacia(self):
        escribir(os.path.join(self.target, "debug", "grande"), GRANDE)
        escribir(os.path.join(self.target, "release", ".cargo-lock"), 0)
        self.limpiar()
        self.assertFalse(os.path.exists(os.path.join(self.target, "debug", "grande")))

    def test_se_aparta_con_un_rename_antes_de_borrar(self):
        escribir(os.path.join(self.target, "debug", "grande"), GRANDE)
        visto = []
        original = limpiar.Limpieza.borrar

        def espiar(limpieza, ruta, nombre=None):
            visto.append((ruta, os.path.lexists(self.target)))
            return original(limpieza, ruta, nombre)

        limpiar.Limpieza.borrar = espiar
        self.addCleanup(setattr, limpiar.Limpieza, "borrar", original)
        self.limpiar()
        copia = os.path.join(self.raiz, "installer", f"target.borrando-{os.getpid()}")
        self.assertEqual(visto, [(copia, False)], "se borró installer/target en su sitio, sin apartarlo")
        self.assertFalse(os.path.lexists(copia))

    def test_cerrojo_tomado_tras_el_rename_se_devuelve(self):
        escribir(os.path.join(self.target, "debug", "grande"), GRANDE)
        cerrojo = os.path.join(self.target, "debug", ".cargo-lock")
        escribir(cerrojo, 0)
        original = os.rename
        fds = []

        def renombrar(origen, destino):
            if not fds:  # cargo toma el cerrojo justo en el hueco entre la comprobación y el rename
                fd = os.open(cerrojo, os.O_RDWR)
                fcntl.flock(fd, fcntl.LOCK_EX)
                fds.append(fd)
                self.addCleanup(os.close, fd)
            return original(origen, destino)

        limpiar.os.rename = renombrar
        self.addCleanup(setattr, limpiar.os, "rename", original)
        texto = self.limpiar()
        self.assertTrue(os.path.exists(os.path.join(self.target, "debug", "grande")))
        self.assertIn("se devuelve y no se toca", texto)

    def test_si_no_se_puede_apartar_avisa_y_no_borra(self):
        escribir(os.path.join(self.target, "debug", "grande"), GRANDE)
        original = os.rename

        def falla(origen, destino):
            raise PermissionError(13, "Permission denied")

        limpiar.os.rename = falla
        self.addCleanup(setattr, limpiar.os, "rename", original)
        texto = self.limpiar()
        self.assertTrue(os.path.exists(os.path.join(self.target, "debug", "grande")))
        self.assertIn("no se puede apartar", texto)
        self.assertIn("Permission denied", texto)

    def pid_muerto(self):
        hijo = subprocess.Popen([sys.executable, "-c", "pass"])
        hijo.wait()
        return hijo.pid

    def test_copia_de_un_proceso_vivo_no_se_borra(self):
        viva = os.path.join(self.raiz, "installer", f"target.borrando-{os.getpid()}")
        escribir(os.path.join(viva, "debug", "x"), 10)
        texto = self.limpiar(umbral=1 << 30)
        self.assertTrue(os.path.lexists(viva), "se borró la copia de un proceso que sigue vivo")
        self.assertNotIn("target.borrando", texto)

    def test_copia_con_pid_no_numerico_se_borra(self):
        rara = os.path.join(self.raiz, "installer", "target.borrando-abc")
        escribir(os.path.join(rara, "debug", "x"), 10)
        texto = self.limpiar(umbral=1 << 30)
        self.assertFalse(os.path.lexists(rara))
        self.assertIn("installer/target.borrando-abc", texto)

    def test_copia_huerfana_se_borra(self):
        muerto = self.pid_muerto()
        huerfana = os.path.join(self.raiz, "installer", f"target.borrando-{muerto}")
        escribir(os.path.join(huerfana, "debug", "x"), 10)
        escribir(os.path.join(self.target, "debug", "chico"), 10)
        texto = self.limpiar(umbral=1 << 20)
        self.assertFalse(os.path.lexists(huerfana))
        self.assertIn(f"installer/target.borrando-{muerto}", texto)
        self.assertTrue(os.path.exists(os.path.join(self.target, "debug", "chico")))

    def test_target_enlace_simbolico_no_se_sigue(self):
        fuera = os.path.join(self.base, "fuera")
        escribir(os.path.join(fuera, "debug", "grande"), GRANDE)
        os.rmdir(os.path.join(self.target, "debug"))
        os.rmdir(self.target)
        os.symlink(fuera, self.target)
        self.limpiar()
        self.assertTrue(os.path.exists(os.path.join(fuera, "debug", "grande")))
        self.assertTrue(os.path.islink(self.target))

    def test_simular_no_lo_vacia(self):
        escribir(os.path.join(self.target, "debug", "grande"), GRANDE)
        texto = self.limpiar(simular=True)
        self.assertTrue(os.path.exists(os.path.join(self.target, "debug", "grande")))
        self.assertIn("installer/target", texto)
        self.assertIn("se borraría", texto)


class TmpGw(Base):
    def test_viejo_se_borra_y_reciente_no(self):
        viejo = os.path.join(self.tmp, "gw-viejo")
        reciente = os.path.join(self.tmp, "gw-reciente")
        escribir(os.path.join(viejo, "a"), 10)
        envejecer_arbol(viejo, 2 * DIA)
        escribir(os.path.join(reciente, "a"), 10)
        envejecer_arbol(reciente, DIA / 2)
        texto = self.limpiar()
        self.assertFalse(os.path.exists(viejo))
        self.assertTrue(os.path.exists(reciente))
        self.assertIn("gw-viejo", texto)
        self.assertNotIn("gw-reciente", texto)

    def test_viejo_con_un_archivo_reciente_dentro_no_se_borra(self):
        carpeta = os.path.join(self.tmp, "gw-mixto")
        escribir(os.path.join(carpeta, "sub", "viejo"), 10)
        escribir(os.path.join(carpeta, "sub", "nuevo"), 10)
        envejecer_arbol(carpeta, 3 * DIA)
        envejecer(os.path.join(carpeta, "sub", "nuevo"), 60)
        self.limpiar()
        self.assertTrue(os.path.exists(os.path.join(carpeta, "sub", "viejo")))

    def test_archivo_suelto_viejo_se_borra(self):
        archivo = os.path.join(self.tmp, "gw-archivo")
        escribir(archivo, 10, edad=2 * DIA)
        self.limpiar()
        self.assertFalse(os.path.exists(archivo))

    def test_fifo_vieja_se_borra_sin_abrirla(self):
        fifo = os.path.join(self.tmp, "gw-fifo")
        os.mkfifo(fifo)
        envejecer(fifo, 2 * DIA)
        self.limpiar()  # si la abriera, se quedaría colgado
        self.assertFalse(os.path.lexists(fifo))

    def test_de_otro_usuario_no_se_toca(self):
        archivo = os.path.join(self.tmp, "gw-ajeno")
        escribir(archivo, 10, edad=2 * DIA)
        self.limpiar(uid=self.uid + 12345)
        self.assertTrue(os.path.exists(archivo))

    def test_no_sigue_enlaces(self):
        fuera = os.path.join(self.base, "fuera")
        escribir(os.path.join(fuera, "importante"), 10)
        carpeta = os.path.join(self.tmp, "gw-enlace")
        os.makedirs(carpeta)
        os.symlink(fuera, os.path.join(carpeta, "enlace"))
        envejecer(os.path.join(carpeta, "enlace"), 2 * DIA)
        envejecer(carpeta, 2 * DIA)
        self.limpiar()
        self.assertFalse(os.path.lexists(carpeta))
        self.assertTrue(os.path.exists(os.path.join(fuera, "importante")))

    def test_otros_nombres_no_se_tocan(self):
        archivo = os.path.join(self.tmp, "otro-gw")
        escribir(archivo, 10, edad=30 * DIA)
        self.limpiar()
        self.assertTrue(os.path.exists(archivo))

    def test_simular_no_borra(self):
        viejo = os.path.join(self.tmp, "gw-viejo")
        escribir(viejo, 10, edad=2 * DIA)
        texto = self.limpiar(simular=True)
        self.assertTrue(os.path.exists(viejo))
        self.assertIn("gw-viejo", texto)
        self.assertIn("se liberaría", texto)

    @unittest.skipIf(os.getuid() == 0, "root borra sin permisos")
    def test_error_de_permisos_avisa_y_sigue(self):
        bloqueada = os.path.join(self.tmp, "gw-a-bloqueada")
        escribir(os.path.join(bloqueada, "dentro", "a"), 10)
        envejecer_arbol(bloqueada, 2 * DIA)
        os.chmod(os.path.join(bloqueada, "dentro"), 0o500)
        self.addCleanup(os.chmod, os.path.join(bloqueada, "dentro"), 0o700)
        otro = os.path.join(self.tmp, "gw-b-otro")
        escribir(otro, 10, edad=2 * DIA)
        texto = self.limpiar()
        self.assertIn("aviso", texto)
        self.assertFalse(os.path.exists(otro))


class Scratchpads(Base):
    def setUp(self):
        super().setUp()
        self.addCleanup(os.umask, os.umask(0o022))
        self.claude = os.path.join(self.tmp, f"claude-{self.uid}")

    def test_solo_entra_en_carpetas_de_proyecto(self):
        skills = os.path.join(self.claude, "bundled-skills", "2.1.336")
        diff = os.path.join(self.claude, "bash-edit-diff", "x")
        sesion = os.path.join(self.claude, "-home-x", "sesion-vieja")
        for carpeta in (skills, diff, sesion):
            escribir(os.path.join(carpeta, "a"), 10)
            envejecer_arbol(carpeta, 30 * DIA)
        self.limpiar()
        self.assertTrue(os.path.exists(os.path.join(skills, "a")))
        self.assertTrue(os.path.exists(os.path.join(diff, "a")))
        self.assertFalse(os.path.exists(sesion))

    def test_no_entra_si_la_pueden_escribir_otros(self):
        s_viejo = os.path.join(self.claude, "s", "111")
        sesion = os.path.join(self.claude, "-home-x", "sesion-vieja")
        for carpeta in (s_viejo, sesion):
            escribir(os.path.join(carpeta, "a"), 10)
            envejecer_arbol(carpeta, 30 * DIA)
        os.chmod(self.claude, 0o777)
        texto = self.limpiar()
        self.assertTrue(os.path.exists(s_viejo))
        self.assertTrue(os.path.exists(sesion))
        self.assertIn("aviso:", texto)
        self.assertIn("la pueden escribir otros", texto)

    def test_no_entra_en_un_proyecto_que_pueden_escribir_otros(self):
        proyecto = os.path.join(self.claude, "-home-x")
        sesion = os.path.join(proyecto, "sesion-vieja")
        escribir(os.path.join(sesion, "a"), 10)
        envejecer_arbol(sesion, 30 * DIA)
        os.chmod(proyecto, 0o757)
        texto = self.limpiar()
        self.assertTrue(os.path.exists(sesion))
        self.assertIn("la pueden escribir otros", texto)

    def test_s_enlace_simbolico_no_se_sigue(self):
        fuera = os.path.join(self.base, "fuera")
        escribir(os.path.join(fuera, "111", "a"), 10)
        envejecer_arbol(fuera, 30 * DIA)
        os.makedirs(self.claude)
        os.symlink(fuera, os.path.join(self.claude, "s"))
        self.limpiar()
        self.assertTrue(os.path.exists(os.path.join(fuera, "111", "a")))

    def test_proyecto_enlace_simbolico_no_se_sigue(self):
        fuera = os.path.join(self.base, "fuera")
        escribir(os.path.join(fuera, "sesion-vieja", "a"), 10)
        envejecer_arbol(fuera, 30 * DIA)
        os.makedirs(self.claude)
        os.symlink(fuera, os.path.join(self.claude, "-home-x"))
        self.limpiar()
        self.assertTrue(os.path.exists(os.path.join(fuera, "sesion-vieja", "a")))
        self.assertTrue(os.path.islink(os.path.join(self.claude, "-home-x")))

    def test_viejos_se_borran_y_recientes_no(self):
        s_viejo = os.path.join(self.claude, "s", "111")
        s_reciente = os.path.join(self.claude, "s", "222")
        proyecto = os.path.join(self.claude, "-home-x-proyecto")
        sesion_vieja = os.path.join(proyecto, "sesion-vieja")
        sesion_reciente = os.path.join(proyecto, "sesion-reciente")
        suelto = os.path.join(self.claude, "suelto.txt")
        for carpeta, edad in ((s_viejo, 8 * DIA), (s_reciente, 6 * DIA), (sesion_vieja, 8 * DIA),
                              (sesion_reciente, DIA)):
            escribir(os.path.join(carpeta, "a"), 10)
            envejecer_arbol(carpeta, edad)
        escribir(suelto, 10, edad=30 * DIA)
        envejecer(proyecto, 30 * DIA)
        texto = self.limpiar()
        self.assertFalse(os.path.exists(s_viejo))
        self.assertTrue(os.path.exists(s_reciente))
        self.assertFalse(os.path.exists(sesion_vieja))
        self.assertTrue(os.path.exists(sesion_reciente))
        self.assertTrue(os.path.exists(proyecto))
        self.assertTrue(os.path.exists(suelto))
        self.assertIn("111", texto)
        self.assertIn("sesion-vieja", texto)

    def test_proyecto_vacio_no_se_borra(self):
        proyecto = os.path.join(self.claude, "-home-x-vacio")
        os.makedirs(proyecto)
        envejecer(proyecto, 30 * DIA)
        self.limpiar()
        self.assertTrue(os.path.isdir(proyecto))

    def test_simular_no_borra(self):
        s_viejo = os.path.join(self.claude, "s", "111")
        escribir(os.path.join(s_viejo, "a"), 10)
        envejecer_arbol(s_viejo, 8 * DIA)
        texto = self.limpiar(simular=True)
        self.assertTrue(os.path.exists(s_viejo))
        self.assertIn("111", texto)


class Worktrees(Base):
    def test_prune(self):
        self.limpiar()
        self.assertIn(["git", "-C", self.raiz, "worktree", "prune", "--verbose"], self.ordenes.ordenes)

    def test_prune_simulado(self):
        self.limpiar(simular=True)
        self.assertIn(["git", "-C", self.raiz, "worktree", "prune", "--dry-run", "--verbose"], self.ordenes.ordenes)
        self.assertNotIn(["git", "-C", self.raiz, "worktree", "prune", "--verbose"], self.ordenes.ordenes)

    def test_dice_lo_que_quita(self):
        self.ordenes.salida = "Removing worktrees/viejo: gitdir file points to non-existent location\n"
        texto = self.limpiar()
        self.assertIn("worktrees/viejo", texto)


class GitReal(Base):
    def git(self, *args, cwd=None):
        return subprocess.run(["git", "-C", cwd or self.raiz, *args], check=True, capture_output=True, text=True)

    def repo(self):
        self.git("init", "-q")
        self.git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "--allow-empty", "-m", "x")
        otro = os.path.join(self.base, "otro")
        self.git("worktree", "add", "-q", otro)
        return otro

    def test_prune_quita_un_worktree_huerfano(self):
        otro = self.repo()
        import shutil
        shutil.rmtree(otro)
        self.assertIn("otro", self.git("worktree", "list").stdout)
        limpiar.limpiar(self.raiz, self.tmp, self.uid, AHORA, limpiar.correr, salida=io.StringIO())
        self.assertNotIn("otro", self.git("worktree", "list").stdout)

    def test_raiz_principal_desde_un_worktree(self):
        otro = self.repo()
        escribir(os.path.join(self.raiz, "scripts", "limpiar.py"), 0)
        self.assertEqual(os.path.realpath(limpiar.raiz_principal(otro, limpiar.correr)), os.path.realpath(self.raiz))

    def test_raiz_principal_sin_el_script_da_la_misma(self):
        otro = self.repo()  # como un submódulo o un repo bare: en <common-dir>/.. no está scripts/limpiar.py
        self.assertEqual(limpiar.raiz_principal(otro, limpiar.correr), otro)

    def test_raiz_principal_sin_git_da_la_misma(self):
        self.assertEqual(limpiar.raiz_principal(self.tmp, limpiar.correr), self.tmp)


class Tamano(Base):
    def test_hard_links_cuentan_una_vez(self):
        a = os.path.join(self.tmp, "c", "a")
        escribir(a, 10000)
        solo = limpiar.tamano(os.path.join(self.tmp, "c"))
        os.link(a, os.path.join(self.tmp, "c", "b"))
        self.assertEqual(limpiar.tamano(os.path.join(self.tmp, "c")), solo)
        self.assertEqual(solo, os.lstat(a).st_blocks * 512)


class Unidades(Base):
    def setUp(self):
        super().setUp()
        self.carpeta = os.path.join(self.base, "config", "systemd", "user")
        self.script = os.path.join(self.raiz, "scripts", "limpiar.py")

    def correr(self, funcion, hay=True):
        salida, errores = io.StringIO(), io.StringIO()
        with contextlib.redirect_stderr(errores):
            codigo = funcion(self.carpeta, self.script, self.ordenes, salida=salida,
                             buscar=lambda nombre: f"/usr/bin/{nombre}" if hay else None)
        return codigo, salida.getvalue() + errores.getvalue()

    def test_instalar_escribe_las_unidades_y_las_activa(self):
        codigo, _ = self.correr(limpiar.instalar)
        self.assertEqual(codigo, 0)
        with open(os.path.join(self.carpeta, "gvterm-limpiar.service"), encoding="utf-8") as fh:
            servicio = fh.read()
        with open(os.path.join(self.carpeta, "gvterm-limpiar.timer"), encoding="utf-8") as fh:
            timer = fh.read()
        self.assertIn("Type=oneshot", servicio)
        self.assertIn(f'ExecStart=/usr/bin/env python3 "{self.script}"', servicio)
        self.assertIn("Nice=19", servicio)
        self.assertIn("IOSchedulingClass=idle", servicio)
        self.assertIn("Description=", servicio)
        self.assertIn("OnCalendar=daily", timer)
        self.assertIn("Persistent=true", timer)
        self.assertIn("WantedBy=timers.target", timer)
        self.assertEqual(self.ordenes.ordenes, [
            ["systemctl", "--user", "daemon-reload"],
            ["systemctl", "--user", "enable", "--now", "gvterm-limpiar.timer"],
        ])

    def test_ruta_con_espacio_y_porcentaje_se_cita(self):
        self.script = os.path.join(self.base, "mi repo", "100%", 'a"b$', "limpiar.py")
        self.assertEqual(self.correr(limpiar.instalar)[0], 0)
        with open(os.path.join(self.carpeta, "gvterm-limpiar.service"), encoding="utf-8") as fh:
            servicio = fh.read()
        citada = os.path.join(self.base, "mi repo", "100%%", 'a\\"b$$', "limpiar.py")
        self.assertIn(f'ExecStart=/usr/bin/env python3 "{citada}"\n', servicio)

    def test_instalar_dos_veces_no_falla(self):
        self.assertEqual(self.correr(limpiar.instalar)[0], 0)
        self.assertEqual(self.correr(limpiar.instalar)[0], 0)
        self.assertTrue(os.path.exists(os.path.join(self.carpeta, "gvterm-limpiar.timer")))

    def test_desinstalar_quita_las_unidades(self):
        self.correr(limpiar.instalar)
        self.ordenes.ordenes.clear()
        codigo, _ = self.correr(limpiar.desinstalar)
        self.assertEqual(codigo, 0)
        self.assertFalse(os.path.exists(os.path.join(self.carpeta, "gvterm-limpiar.service")))
        self.assertFalse(os.path.exists(os.path.join(self.carpeta, "gvterm-limpiar.timer")))
        self.assertEqual(self.ordenes.ordenes, [
            ["systemctl", "--user", "disable", "--now", "gvterm-limpiar.timer"],
            ["systemctl", "--user", "daemon-reload"],
        ])

    def test_desinstalar_sin_instalar_no_falla(self):
        def falla_disable(orden):
            self.ordenes.ordenes.append(list(orden))
            codigo = 1 if "disable" in orden else 0
            return subprocess.CompletedProcess(orden, codigo, "", "Unit gvterm-limpiar.timer does not exist")
        salida = io.StringIO()
        codigo = limpiar.desinstalar(self.carpeta, self.script, falla_disable, salida=salida,
                                     buscar=lambda nombre: "/usr/bin/systemctl")
        self.assertEqual(codigo, 0)
        self.assertEqual(limpiar.desinstalar(self.carpeta, self.script, falla_disable, salida=salida,
                                             buscar=lambda nombre: "/usr/bin/systemctl"), 0)

    def test_sin_systemctl_sale_en_1(self):
        for funcion in (limpiar.instalar, limpiar.desinstalar):
            codigo, texto = self.correr(funcion, hay=False)
            self.assertEqual(codigo, 1)
            self.assertIn("no hay systemd", texto)
        self.assertEqual(self.ordenes.ordenes, [])
        self.assertFalse(os.path.exists(self.carpeta))


class Uso(unittest.TestCase):
    def test_argumento_desconocido(self):
        errores = io.StringIO()
        with contextlib.redirect_stderr(errores), self.assertRaises(SystemExit) as fin:
            limpiar.main(["--nada"])
        self.assertEqual(fin.exception.code, 2)
        self.assertIn("--nada", errores.getvalue())

    def test_tamano_legible(self):
        self.assertEqual(limpiar.legible(512), "512 B")
        self.assertEqual(limpiar.legible(1536), "1.5 KB")
        self.assertEqual(limpiar.legible(5 * 1024 ** 3), "5.0 GB")


if __name__ == "__main__":
    unittest.main()
