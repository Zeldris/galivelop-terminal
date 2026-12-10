#!/usr/bin/env python3
"""Mide la memoria (PSS) de cada Emulador de terminal solo, con Claude Code y con el Mod (T50).

Abre ventanas de verdad, espera muestreando `/proc/<pid>/smaps_rollup` de todos los procesos del caso y
cierra solo los que ha lanzado: los descendientes de la ventana y los que llevan su marca de entorno
(`GVM_MARK`), que se ven aunque hayan cambiado de padre. Ningún prompt llega al modelo: la API apunta a un
puerto muerto. Uso y decisiones: `docs/tasks/T50.md`.
"""
import argparse
import json
import os
import re
import shlex
import shutil
import signal
import statistics
import subprocess
import sys
import tempfile
import time
import uuid
from collections import Counter

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MEDIDAS = os.path.expanduser('~/.local/share/gvterm-medidas')
MARCA = 'GVM_MARK'
API_MUERTA = 'http://127.0.0.1:9'
GRUPOS = ('terminal', 'shell', 'claude', 'hijos de claude')
PANELES = {'full': '/gvterm full', 'mini': '/gvterm mini', 'none': None}
COLA = 5  # muestras finales cuya mediana es el valor estable


# ── /proc ───────────────────────────────────────────────────────────────────────────────

class Proc:
    """Lectura de un árbol /proc (el de verdad, o uno falso en los tests)."""

    def __init__(self, raiz='/proc'):
        self.raiz = raiz

    def _leer(self, pid, nombre):
        with open(os.path.join(self.raiz, str(pid), nombre), 'rb') as f:
            return f.read()

    def pids(self):
        return [int(n) for n in os.listdir(self.raiz) if n.isdigit()]

    def stat(self, pid):
        """(comm, estado, ppid, arranque), o None si el proceso ya no está."""
        try:
            dato = self._leer(pid, 'stat').decode('utf-8', 'replace')
            comm = dato[dato.index('(') + 1:dato.rindex(')')]
            resto = dato[dato.rindex(')') + 1:].split()
            return comm, resto[0], int(resto[1]), int(resto[19])
        except (OSError, ValueError, IndexError):
            return None

    def marcado(self, pid, marca):
        try:
            return f'{MARCA}={marca}'.encode() in self._leer(pid, 'environ').split(b'\0')
        except OSError:
            return False

    def memoria(self, pid):
        """(pss, privada) en KiB. None si el proceso murió; PermissionError si vive y no se deja leer."""
        try:
            texto = self._leer(pid, 'smaps_rollup').decode()
        except (FileNotFoundError, ProcessLookupError):
            return None  # murió entre listarlo y leerlo
        except OSError:
            estado = self.stat(pid)
            if estado is None or estado[1] in 'ZX':
                return None
            raise PermissionError(f'smaps_rollup ilegible: pid {pid} ({estado[0]})')
        campos = dict(re.findall(r'^(\w+):\s+(\d+) kB', texto, re.M))
        if 'Pss' not in campos:
            return None
        return int(campos['Pss']), int(campos.get('Private_Clean', 0)) + int(campos.get('Private_Dirty', 0))


class Rastreo:
    """Los procesos de un caso. El que entra una vez se queda, aunque pierda al padre."""

    def __init__(self, proc, raiz_pid, marca, propio=None):
        self.proc = proc
        self.raiz_pid = raiz_pid
        self.marca = marca
        self.miembros = {}  # pid -> arranque
        self.ajenos = {}
        # Nunca este script ni sus antecesores.
        self.vedados = {1}
        pid = os.getpid() if propio is None else propio
        while pid > 1 and pid not in self.vedados:
            self.vedados.add(pid)
            estado = proc.stat(pid)
            pid = estado[2] if estado else 0

    def mirar(self):
        """{pid: (comm, ppid)} de los procesos vivos del caso."""
        todos = {}
        for pid in self.proc.pids():
            estado = self.proc.stat(pid)
            if estado and pid not in self.vedados:
                todos[pid] = estado
        for pid, (_, _, _, arranque) in todos.items():
            if self.miembros.get(pid) == arranque or self.ajenos.get(pid) == arranque:
                continue
            if pid == self.raiz_pid and pid not in self.miembros or self.proc.marcado(pid, self.marca):
                self.miembros[pid] = arranque
        crecido = True
        while crecido:
            crecido = False
            for pid, (_, _, ppid, arranque) in todos.items():
                padre = todos.get(ppid)
                if self.miembros.get(pid) != arranque and padre and self.miembros.get(ppid) == padre[3]:
                    self.miembros[pid] = arranque
                    crecido = True
        vivos = {}
        for pid, (comm, estado, ppid, arranque) in todos.items():
            if self.miembros.get(pid) == arranque:
                if estado not in 'ZX':
                    vivos[pid] = (comm, ppid)
            else:
                self.ajenos[pid] = arranque
        return vivos


