"""Tests de medir_memoria.py con un /proc falso y lanzadores falsos: ninguna ventana de verdad.

Casos límite:
 1. Un proceso muere entre que se lista y que se lee (o queda zombi): se salta.
 2. `smaps_rollup` ilegible en un proceso vivo: la muestra no vale.
 3. Un proceso cambia de padre (entra por la marca, o porque ya estaba dentro) y los ajenos no se cuentan.
 4. Un pid reutilizado, este script y sus antecesores: nunca.
 5. Al cerrar: SIGKILL a quien ignore SIGTERM; si sigue, se dice. Ctrl-C a mitad cierra igual.
 6. El terminal no arranca, no ejecuta la orden o sale antes: muestra vacía.
 7. Claude sale antes, o se queda en el diálogo de confianza: no es una medida.
 8. El Mod no carga, carga en el caso sin Mod, carga dos veces o no dibuja el Panel.
 9. Diferencia dentro del ruido; una sola repetición; ninguna muestra válida.
"""
import json
import os
import shutil
import signal
import subprocess
import sys
import tempfile
import unittest

import medir_memoria as m

MARCA = 'abc123'
LOG_MOD = ('hooks module gvterm@inline loaded (worker)\n'
           'hooks module gvterm@inline command.run settled in 27.2ms\n'
           'hooks module gvterm@inline ui.render settled in 18.1ms (worker hop) key=gvterm\n'
           '$.process.run (gvterm): git with 2 args in /x (pid 1)\n'
           '$.process.run (gvterm): git with 3 args in /x (pid 2)\n'
           '$.process.run (gvterm): curl with 4 args in /x (pid 3)\n')


class ProcFalso:
    def __init__(self, raiz):
        self.raiz = raiz

    def poner(self, pid, comm, ppid, pss=None, marca=None, estado='S', arranque=None):
        d = os.path.join(self.raiz, str(pid))
        os.makedirs(d, exist_ok=True)
        resto = [estado, str(ppid)] + ['0'] * 17 + [str(arranque or pid * 10)]
        with open(os.path.join(d, 'stat'), 'w') as f:
            f.write(f'{pid} ({comm}) {" ".join(resto)}\n')
        with open(os.path.join(d, 'environ'), 'wb') as f:
            f.write(b'HOME=/x\0' + (f'{m.MARCA}={marca}\0'.encode() if marca else b''))
        if pss is None:
            os.makedirs(os.path.join(d, 'smaps_rollup'), exist_ok=True)  # leerlo falla con el proceso vivo
        else:
            if os.path.isdir(os.path.join(d, 'smaps_rollup')):
                os.rmdir(os.path.join(d, 'smaps_rollup'))
            with open(os.path.join(d, 'smaps_rollup'), 'w') as f:
                f.write(f'00-ff rollup\nRss: 9999 kB\nPss: {pss} kB\nPrivate_Clean: 1 kB\nPrivate_Dirty: 2 kB\n')

    def quitar(self, pid):
        shutil.rmtree(os.path.join(self.raiz, str(pid)), ignore_errors=True)

    def hay(self, pid):
        return os.path.isdir(os.path.join(self.raiz, str(pid)))


class Reloj:
    def __init__(self):
        self.t = 0.0
        self.al_dormir = None

    def __call__(self):
        return self.t

    def dormir(self, s):
        self.t += s
        if self.al_dormir:
            self.al_dormir(self.t)


class Ventana:
    def __init__(self, pid):
        self.pid = pid

    def poll(self):
        return None


class Base(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.tmp, True)
        self.falso = ProcFalso(os.path.join(self.tmp, 'proc'))
        os.makedirs(self.falso.raiz)
        self.proc = m.Proc(self.falso.raiz)
        self.reloj = Reloj()
        self.senales = []
        self.tercos = {}  # pid -> señales que ignora

    def enviar(self, proc, pid, arranque, sig):
        self.senales.append((pid, sig))
        if sig not in self.tercos.get(pid, ()):
            self.falso.quitar(pid)

    def archivos(self, listo=None, log='', gancho=False):
        a = {k: os.path.join(self.tmp, k) for k in ('listo', 'log', 'gancho')}
        for ruta in a.values():
            if os.path.exists(ruta):
                os.remove(ruta)
        for k, texto in (('listo', listo), ('log', log or None), ('gancho', '' if gancho else None)):
            if texto is not None:
                with open(a[k], 'w') as f:
                    f.write(texto)
        return a

    def medir(self, caso, **archivos):
        a = self.archivos(**archivos)
        return m.medir_una(caso, lambda c: (Ventana(100), MARCA, a), self.proc, espera=1, intervalo=0.25,
                           enviar=self.enviar, dormir=self.reloj.dormir, reloj=self.reloj)

    def arbol(self, claude=True):
        """Terminal (100) -> shell (101) -> claude (102); un git del Mod que ya cuelga de init."""
        self.falso.poner(100, 'konsole', 1, 1000)
        self.falso.poner(101, 'bash', 100, 100)
        if claude:
            self.falso.poner(102, 'claude', 101, 5000)
        self.falso.poner(900, 'otro', 1, 7777)


