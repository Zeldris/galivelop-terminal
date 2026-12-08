#!/usr/bin/env python3
"""Limpia lo que crece solo en el disco (T34).

Sin argumentos limpia e imprime una línea por cosa borrada y el total liberado; con `--simular` dice lo mismo sin
borrar nada. Limpia:
- `installer/target`, entero, si pasa de 4 GB y cargo no lo tiene cerrado (`.cargo-lock` tomado con flock); se
  renombra antes a `target.borrando-<pid>` para que un cargo que arranque después no pierda nada, y una copia
  `target.borrando-*` que dejó una ejecución anterior también se borra;
- `/tmp/gw-*` del usuario cuya modificación más reciente (contando su contenido) sea de más de un día;
- los worktrees huérfanos del repo (`git worktree prune`);
- los scratchpads de Claude de más de 7 días: cada hijo de `/tmp/claude-<uid>/s/` y cada carpeta de sesión dentro de
  `/tmp/claude-<uid>/<proyecto>/`, donde `<proyecto>` empieza por `-` (ruta codificada); `bundled-skills/` y demás
  carpetas de Claude no se tocan. No se entra en una de esas carpetas si no es del usuario o la pueden escribir otros.
Nunca sigue enlaces simbólicos ni abre las FIFOs. Lo que no se puede borrar se avisa y se sigue.

`instalar` y `desinstalar` ponen o quitan un temporizador diario de `systemd --user` que lo corre (con `Nice=` e IO
`idle`), apuntando al script del repo principal aunque se lance desde un worktree.
"""

import argparse
import fcntl
import os
import shutil
import stat
import subprocess
import sys
import time

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UMBRAL_TARGET = 4 * 1024 ** 3
EDAD_GW = 86400
EDAD_SCRATCHPAD = 7 * 86400
UNIDAD = "gvterm-limpiar"

SERVICIO = """[Unit]
Description=Limpieza del disco de galivelop-terminal

[Service]
Type=oneshot
Nice=19
IOSchedulingClass=idle
ExecStart=/usr/bin/env python3 {script}
"""

TIMER = """[Unit]
Description=Limpieza diaria del disco de galivelop-terminal

[Timer]
OnCalendar=daily
Persistent=true

[Install]
WantedBy=timers.target
"""


def legible(n):
    for unidad in ("B", "KB", "MB", "GB"):
        if n < 1024 or unidad == "GB":
            return f"{n} B" if unidad == "B" else f"{n:.1f} {unidad}"
        n /= 1024
    return f"{n:.1f} TB"


def recorrer(ruta, aviso):
    """Devuelve las lstat de la ruta y de todo su contenido, sin seguir enlaces."""
    try:
        datos = [os.lstat(ruta)]
    except OSError as error:
        aviso(f"no se puede leer {ruta}: {error.strerror}")
        return []
    if not stat.S_ISDIR(datos[0].st_mode):
        return datos
    for raiz, dirs, archivos in os.walk(ruta, onerror=lambda e: aviso(f"no se puede leer {e.filename}: {e.strerror}")):
        for nombre in dirs + archivos:
            try:
                datos.append(os.lstat(os.path.join(raiz, nombre)))
            except OSError:
                pass
    return datos


def tamano(ruta, aviso=lambda _: None):
    """Lo que ocupa en disco: bloques reales de los archivos y cada hard link una sola vez (a diferencia de `du`, no
    suma los bloques de las propias carpetas)."""
    vistos = set()
    total = 0
    for d in recorrer(ruta, aviso):
        if stat.S_ISDIR(d.st_mode) or (d.st_dev, d.st_ino) in vistos:
            continue
        vistos.add((d.st_dev, d.st_ino))
        total += d.st_blocks * 512
    return total


def citar_systemd(ruta):
    """Una palabra de `ExecStart=` entre comillas: `\\` y `"` escapados, `%` como `%%` y `$` como `$$`."""
    texto = ruta.replace("\\", "\\\\").replace('"', '\\"').replace("%", "%%").replace("$", "$$")
    return f'"{texto}"'


def raiz_principal(raiz, ejecutar):
    """La raíz del repo principal (no la del worktree), o `raiz` si git no la da o si en `<common-dir>/..` no está
    `scripts/limpiar.py` (un submódulo, un repo bare con worktrees)."""
    try:
        hecho = ejecutar(["git", "-C", raiz, "rev-parse", "--path-format=absolute", "--git-common-dir"])
    except OSError:
        return raiz
    comun = (hecho.stdout or "").strip()
    if hecho.returncode != 0 or not comun:
        return raiz
    principal = os.path.dirname(os.path.normpath(comun))
    if not os.path.isfile(os.path.join(principal, "scripts", "limpiar.py")):
        return raiz
    return principal


def proceso_vivo(pid):
    """Si el proceso `pid` sigue vivo. El script solo corre en Unix (usa `fcntl`), así que `os.kill(pid, 0)` es fiable:
    en Windows esa señal mataría el proceso, por eso no se usa allí ni hace falta."""
    try:
        os.kill(pid, 0)
    except ProcessLookupError:
        return False
    except PermissionError:
        return True
    except OSError:
        return False
    return True