def senalar(proc, pid, arranque, sig):
    """Envía la señal solo si el pid sigue siendo el mismo proceso."""
    try:
        fd = os.pidfd_open(pid)
    except OSError:
        return
    try:
        estado = proc.stat(pid)
        if estado and estado[3] == arranque:
            signal.pidfd_send_signal(fd, sig)
    except OSError:
        pass
    finally:
        os.close(fd)


def cerrar(rastreo, enviar=senalar, dormir=time.sleep, reloj=time.monotonic, plazo=5.0):
    """SIGTERM y, pasado el plazo, SIGKILL a los procesos del caso. Devuelve los que sigan vivos."""
    for sig in (signal.SIGTERM, signal.SIGKILL):
        limite = reloj() + plazo
        enviados = set()
        while True:
            vivos = rastreo.mirar()
            if not vivos:
                return []
            for pid in vivos:
                if pid not in enviados:
                    enviar(rastreo.proc, pid, rastreo.miembros[pid], sig)
                    enviados.add(pid)
            if reloj() >= limite:
                break
            dormir(0.2)
    return sorted(rastreo.mirar())


# ── Muestras ────────────────────────────────────────────────────────────────────────────

def grupo(pid, vivos, shell, con_claude):
    """A qué parte pertenece un proceso, visto desde el shell del caso."""
    if pid == shell:
        return 'shell'
    hijo, padre, visto = pid, vivos.get(pid, ('', 0))[1], set()
    while padre in vivos and padre not in visto and padre != shell:
        visto.add(padre)
        hijo, padre = padre, vivos[padre][1]
    if padre != shell:
        return 'terminal'
    if not con_claude:
        return 'shell'
    return 'claude' if hijo == pid else 'hijos de claude'


def muestrear(rastreo):
    """Una foto: [(pid, nombre, ppid, pss, privada)] y los procesos vivos que no se dejan leer."""
    vivos = rastreo.mirar()
    filas, ilegibles = [], []
    for pid, (comm, ppid) in sorted(vivos.items()):
        try:
            memoria = rastreo.proc.memoria(pid)
        except PermissionError:
            ilegibles.append(f'{comm} ({pid})')
            continue
        if memoria:
            filas.append((pid, comm, ppid, *memoria))
    return filas, ilegibles


def resumir(fotos, shell, con_claude):
    """Valor estable (mediana de las últimas fotos), pico y reparto de una serie de fotos."""
    series = []
    for filas, _ in fotos:
        vivos = {f[0]: (f[1], f[2]) for f in filas}
        suma = Counter(total=0, privada=0)
        for pid, comm, _, pss, privada in filas:
            parte = grupo(pid, vivos, shell, con_claude)
            nombre = 'claude' if parte == 'claude' else comm
            suma['total'] += pss
            suma['privada'] += privada
            suma[('grupo', parte)] += pss
            suma[('proceso', parte, nombre)] += pss
        series.append(suma)
    cola = series[-COLA:]
    claves = set().union(*series)

    def estable(clave):
        return statistics.median(s[clave] for s in cola)

    return {
        'pss': estable('total'),
        'privada': estable('privada'),
        'pico': max(s['total'] for s in series),
        'grupos': {g: estable(('grupo', g)) for g in GRUPOS},
        'procesos': [
            {'grupo': c[1], 'nombre': c[2], 'pss': estable(c), 'pico': max(s[c] for s in series)}
            for c in sorted(k for k in claves if isinstance(k, tuple) and k[0] == 'proceso')
        ],
        'muestras': len(series),
    }