CASOS = {c['nombre']: c for c in m.casos([('repo', '/mod')], ['full'])}


class TestRastreo(Base):
    def rastreo(self):
        return m.Rastreo(self.proc, 100, MARCA, propio=500)

    def test_descendientes_marcados_y_ajenos(self):
        self.arbol()
        self.falso.poner(200, 'sh', 1, 5, marca=MARCA)  # cambió de padre antes de verlo
        self.falso.poner(201, 'git', 200, 5)  # hijo suyo, sin marca
        self.falso.poner(300, 'x', 1, 5, marca='otra')
        self.assertEqual(sorted(self.rastreo().mirar()), [100, 101, 102, 200, 201])

    def test_quien_ya_estaba_se_queda_aunque_cambie_de_padre(self):
        self.arbol()
        r = self.rastreo()
        r.mirar()
        self.falso.quitar(101)
        self.falso.poner(102, 'claude', 1, 5000)
        self.assertIn(102, r.mirar())

    def test_pid_reutilizado_no_entra(self):
        self.arbol()
        r = self.rastreo()
        r.mirar()
        self.falso.poner(102, 'ajeno', 1, 5, arranque=99999)
        self.assertNotIn(102, r.mirar())

    def test_nunca_el_script_ni_sus_antecesores(self):
        self.falso.poner(400, 'claude', 1, 5, marca=MARCA)
        self.falso.poner(500, 'python3', 400, 5, marca=MARCA)
        self.assertEqual(self.rastreo().mirar(), {})

    def test_zombi_y_proceso_que_muere_a_media_lectura(self):
        self.arbol()
        self.falso.poner(103, 'z', 101, estado='Z')
        os.makedirs(os.path.join(self.falso.raiz, '104'))  # listado pero sin stat
        r = self.rastreo()
        filas, ilegibles = m.muestrear(r)
        self.assertEqual(([f[0] for f in filas], ilegibles), ([100, 101, 102], []))
        prueba = self

        class Muere(m.Proc):
            def memoria(self, pid):
                prueba.falso.quitar(pid)
                return super().memoria(pid)

        r.proc = Muere(self.falso.raiz)
        self.assertEqual(m.muestrear(r), ([], []))

    def test_ilegible_en_proceso_vivo(self):
        self.arbol()
        self.falso.poner(103, 'cerrado', 101)  # vivo y sin smaps_rollup legible
        _, ilegibles = m.muestrear(self.rastreo())
        self.assertEqual(ilegibles, ['cerrado (103)'])

    def test_sigkill_al_terco_y_aviso_si_no_muere(self):
        self.arbol()
        self.tercos = {102: (signal.SIGTERM,)}
        r = self.rastreo()
        self.assertEqual(m.cerrar(r, self.enviar, self.reloj.dormir, self.reloj), [])
        self.assertIn((102, signal.SIGKILL), self.senales)
        self.assertNotIn(900, [p for p, _ in self.senales])
        self.arbol()
        self.tercos = {102: (signal.SIGTERM, signal.SIGKILL)}
        self.assertEqual(m.cerrar(self.rastreo(), self.enviar, self.reloj.dormir, self.reloj), [102])

    @unittest.skipUnless(os.path.isdir('/proc/self') and hasattr(os, 'pidfd_open'), 'pide /proc y pidfd de Linux')
    def test_contra_el_proc_de_verdad(self):
        marca = 'prueba-medir-memoria'
        hijo = subprocess.Popen([sys.executable, '-c', 'import time; time.sleep(60)'],
                                env={**os.environ, m.MARCA: marca})
        self.addCleanup(hijo.wait)
        self.addCleanup(hijo.kill)
        r = m.Rastreo(m.Proc(), hijo.pid, marca)
        filas, ilegibles = m.muestrear(r)
        self.assertEqual(([f[0] for f in filas], ilegibles), ([hijo.pid], []))
        self.assertGreater(filas[0][3], 0)
        m.senalar(m.Proc(), hijo.pid, -1, signal.SIGKILL)  # otro arranque: no se toca
        self.assertIsNone(hijo.poll())
        self.assertEqual(m.cerrar(r), [])
        self.assertEqual(hijo.wait(5), -signal.SIGTERM)