def copia_huerfana(nombre):
    """Una `target.borrando-<pid>` es huérfana si su proceso ya no vive; con un pid no numérico, también."""
    pid = nombre[len("target.borrando-"):]
    return not (pid.isdigit() and int(pid) > 0 and proceso_vivo(int(pid)))


def mtime_reciente(ruta, aviso=lambda _: None):
    return max((d.st_mtime for d in recorrer(ruta, aviso)), default=None)


def cerrojo_tomado(target):
    for perfil in ("debug", "release"):
        cerrojo = os.path.join(target, perfil, ".cargo-lock")
        if not os.path.isfile(cerrojo):
            continue
        try:
            fd = os.open(cerrojo, os.O_RDONLY)
        except OSError:
            return True
        try:
            fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
            fcntl.flock(fd, fcntl.LOCK_UN)
        except OSError:
            return True
        finally:
            os.close(fd)
    return False


class Limpieza:
    def __init__(self, simular, salida):
        self.simular = simular
        self.salida = salida
        self.total = 0

    def aviso(self, texto):
        print(f"aviso: {texto}", file=self.salida)

    def borrar(self, ruta, nombre=None):
        antes = tamano(ruta, self.aviso)
        nombre = nombre or ruta
        if self.simular:
            print(f"se borraría {nombre} ({legible(antes)})", file=self.salida)
            self.total += antes
            return
        try:
            if os.path.isdir(ruta) and not os.path.islink(ruta):
                fallo = lambda _f, r, e: self.aviso(f"no se puede borrar {r}: {getattr(e, 'strerror', None) or e}")
                if sys.version_info >= (3, 12):
                    shutil.rmtree(ruta, onexc=fallo)
                else:
                    shutil.rmtree(ruta, onerror=lambda f, r, e: fallo(f, r, e[1]))
            else:
                os.unlink(ruta)
        except OSError as error:
            self.aviso(f"no se puede borrar {ruta}: {error.strerror}")
        queda = tamano(ruta) if os.path.lexists(ruta) else 0
        liberado = max(antes - queda, 0)
        self.total += liberado
        print(f"borrado {nombre} ({legible(liberado)})", file=self.salida)

    def es_vieja(self, ruta, ahora, edad):
        reciente = mtime_reciente(ruta, self.aviso)
        return reciente is not None and ahora - reciente > edad


def hijos(carpeta):
    try:
        return sorted(os.path.join(carpeta, n) for n in os.listdir(carpeta))
    except OSError:
        return []


def es_carpeta(ruta):
    try:
        return stat.S_ISDIR(os.lstat(ruta).st_mode)
    except OSError:
        return False


def segura(ruta, uid, aviso):
    """Una carpeta de nombre fijo en /tmp solo se recorre si es carpeta de verdad, del usuario y no la puede escribir
    nadie más."""
    try:
        datos = os.lstat(ruta)
    except OSError as error:
        aviso(f"no se puede leer {ruta}: {error.strerror}")
        return False
    if not stat.S_ISDIR(datos.st_mode):
        aviso(f"{ruta} no es una carpeta; no se entra")
        return False
    if datos.st_uid != uid:
        aviso(f"{ruta} es de otro usuario; no se entra")
        return False
    if datos.st_mode & 0o022:
        aviso(f"{ruta} la pueden escribir otros; no se entra")
        return False
    return True