def leer(ruta):
    try:
        with open(ruta, encoding='utf-8', errors='replace') as f:
            return f.read()
    except OSError:
        return ''


def evidencia(caso, log, gancho):
    """Por qué una muestra de Claude Code no vale, o None. `log` es el registro de depuración."""
    if not gancho:
        return 'SessionStart no corrió: diálogo de confianza, o claude no llegó a arrancar'
    if not log:
        return 'claude no escribió su registro de depuración'
    if '[API REQUEST]' in log and caso.get('api') != API_MUERTA:
        return 'hubo una petición a la API sin el puerto muerto'
    cargado = re.search(r'hooks module gvterm@\S+ loaded', log)
    if caso['mod'] is None:
        return 'el Mod se cargó en el caso sin Mod' if cargado else None
    if not cargado:
        return 'el Mod no se cargó'
    if len(set(re.findall(r'hooks module (gvterm@\S+) loaded', log))) > 1:
        return 'el Mod se cargó dos veces'
    if caso['panel'] != 'none' and not re.search(r'hooks module gvterm@\S+ command\.run settled', log):
        return f'«{PANELES[caso["panel"]]}» no llegó a ejecutarse'
    if caso['panel'] == 'full' and not re.search(r'hooks module gvterm@\S+ ui\.render .*key=gvterm\b', log):
        return 'el Panel no se llegó a dibujar'
    return None


def ordenes_del_mod(log):
    return dict(Counter(re.findall(r'\$\.process\.run \(gvterm\): (\S+) with', log)))


def medir_una(caso, lanzar, proc, espera, intervalo, enviar=senalar, dormir=time.sleep, reloj=time.monotonic):
    """Abre la ventana del caso, la muestrea y la cierra. Devuelve {'valida', 'motivo', ...}.

    `lanzar(caso)` devuelve (ventana, marca, archivos): `ventana` con `pid` y `poll()`, y `archivos` con las
    rutas `listo` (pid del shell y tamaño), `log` y `gancho`.
    """
    try:
        ventana, marca, archivos = lanzar(caso)
    except OSError as e:
        return {'valida': False, 'motivo': f'no arranca: {e}'}
    rastreo = Rastreo(proc, ventana.pid, marca)
    fotos, motivo = [], None
    try:
        fin = reloj() + espera
        while True:
            filas, ilegibles = muestrear(rastreo)
            if filas or ilegibles:
                fotos.append((filas, ilegibles))
            if reloj() >= fin:
                break
            ventana.poll()  # recoge al hijo si ha muerto
            dormir(intervalo)
        ultimas, ilegibles = muestrear(rastreo)
        fotos.append((ultimas, ilegibles))
    finally:
        # Un segundo Ctrl-C no puede dejar ventanas abiertas.
        antes = signal.signal(signal.SIGINT, signal.SIG_IGN)
        try:
            quedan = cerrar(rastreo, enviar, dormir, reloj)
            ventana.poll()
        finally:
            signal.signal(signal.SIGINT, antes)
        if quedan:
            raise RuntimeError(f'quedan procesos del caso sin cerrar: {quedan}')

    listo = leer(archivos['listo']).split()
    log = leer(archivos['log'])
    con_claude = caso['claude']
    shell = int(listo[0]) if listo and listo[0].isdigit() else None
    pids = {f[0] for f in ultimas}
    # Uno que está saliendo puede fallar una vez; uno cerrado de verdad falla foto tras foto.
    malos = sorted(n for n, veces in Counter(n for _, il in fotos[-COLA:] for n in il).items() if veces > 1)
    if malos:
        motivo = 'smaps_rollup ilegible: ' + ', '.join(malos)
    elif not ultimas:
        motivo = 'muestra vacía: no queda ningún proceso (el terminal no arrancó o salió antes de tiempo)'
    elif shell is None:
        motivo = 'el terminal no llegó a ejecutar la orden'
    elif shell not in pids:
        motivo = 'el shell del caso había salido al medir' + (' (claude salió antes de tiempo)' if con_claude else '')
    elif con_claude and not any(f[2] == shell for f in ultimas):
        motivo = 'claude salió antes de tiempo'
    elif con_claude:
        motivo = evidencia(caso, log, os.path.exists(archivos['gancho']))
    if motivo:
        return {'valida': False, 'motivo': motivo}
    fotos = [f for f in fotos if f[0]]
    return {'valida': True, 'motivo': None, **resumir(fotos, shell, con_claude),
            'tamano': 'x'.join(reversed(listo[1:3])), 'ordenes': ordenes_del_mod(log)}