class TestMedida(Base):
    def test_medida_valida_con_reparto_pico_y_cierre(self):
        self.arbol()

        def git(t):
            if t == 0.25:
                self.falso.poner(103, 'git', 102, 4000)
            else:
                self.falso.quitar(103)

        self.reloj.al_dormir = git
        self.reloj.t = 0
        r = self.medir(CASOS['mod repo (full)'], listo='101 30 100\n', log=LOG_MOD, gancho=True)
        self.assertTrue(r['valida'], r['motivo'])
        self.assertEqual((r['pss'], r['pico']), (6100, 10100))
        self.assertEqual(r['grupos'], {'terminal': 1000, 'shell': 100, 'claude': 5000, 'hijos de claude': 0})
        self.assertIn({'grupo': 'hijos de claude', 'nombre': 'git', 'pss': 0, 'pico': 4000}, r['procesos'])
        self.assertEqual((r['tamano'], r['ordenes']), ('100x30', {'git': 2, 'curl': 1}))
        self.assertEqual(sorted(p for p, _ in self.senales), [100, 101, 102])
        self.assertTrue(self.falso.hay(900))

    def test_shell_solo(self):
        self.arbol(claude=False)
        r = self.medir(CASOS['shell'], listo='101 30 100\n')
        self.assertTrue(r['valida'], r['motivo'])
        self.assertEqual(r['pss'], 1100)

    def invalida(self, motivo, caso='sin mod', **archivos):
        r = self.medir(CASOS[caso], **archivos)
        self.assertFalse(r['valida'])
        self.assertIn(motivo, r['motivo'])

    def test_terminal_que_no_arranca(self):
        def lanzar(caso):
            raise FileNotFoundError('freya-term')

        r = m.medir_una(CASOS['shell'], lanzar, self.proc, 1, 0.25)
        self.assertEqual(r, {'valida': False, 'motivo': 'no arranca: freya-term'})

    def test_muestra_vacia(self):
        self.invalida('muestra vacía', listo='101 30 100\n')

    def test_orden_sin_ejecutar(self):
        self.arbol(claude=False)
        self.invalida('no llegó a ejecutar la orden')

    def test_claude_sale_antes(self):
        self.arbol(claude=False)
        self.invalida('claude salió antes de tiempo', listo='101 30 100\n', gancho=True)
        self.falso.poner(100, 'konsole', 1, 1000)
        self.invalida('el shell del caso había salido', listo='101 30 100\n', gancho=True)

    def test_dialogo_de_confianza(self):
        self.arbol()
        self.invalida('diálogo de confianza', listo='101 30 100\n', log='x')

    def test_evidencia_del_mod(self):
        sin, con = CASOS['sin mod'], CASOS['mod repo (full)']
        dos = LOG_MOD + 'hooks module gvterm@gvterm loaded\n'
        for caso, log, motivo in (
                (sin, '', 'no escribió'), (sin, LOG_MOD, 'se cargó en el caso sin Mod'), (con, 'x', 'no se cargó'),
                (con, dos, 'dos veces'), (con, LOG_MOD.replace('command.run', 'x'), 'no llegó a ejecutarse'),
                (con, LOG_MOD.replace('key=gvterm', 'key=above-prompt'), 'no se llegó a dibujar'),
                ({**sin, 'api': 'https://otra'}, '[API REQUEST] /v1/messages', 'petición a la API')):
            self.assertIn(motivo, m.evidencia(caso, log, True), motivo)
        self.assertIsNone(m.evidencia(sin, 'x', True))
        self.assertIsNone(m.evidencia(con, LOG_MOD, True))

    def test_ilegible_invalida(self):
        self.arbol(claude=False)
        self.falso.poner(103, 'cerrado', 101)
        self.invalida('smaps_rollup ilegible: cerrado (103)', 'shell', listo='101 30 100\n')

    def test_ctrl_c_cierra_igual(self):
        self.arbol()

        def cortar(t):
            self.reloj.al_dormir = None
            raise KeyboardInterrupt

        self.reloj.al_dormir = cortar
        with self.assertRaises(KeyboardInterrupt):
            self.medir(CASOS['sin mod'])
        self.assertEqual([self.falso.hay(p) for p in (100, 101, 102, 900)], [False, False, False, True])

    def test_no_se_sigue_si_algo_no_se_cierra(self):
        self.arbol()
        self.tercos = {102: (signal.SIGTERM, signal.SIGKILL)}
        with self.assertRaisesRegex(RuntimeError, 'sin cerrar'):
            self.medir(CASOS['sin mod'])