def limpiar(raiz, tmp, uid, ahora, ejecutar, simular=False, salida=sys.stdout, umbral_target=UMBRAL_TARGET):
    limpieza = Limpieza(simular, salida)

    installer = os.path.join(raiz, "installer")
    for ruta in hijos(installer):
        nombre = os.path.basename(ruta)
        if nombre.startswith("target.borrando-") and es_carpeta(ruta) and copia_huerfana(nombre):
            limpieza.borrar(ruta, f"installer/{os.path.basename(ruta)}")
    target = os.path.join(installer, "target")
    if es_carpeta(target) and tamano(target, limpieza.aviso) > umbral_target:
        if cerrojo_tomado(target):
            print("installer/target: cargo lo tiene cerrado; no se toca", file=salida)
        elif simular:
            limpieza.borrar(target, "installer/target")
        else:
            # Renombrar es atómico: un cargo que arranque ahora crea un target nuevo y no pierde el suyo.
            copia = os.path.join(installer, f"target.borrando-{os.getpid()}")
            try:
                os.rename(target, copia)
            except OSError as error:
                limpieza.aviso(f"no se puede apartar {target}: {error.strerror}")
            else:
                # Un cargo pudo tomar el cerrojo entre la comprobación y el rename: se vuelve a mirar ya apartado.
                if cerrojo_tomado(copia):
                    try:
                        os.rename(copia, target)
                    except OSError as error:
                        limpieza.aviso(f"cargo tomó {target} al apartarlo y no se pudo devolver: {error.strerror}")
                    else:
                        print("installer/target: cargo lo cerró al apartarlo; se devuelve y no se toca", file=salida)
                else:
                    limpieza.borrar(copia, "installer/target")

    for ruta in hijos(tmp):
        if not os.path.basename(ruta).startswith("gw-"):
            continue
        try:
            if os.lstat(ruta).st_uid != uid:
                continue
        except OSError:
            continue
        if limpieza.es_vieja(ruta, ahora, EDAD_GW):
            limpieza.borrar(ruta)

    claude = os.path.join(tmp, f"claude-{uid}")
    candidatas = []
    if es_carpeta(claude) and segura(claude, uid, limpieza.aviso):
        for ruta in hijos(claude):
            nombre = os.path.basename(ruta)
            if not es_carpeta(ruta):
                continue
            if nombre == "s":
                if segura(ruta, uid, limpieza.aviso):
                    candidatas.extend(hijos(ruta))
            elif nombre.startswith("-"):  # ruta codificada de un proyecto; bundled-skills y demás no son proyectos
                if segura(ruta, uid, limpieza.aviso):
                    candidatas.extend(r for r in hijos(ruta) if es_carpeta(r))
    for ruta in candidatas:
        if limpieza.es_vieja(ruta, ahora, EDAD_SCRATCHPAD):
            limpieza.borrar(ruta)

    orden = ["git", "-C", raiz, "worktree", "prune"] + (["--dry-run"] if simular else []) + ["--verbose"]
    try:
        hecho = ejecutar(orden)
        for linea in ((hecho.stdout or "") + (hecho.stderr or "")).splitlines():
            if linea.strip():
                print(f"worktree: {linea.strip()}", file=salida)
        if hecho.returncode != 0:
            limpieza.aviso(f"git worktree prune salió con {hecho.returncode}")
    except OSError as error:
        limpieza.aviso(f"no se pudo correr git: {error.strerror}")

    verbo = "que se liberaría" if simular else "liberado"
    print(f"Total {verbo}: {legible(limpieza.total)}", file=salida)
    return limpieza.total


def sin_systemd(buscar):
    if buscar("systemctl") is None:
        print("limpiar: no hay systemd (falta systemctl); no se puede poner el temporizador", file=sys.stderr)
        return True
    return False


def instalar(carpeta, script, ejecutar, salida=sys.stdout, buscar=shutil.which):
    if sin_systemd(buscar):
        return 1
    os.makedirs(carpeta, exist_ok=True)
    for nombre, texto in ((f"{UNIDAD}.service", SERVICIO.format(script=citar_systemd(script))), (f"{UNIDAD}.timer", TIMER)):
        with open(os.path.join(carpeta, nombre), "w", encoding="utf-8") as fh:
            fh.write(texto)
        print(f"escrito {os.path.join(carpeta, nombre)}", file=salida)
    for orden in (["systemctl", "--user", "daemon-reload"],
                  ["systemctl", "--user", "enable", "--now", f"{UNIDAD}.timer"]):
        hecho = ejecutar(orden)
        if hecho.returncode != 0:
            print(f"limpiar: {' '.join(orden)} falló: {(hecho.stderr or '').strip()}", file=sys.stderr)
            return 1
    print(f"temporizador {UNIDAD}.timer activo (diario)", file=salida)
    return 0


def desinstalar(carpeta, script, ejecutar, salida=sys.stdout, buscar=shutil.which):
    if sin_systemd(buscar):
        return 1
    ejecutar(["systemctl", "--user", "disable", "--now", f"{UNIDAD}.timer"])  # puede no estar: da igual
    for nombre in (f"{UNIDAD}.service", f"{UNIDAD}.timer"):
        ruta = os.path.join(carpeta, nombre)
        if os.path.lexists(ruta):
            os.unlink(ruta)
            print(f"borrado {ruta}", file=salida)
    hecho = ejecutar(["systemctl", "--user", "daemon-reload"])
    if hecho.returncode != 0:
        print(f"limpiar: systemctl --user daemon-reload falló: {(hecho.stderr or '').strip()}", file=sys.stderr)
        return 1
    print(f"temporizador {UNIDAD}.timer quitado", file=salida)
    return 0


def correr(orden):
    return subprocess.run(orden, capture_output=True, text=True)


def main(argv=None):
    parser = argparse.ArgumentParser(description="Limpia lo que crece solo en el disco.")
    parser.add_argument("accion", nargs="?", choices=["instalar", "desinstalar"],
                        help="pone o quita el temporizador diario de systemd --user")
    parser.add_argument("--simular", action="store_true", help="dice lo que borraría sin borrar nada")
    args = parser.parse_args(argv)
    if args.accion:
        config = os.environ.get("XDG_CONFIG_HOME") or os.path.join(os.path.expanduser("~"), ".config")
        carpeta = os.path.join(config, "systemd", "user")
        funcion = instalar if args.accion == "instalar" else desinstalar
        script = os.path.join(raiz_principal(RAIZ, correr), "scripts", "limpiar.py")
        return funcion(carpeta, script, correr)
    limpiar(RAIZ, "/tmp", os.getuid(), time.time(), correr, simular=args.simular)
    return 0


if __name__ == "__main__":
    sys.exit(main())