# ── Terminales y casos ──────────────────────────────────────────────────────────────────

def entorno_limpio(entorno):
    """El entorno sin rastro de esta sesión de Claude Code ni del terminal desde el que se mide."""
    return {k: v for k, v in entorno.items()
            if not re.match(r'(CLAUDE|ANTHROPIC|WEZTERM|KITTY|ALACRITTY|GHOSTTY|KONSOLE|TMUX)', k)}


def orden_interior(caso, archivos, marca, entorno, claude):
    """La orden que corre dentro de la ventana, en el equipo (no en la caja de flatpak)."""
    quitar = sorted({k for k in entorno if k.startswith(('CLAUDE', 'ANTHROPIC'))}
                    | {'CLAUDE_CODE_PLUGIN_DIRS', 'LD_LIBRARY_PATH'})
    poner = [f'{MARCA}={marca}']
    if 'XDG_CONFIG_HOME' in entorno:
        poner.append(f'XDG_CONFIG_HOME={entorno["XDG_CONFIG_HOME"]}')
    else:
        quitar.append('XDG_CONFIG_HOME')
    if caso['claude']:
        poner += [f'ANTHROPIC_BASE_URL={caso["api"]}', 'CLAUDE_CODE_SKIP_PROMPT_HISTORY=1', 'DISABLE_AUTOUPDATER=1']
        ajustes = {
            'enabledPlugins': {'gvterm@gvterm': False},
            'remoteControlAtStartup': False,
            'tui': 'fullscreen',
            'hooks': {'SessionStart': [{'hooks': [
                {'type': 'command', 'command': f'touch {shlex.quote(archivos["gancho"])}'}]}]},
        }
        argv = [claude, '--settings', json.dumps(ajustes), '--strict-mcp-config', '--debug-file', archivos['log']]
        if caso['mod'] is not None:
            argv += ['--plugin-dir', caso['mod']]
            if PANELES[caso['panel']]:
                argv.append(PANELES[caso['panel']])
        programa = ['bash', '--norc', '--noprofile', '-c', '"$@"; :', 'gvm', *argv]
    else:
        programa = ['bash', '--norc', '--noprofile', '-i']
    # `sh` apunta su pid y el tamaño, y se convierte en el shell del caso: el pid no cambia.
    return ['env', *(a for k in quitar for a in ('-u', k)), *poner,
            'sh', '-c', 'echo "$$ $(stty size)" > "$0"; exec "$@"', archivos['listo'], *programa]