class TestOrdenes(Base):
    def interior(self, caso, entorno):
        archivos = {k: f'/t/{k}' for k in ('listo', 'log', 'gancho')}
        return m.orden_interior(caso, archivos, MARCA, entorno, '/bin/claude')

    def test_los_dos_claude_solo_difieren_en_el_mod(self):
        entorno = {'CLAUDE_CODE_PLUGIN_DIRS': '/otro', 'ANTHROPIC_API_KEY': 'x', 'HOME': '/h'}
        sin = self.interior(CASOS['sin mod'], entorno)
        con = self.interior(CASOS['mod repo (full)'], entorno)
        self.assertEqual(con, sin + ['--plugin-dir', '/mod', '/gvterm full'])
        for quitada in ('CLAUDE_CODE_PLUGIN_DIRS', 'ANTHROPIC_API_KEY', 'LD_LIBRARY_PATH'):
            self.assertEqual(sin[sin.index(quitada) - 1], '-u')
        self.assertIn(f'ANTHROPIC_BASE_URL={m.API_MUERTA}', sin)
        ajustes = json.loads(sin[sin.index('--settings') + 1])
        self.assertEqual(ajustes['enabledPlugins'], {'gvterm@gvterm': False})

    def test_variantes_y_paneles(self):
        lista = m.casos([('a', '/a'), ('b', '/b')], ['full', 'mini', 'none'])
        self.assertEqual(len(lista), 8)
        ultima = {c['nombre']: self.interior(c, {})[-1] for c in lista}
        self.assertEqual((ultima['mod a (mini)'], ultima['mod b (none)']), ('/gvterm mini', '/b'))

    def test_terminales(self):
        defs = m.terminales('/med')
        self.assertEqual(set(defs), {'konsole', 'wezterm', 'kitty', 'alacritty', 'ghostty', 'freya'})
        self.assertEqual(defs['freya'][1](['a', 'b'], '/c', 100, 30, MARCA), ['/med/freya-term', '-e', 'a', 'b'])
        self.assertFalse(defs['freya'][0]())
        for nombre, (_, orden, _, _) in defs.items():
            self.assertEqual(orden(['uno', 'dos'], '/c', 100, 30, MARCA)[-2:], ['uno', 'dos'], nombre)

    def test_entorno_limpio(self):
        self.assertEqual(m.entorno_limpio({'CLAUDECODE': '1', 'WEZTERM_PANE': '1', 'PATH': '/p'}), {'PATH': '/p'})

    def test_mod_dir(self):
        ruta = os.path.join(self.tmp, 'copia')
        with self.assertRaisesRegex(ValueError, 'ETIQUETA=RUTA'):
            m.leer_mods([ruta])
        with self.assertRaisesRegex(ValueError, 'no es una copia del Mod'):
            m.leer_mods([f'x={ruta}'])
        os.makedirs(os.path.join(ruta, '.claude-plugin'))
        with open(os.path.join(ruta, '.claude-plugin/plugin.json'), 'w') as f:
            f.write('{"name": "gvterm"}')
        self.assertEqual(m.leer_mods([f'x={ruta}']), [('x', ruta)])
        with self.assertRaisesRegex(ValueError, 'repetida'):
            m.leer_mods([f'x={ruta}', f'x={ruta}'])


def muestra(pss, valida=True, pico=None):
    if not valida:
        return {'valida': False, 'motivo': 'claude salió antes de tiempo'}
    return {'valida': True, 'motivo': None, 'pss': pss, 'privada': pss, 'pico': pico or pss, 'tamano': '100x30',
            'grupos': {g: 0 for g in m.GRUPOS}, 'ordenes': {'git': 2},
            'procesos': [{'grupo': 'claude', 'nombre': 'claude', 'pss': pss, 'pico': pss}]}


class TestInforme(unittest.TestCase):
    def test_mediana_rango_y_ruido(self):
        sin = m.agregar([muestra(1000), muestra(1200), muestra(1100), muestra(0, valida=False)])
        self.assertEqual(sin['pss'], {'mediana': 1100, 'min': 1000, 'max': 1200})
        self.assertEqual((sin['validas'], sin['total']), (3, 4))
        cerca = m.agregar([muestra(1150), muestra(1250)])
        lejos = m.agregar([muestra(3000), muestra(3100)])
        self.assertEqual(m.diferencia(sin, cerca), (100, True))
        self.assertEqual(m.diferencia(sin, lejos), (1950, False))
        self.assertIsNone(m.diferencia(sin, m.agregar([muestra(3000)]))[1])

    def test_informe(self):
        nada = m.agregar([muestra(0, valida=False)])
        resultados = {'konsole': {'sin mod': m.agregar([muestra(1024), muestra(1024)]),
                                  'mod repo (full)': m.agregar([muestra(1024), muestra(2048)])},
                      'kitty': {'sin mod': nada, 'mod repo (full)': nada}}
        texto = m.informe({'maquina': {'CPU': 'x'}, 'parametros': 'p', 'saltados': ['freya'],
                           'resultados': resultados})
        for trozo in ('| konsole | mod repo (full) | 0.5 | 0.5 | dentro del ruido', '| kitty | sin mod | 0/1 |',
                      'freya: no está en la máquina', 'kitty, sin mod: claude salió antes', 'git x2'):
            self.assertIn(trozo, texto)


if __name__ == '__main__':
    unittest.main()