def terminales(medidas=MEDIDAS):
    """{nombre: (disponible, orden(interior, cwd, columnas, filas, marca), entorno_extra, orden_version)}."""
    raiz = os.path.join(medidas, 'root/usr')
    extraido = {'LD_LIBRARY_PATH': os.path.join(raiz, 'lib')}

    def binario(nombre):
        return os.path.join(raiz, 'bin', nombre)

    def konsole(i, cwd, c, f, marca):
        return ['konsole', '--separate', '--nofork', '--builtin-profile', '--hide-menubar', '--hide-tabbar',
                '-p', f'TerminalColumns={c}', '-p', f'TerminalRows={f}', '--workdir', cwd, '-e', *i]

    def kitty(i, cwd, c, f, marca):
        return [binario('kitty'), '--config', 'NONE', '-o', 'remember_window_size=no',
                '-o', f'initial_window_width={c}c', '-o', f'initial_window_height={f}c',
                '-o', 'shell_integration=disabled', '-o', 'update_check_interval=0', '--directory', cwd, *i]

    def alacritty(i, cwd, c, f, marca):
        return [binario('alacritty'), '--config-file', '/dev/null', '-o', f'window.dimensions.columns={c}',
                '-o', f'window.dimensions.lines={f}', '--working-directory', cwd, '-e', *i]

    def ghostty(i, cwd, c, f, marca):
        return [binario('ghostty'), '--config-default-files=false', f'--window-width={c}', f'--window-height={f}',
                '--gtk-single-instance=false', '--window-save-state=never', '--confirm-close-surface=false',
                f'--working-directory={cwd}', '-e', *i]

    def wezterm(i, cwd, c, f, marca):
        # El flatpak de wezterm ya lanza la orden en el equipo, con `flatpak-spawn --host`.
        return ['flatpak', 'run', f'--env={MARCA}={marca}', 'org.wezfurlong.wezterm', '-n',
                '--config', f'initial_cols={c}', '--config', f'initial_rows={f}',
                'start', '--always-new-process', '--cwd', cwd, '--', *i]

    def freya(i, cwd, c, f, marca):
        return [os.path.join(medidas, 'freya-term'), '-e', *i]

    def hay_wezterm():
        return bool(shutil.which('flatpak')) and subprocess.run(
            ['flatpak', 'info', 'org.wezfurlong.wezterm'], capture_output=True).returncode == 0

    def existe(ruta):
        return lambda: os.access(ruta, os.X_OK)

    return {
        'konsole': (lambda: bool(shutil.which('konsole')), konsole, {}, ['konsole', '--version']),
        'wezterm': (hay_wezterm, wezterm, {}, ['flatpak', 'run', 'org.wezfurlong.wezterm', '--version']),
        'kitty': (existe(binario('kitty')), kitty, extraido, [binario('kitty'), '--version']),
        'alacritty': (existe(binario('alacritty')), alacritty, extraido, [binario('alacritty'), '--version']),
        'ghostty': (existe(binario('ghostty')), ghostty,
                    {**extraido, 'GHOSTTY_RESOURCES_DIR': os.path.join(raiz, 'share/ghostty')},
                    [binario('ghostty'), '--version']),
        'freya': (existe(os.path.join(medidas, 'freya-term')), freya, {}, None),
    }


def casos(mods, paneles, api=API_MUERTA):
    """Shell solo, claude sin Mod y claude con cada variante del Mod y cada forma del Panel."""
    base = {'claude': True, 'mod': None, 'panel': 'none', 'api': api}
    lista = [{**base, 'nombre': 'shell', 'claude': False}, {**base, 'nombre': 'sin mod'}]
    for etiqueta, ruta in mods:
        for panel in paneles:
            lista.append({**base, 'nombre': f'mod {etiqueta} ({panel})', 'mod': ruta, 'panel': panel})
    return lista


def lanzador(nombre, definicion, args, tmp, claude, entorno=None):
    """`lanzar(caso)` de verdad para un Emulador de terminal."""
    _, orden, extra, _ = definicion
    entorno = dict(os.environ if entorno is None else entorno)

    def lanzar(caso):
        marca = uuid.uuid4().hex
        carpeta = tempfile.mkdtemp(prefix='caso-', dir=tmp)
        archivos = {k: os.path.join(carpeta, k) for k in ('listo', 'log', 'gancho', 'salida')}
        interior = orden_interior(caso, archivos, marca, entorno, claude)
        env = {**entorno_limpio(entorno), **extra, MARCA: marca}
        if nombre != 'wezterm':
            config = os.path.join(carpeta, 'config')
            os.makedirs(config)
            with open(os.path.join(config, 'konsolerc'), 'w', encoding='utf-8') as f:
                f.write('[KonsoleWindow]\nRememberWindowSize=false\n')
            env['XDG_CONFIG_HOME'] = config
        with open(archivos['salida'], 'wb') as salida:
            ventana = subprocess.Popen(
                orden(interior, args.cwd, args.columnas, args.filas, marca), cwd=args.cwd, env=env,
                stdin=subprocess.DEVNULL, stdout=salida, stderr=salida, start_new_session=True)
        return ventana, marca, archivos

    return lanzar


# ── Informe ─────────────────────────────────────────────────────────────────────────────

def mib(kib):
    return f'{kib / 1024:.1f}'


def estadistica(valores):
    return {'mediana': statistics.median(valores), 'min': min(valores), 'max': max(valores)}


def agregar(muestras):
    """Mediana y rango de las muestras válidas de un caso."""
    buenas = [m for m in muestras if m['valida']]
    salida = {'validas': len(buenas), 'total': len(muestras),
              'motivos': sorted({m['motivo'] for m in muestras if not m['valida']})}
    if not buenas:
        return salida
    for clave in ('pss', 'privada', 'pico'):
        salida[clave] = estadistica([m[clave] for m in buenas])
    salida['grupos'] = {g: statistics.median(m['grupos'][g] for m in buenas) for g in GRUPOS}
    nombres = sorted({(p['grupo'], p['nombre']) for m in buenas for p in m['procesos']})

    def de(m, clave, campo):
        return next((p[campo] for p in m['procesos'] if (p['grupo'], p['nombre']) == clave), 0)

    salida['procesos'] = [{'grupo': g, 'nombre': n,
                           'pss': statistics.median(de(m, (g, n), 'pss') for m in buenas),
                           'pico': max(de(m, (g, n), 'pico') for m in buenas)} for g, n in nombres]
    salida['tamanos'] = sorted({m['tamano'] for m in buenas})
    ordenes = sorted({o for m in buenas for o in m['ordenes']})
    salida['ordenes'] = {o: statistics.median(m['ordenes'].get(o, 0) for m in buenas) for o in ordenes}
    return salida


def diferencia(sin, con, clave='pss'):
    """(diferencia de medianas, si queda dentro del ruido entre repeticiones; None si no se puede saber)."""
    d = con[clave]['mediana'] - sin[clave]['mediana']
    ruido = max(sin[clave]['max'] - sin[clave]['min'], con[clave]['max'] - con[clave]['min'])
    if min(sin['validas'], con['validas']) < 2:
        return d, None  # sin repeticiones no se sabe cuánto es ruido
    return d, abs(d) <= ruido


def informe(datos):
    """El Markdown de los datos que se guardan en JSON."""
    ls = ['# Memoria por Emulador de terminal', '', '## Máquina y versiones', '']
    ls += [f'- {k}: {v}' for k, v in datos['maquina'].items()]
    ls += ['', f'Parámetros: {datos["parametros"]}', '',
           'MiB de PSS. «Estable»: mediana de las últimas muestras de cada ventana; entre paréntesis, el rango entre '
           'repeticiones. «Privada»: memoria no compartida (USS). La PSS reparte las páginas compartidas con otros '
           'programas abiertos (también otras sesiones de Claude Code o de un mismo terminal).', '',
           '## Medidas', '',
           '| Terminal | Caso | Válidas | PSS estable | Pico | Privada | ' + ' | '.join(g.capitalize() for g in GRUPOS)
           + ' | Columnas x filas |', '|' + '---|' * (7 + len(GRUPOS))]
    for t, por_caso in datos['resultados'].items():
        for c, r in por_caso.items():
            if not r['validas']:
                ls.append(f'| {t} | {c} | 0/{r["total"]} | sin medida |' + ' |' * (3 + len(GRUPOS)))
                continue
            celdas = [f'{mib(r[k]["mediana"])} ({mib(r[k]["min"])}–{mib(r[k]["max"])})'
                      for k in ('pss', 'pico', 'privada')]
            celdas += [mib(r['grupos'][g]) for g in GRUPOS]
            ls.append(f'| {t} | {c} | {r["validas"]}/{r["total"]} | ' + ' | '.join(celdas)
                      + f' | {", ".join(r["tamanos"])} |')
    ls += ['', '## Coste del Mod (con Mod menos sin Mod)', '',
           '| Terminal | Caso | Diferencia estable | Diferencia de pico | Lectura |', '|---|---|---|---|---|']
    for t, por_caso in datos['resultados'].items():
        sin = por_caso.get('sin mod')
        for c, r in por_caso.items():
            if not c.startswith('mod '):
                continue
            if not sin or not sin['validas'] or not r['validas']:
                ls.append(f'| {t} | {c} | sin medida | sin medida | |')
                continue
            d, ruido = diferencia(sin, r)
            pico, _ = diferencia(sin, r, 'pico')
            lectura = {True: 'dentro del ruido entre repeticiones', False: 'fuera del ruido',
                       None: 'sin repeticiones para saber cuánto es ruido'}[ruido]
            ls.append(f'| {t} | {c} | {mib(d)} | {mib(pico)} | {lectura} |')
    ls += ['', '## Por proceso', '', '| Terminal | Caso | Parte | Proceso | PSS estable | Pico visto |',
           '|---|---|---|---|---|---|']
    for t, por_caso in datos['resultados'].items():
        for c, r in por_caso.items():
            ls += [f'| {t} | {c} | {p["grupo"]} | {p["nombre"]} | {mib(p["pss"])} | {mib(p["pico"])} |'
                   for p in r.get('procesos', [])]
    ls += ['', '## Órdenes que lanza el Mod (según su registro)', '',
           'Muchas duran milisegundos y el muestreo no las ve; aquí salen todas, con la mediana de veces.', '']
    for t, por_caso in datos['resultados'].items():
        for c, r in por_caso.items():
            if r.get('ordenes'):
                ls.append(f'- {t}, {c}: ' + ', '.join(f'{o} x{n:g}' for o, n in r['ordenes'].items()))
    ls += ['', '## Lo que falta', '']
    ls += [f'- {t}: no está en la máquina.' for t in datos['saltados']]
    ls += [f'- {t}, {c}: {m}' for t, por_caso in datos['resultados'].items()
           for c, r in por_caso.items() for m in r['motivos']]
    return '\n'.join(ls) + '\n'


# ── Máquina y orden ─────────────────────────────────────────────────────────────────────

def salida_de(orden, env=None):
    try:
        r = subprocess.run(orden, capture_output=True, text=True, timeout=30, env=env)
    except (OSError, subprocess.TimeoutExpired):
        return 'desconocida'
    lineas = [l.strip() for l in (r.stdout or r.stderr).splitlines() if l.strip()]
    return lineas[0] if r.returncode == 0 and lineas else 'desconocida'


def maquina(defs, usados, claude, mods):
    so = re.search(r'^PRETTY_NAME="?([^"\n]*)', leer('/etc/os-release'), re.M)
    cpu = re.search(r'^model name\s*:\s*(.+)$', leer('/proc/cpuinfo'), re.M)
    ram = re.search(r'^MemTotal:\s+(\d+)', leer('/proc/meminfo'), re.M)
    datos = {
        'Fecha': time.strftime('%Y-%m-%d %H:%M'),
        'Sistema': f'{so.group(1) if so else "?"}, núcleo {os.uname().release}',
        'CPU': cpu.group(1) if cpu else '?',
        'RAM': f'{int(ram.group(1)) / 1024 ** 2:.1f} GiB' if ram else '?',
        'Sesión gráfica': os.environ.get('XDG_SESSION_TYPE', '?'),
        'Claude Code': salida_de([claude, '--version']),
    }
    for t in usados:
        _, _, extra, version = defs[t]
        if version:
            datos[t] = salida_de(version, {**os.environ, **extra})
        else:
            fecha = os.path.getmtime(os.path.join(MEDIDAS, 'freya-term'))
            datos[t] = f'prototipo compilado el {time.strftime("%Y-%m-%d %H:%M", time.localtime(fecha))}'
    for etiqueta, ruta in mods:
        version = json.loads(leer(os.path.join(ruta, '.claude-plugin/plugin.json')) or '{}').get('version', '?')
        datos[f'Mod {etiqueta}'] = f'{version} ({ruta})'
    return datos


def leer_mods(textos):
    mods = []
    for texto in textos or [f'repo={os.path.join(REPO, "mod")}']:
        etiqueta, igual, ruta = texto.partition('=')
        if not igual or not etiqueta or not ruta:
            raise ValueError(f'--mod-dir pide ETIQUETA=RUTA, no «{texto}»')
        ruta = os.path.abspath(os.path.expanduser(ruta))
        try:
            nombre = json.loads(leer(os.path.join(ruta, '.claude-plugin/plugin.json')) or '{}').get('name')
        except ValueError:
            nombre = None
        if nombre != 'gvterm':
            raise ValueError(f'{ruta} no es una copia del Mod (falta .claude-plugin/plugin.json de gvterm)')
        if etiqueta in (e for e, _ in mods):
            raise ValueError(f'etiqueta repetida: {etiqueta}')
        mods.append((etiqueta, ruta))
    return mods


def argumentos(argv=None):
    p = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    p.add_argument('--terminales', help='lista separada por comas (por defecto, todos los que haya)')
    p.add_argument('--casos', help='«shell», «sin mod» o parte del nombre de un caso, separados por comas')
    p.add_argument('--mod-dir', action='append', metavar='ETIQUETA=RUTA', help='copia del Mod a medir (repetible)')
    p.add_argument('--panel', default='full', help='full, mini y/o none, separados por comas')
    p.add_argument('--repeticiones', type=int, default=3)
    p.add_argument('--espera', type=float, default=20.0, help='segundos antes de cerrar cada ventana')
    p.add_argument('--intervalo', type=float, default=0.25, help='segundos entre muestras')
    p.add_argument('--columnas', type=int, default=100)
    p.add_argument('--filas', type=int, default=30)
    p.add_argument('--cwd', default=REPO, help='carpeta de cada caso; claude ya tiene que confiar en ella')
    p.add_argument('--salida', help='prefijo: escribe PREFIJO.md y PREFIJO.json')
    p.add_argument('--conservar', action='store_true', help='no borrar los registros temporales')
    return p.parse_args(argv)


def interrumpir(*_):
    raise KeyboardInterrupt


def main(argv=None):
    args = argumentos(argv)
    paneles = args.panel.split(',')
    defs = terminales()
    pedidos = args.terminales.split(',') if args.terminales else list(defs)
    try:
        mods = leer_mods(args.mod_dir)
        for mal in [x for x in paneles if x not in PANELES]:
            raise ValueError(f'panel desconocido: {mal}')
        for mal in [x for x in pedidos if x not in defs]:
            raise ValueError(f'terminal desconocido: {mal}')
        if args.repeticiones < 1:
            raise ValueError('--repeticiones tiene que ser 1 o más')
    except ValueError as e:
        print(f'medir_memoria: {e}', file=sys.stderr)
        return 2
    claude = shutil.which('claude')
    if not claude:
        print('medir_memoria: no encuentro claude en el PATH', file=sys.stderr)
        return 2
    lista = casos(mods, paneles)
    if args.casos:
        filtro = args.casos.split(',')
        lista = [c for c in lista if any(f in c['nombre'] for f in filtro)]
        if not lista:
            print(f'medir_memoria: ningún caso casa con «{args.casos}»', file=sys.stderr)
            return 2
    usados = [t for t in pedidos if defs[t][0]()]
    for sig in (signal.SIGTERM, signal.SIGHUP):
        signal.signal(sig, interrumpir)
    tmp = tempfile.mkdtemp(prefix='gvm-')
    muestras = {t: {c['nombre']: [] for c in lista} for t in usados}
    try:
        # Una ronda completa por repetición: lo que cambie en la máquina se reparte entre todos los casos.
        for ronda in range(args.repeticiones):
            for t in usados:
                lanzar = lanzador(t, defs[t], args, tmp, claude)
                for caso in lista:
                    m = medir_una(caso, lanzar, Proc(), args.espera, args.intervalo)
                    muestras[t][caso['nombre']].append(m)
                    estado = f'{mib(m["pss"])} MiB (pico {mib(m["pico"])})' if m['valida'] else m['motivo']
                    print(f'[{ronda + 1}/{args.repeticiones}] {t} · {caso["nombre"]}: {estado}',
                          file=sys.stderr, flush=True)
    finally:
        if args.conservar:
            print(f'medir_memoria: registros en {tmp}', file=sys.stderr)
        else:
            shutil.rmtree(tmp, ignore_errors=True)
    datos = {
        'maquina': maquina(defs, usados, claude, mods),
        'parametros': f'{args.repeticiones} repeticiones, espera {args.espera:g} s, muestra cada '
                      f'{args.intervalo:g} s, {args.columnas}x{args.filas}, cwd {args.cwd}',
        'saltados': [t for t in pedidos if t not in usados],
        'resultados': {t: {c: agregar(ms) for c, ms in por.items()} for t, por in muestras.items()},
        'muestras': muestras,
    }
    texto = informe(datos)
    if args.salida:
        with open(args.salida + '.md', 'w', encoding='utf-8') as f:
            f.write(texto)
        with open(args.salida + '.json', 'w', encoding='utf-8') as f:
            json.dump(datos, f, ensure_ascii=False, indent=1)
    print(texto)
    return 0 if usados and all(r['validas'] for por in datos['resultados'].values() for r in por.values()) else 1


if __name__ == '__main__':
    sys.exit(main())
