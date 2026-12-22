import { expect, mock } from 'claude-code/testing'
import { test } from './plazo'
import { parsearProcesos, elegirProcesos, medirTareas, muestraDe, lineaMuestra, LEER_VIGILANCIA } from './register'

// T60: los procesos del sistema en la Vista Procesos. El doble responde lo que diría el script de lectura en Linux.

// Una línea de /proc/<pid>/stat: pid (comm) estado ppid ... utime(14) stime(15) ... starttime(22) vsize rss(24).
const stat = (pid: number, comm: string, ppid: number, ticks: number, inicio: number, rssPaginas: number) => {
  const campos = ['S', ppid, 0, 0, 0, 0, 0, 0, 0, 0, 0, ticks, 0, 0, 0, 0, 0, 0, 0, inicio, 0, rssPaginas]
  return `${pid} (${comm}) ${campos.join(' ')}`
}
const MIB_PAGINAS = 256 // 1 MiB en páginas de 4 KiB

const proc = (pid: number, comm: string, ppid: number, ticks: number, inicio: number, mib: number, args = '') =>
  `ps ${pid} ${stat(pid, comm, ppid, ticks, inicio, mib * MIB_PAGINAS)}\ncmd ${pid} ${args}`

const SALIDA = [
  'up 1000.50', 'root 10 self 99',
  proc(10, 'claude', 1, 5000, 100, 300, 'claude'),
  proc(11, 'cargo', 10, 600, 50000, 80, 'cargo test'),
  proc(12, 'rustc', 11, 300, 60000, 400, 'rustc'),
  proc(99, 'sh', 10, 0, 99000, 1, 'sh -c'),
  proc(200, 'ollama', 1, 100, 1000, 2000, 'ollama serve'),
  proc(201, 'python3', 1, 100, 1000, 50, 'python3 grun'),
  proc(300, 'firefox', 1, 100, 1000, 900, 'firefox'),
  proc(400, 'a b', 12, 0, 90000, 5, 'sleep'),
].join('\n') + '\n'

test('T60: el parseo lee comm con espacios, RSS en bytes y los pid de la lectura', () => {
  const l = parsearProcesos(SALIDA)
  expect(l.up).toBe(1000.5)
  expect(l.root).toBe(10)
  expect(l.self).toBe(99)
  const p = l.procs.find(x => x.pid === 400)!
  expect(p.nombre).toBe('a b')
  expect(p.ppid).toBe(12)
  expect(l.procs.find(x => x.pid === 12)!.rss).toBe(400 * 1024 * 1024)
})

test('T60: un stat roto se salta sin tirar la lectura', () => {
  const l = parsearProcesos('up 5\nroot 1 self 2\nps 7 basura\nps 8 8 (x) S 1\n' + proc(9, 'ok', 1, 1, 1, 1))
  expect(l.procs.map(x => x.pid)).toEqual([9])
})

test('T60: salen los descendientes de Claude Code y los servicios conocidos, sin este sh ni lo demás', () => {
  const r = elegirProcesos(parsearProcesos(SALIDA), 0, null)
  expect(r.map(x => x.pid).sort()).toEqual([11, 12, 200, 201, 400].sort())
  expect(r.find(x => x.pid === 200)!.servicio).toBe(true)
  expect(r.find(x => x.pid === 12)!.servicio).toBe(false)
  // De más RAM a menos.
  expect(r[0]!.pid).toBe(200)
})

test('T60: la CPU sale de dos lecturas y sin la anterior es null; el tiempo, desde que arrancó', () => {
  const l = parsearProcesos(SALIDA)
  expect(elegirProcesos(l, 0, null).find(x => x.pid === 12)!.cpu).toBeNull()
  const antes = { t: 0, ticks: new Map([[12, { ticks: 100, inicio: 60000 }]]) }
  const p = elegirProcesos(l, 4000, antes).find(x => x.pid === 12)!
  expect(Math.round(p.cpu!)).toBe(50) // 200 ticks en 4 s = 2 s de CPU en 4 s
  expect(Math.round(p.tiempo)).toBe(400_500)
  // Dos lecturas a menos de 1 s: sin tasa.
  expect(elegirProcesos(l, 500, antes).find(x => x.pid === 12)!.cpu).toBeNull()
  // T61: un pid reutilizado (otro inicio) no hereda los ticks del anterior.
  const otro = { t: 0, ticks: new Map([[12, { ticks: 100, inicio: 59999 }]]) }
  expect(elegirProcesos(l, 4000, otro).find(x => x.pid === 12)!.cpu).toBeNull()
  // El mismo caso con el inicio de siempre sí da tasa: lo único que cambia es el inicio.
  const mismo = { t: 0, ticks: new Map([[12, { ticks: 100, inicio: 60000 }]]) }
  expect(Math.round(elegirProcesos(l, 4000, mismo).find(x => x.pid === 12)!.cpu!)).toBe(50)
})

test('T60: sin uptime o sin raíz no hay procesos', () => {
  expect(elegirProcesos(parsearProcesos('root 1 self 2\n' + proc(3, 'x', 1, 1, 1, 1)), 0, null)).toEqual([])
  expect(elegirProcesos(parsearProcesos(''), 0, null)).toEqual([])
})

const pane = (cols = 140) => ({ plugin: 'gvterm', component: 'Pane', requestId: 'gvterm', surface: 'terminal',
  props: { title: 'x', isFocused: false, bodyColumns: cols, placement: 'full', scroll: { offset: 0, bodyRows: 80 }, view: {} } }) as any

function montar($: any, on: any, estado: { salida: string; codigo: number; lanzados: string[][]; falla?: boolean; antes?: number[] }, idioma = 'es') {
  const reloj = mock.clock(on, { now: 1_000_000 })
  let abierto = false
  on('command.register', () => ({ value: { command: 'gvterm' } }))
  on('store.get', () => ({ value: idioma }) as any)
  on('store.set', () => ({ value: undefined }) as any)
  on('ui.open', () => { abierto = true; return { value: { isPlaced: true } } })
  on('ui.panes', () => ({ value: abierto ? [{ id: 'gvterm' }] : [] }) as any)
  on('ui.close', () => { abierto = false; return { value: undefined } as any })
  on('ui.invalidate', () => ({ value: undefined }) as any)
  on('ui.toast', () => ({ value: undefined }) as any)
  on('agent.list', () => ({ value: [] }) as any)
  on('process.run', (_: any, ev: any) => {
    estado.lanzados.push(ev.argv)
    const mio = ev.argv[0] === 'sh' && ev.argv[2].includes('/proc/uptime')
    if (mio && estado.falla) throw new Error('sin lectura')
    return { value: { exitCode: mio ? estado.codigo : 0, stdout: mio ? estado.salida : '', stderr: '' } } as any
  })
  on('session.usage', () => ({ value: { context: { percent: 1, tokens: 1, window: 100 }, cost: { usd: 0 }, rateLimits: [] } }) as any)
  on('turn.complete', () => ({ text: '' }) as any)
  const ver = async () => {
    await $.turn.complete({ answer: '' } as any)
    await $.command.run({ command: 'gvterm', args: 'procesos' } as any)
    const v = await $.ui.mount(pane())
    const t = ((await v.findAll({ type: 'Text' })) as any[]).map(x => x.text as string)
    await v.unmount()
    return t
  }
  return Object.assign(ver, { reloj })
}

test('T60: la Vista Procesos enseña la sección con RAM, CPU y tiempo, y marca los servicios', async ($, on) => {
  const e = { salida: SALIDA, codigo: 0, lanzados: [] as string[][] }
  const ver = montar($, on, e)
  const t = await ver()
  expect(t).toContain('Procesos de la sesión y servicios')
  expect(t).toContain('rustc (12)')
  expect(t).toContain('◇ ollama (200)')
  expect(t.some(x => x.includes('400 MiB'))).toBe(true)
  expect(t.some(x => x.includes('2.0 GiB'))).toBe(true)
  expect(t.join('|')).not.toContain('firefox')
})

test('T61: con 56 columnas las cifras de un proceso no encogen ni pasan a otra línea; cede el nombre', async ($, on) => {
  const ver = montar($, on, { salida: SALIDA, codigo: 0, lanzados: [] })
  await ver()
  const p = pane()
  p.props.bodyColumns = 56
  const v = await $.ui.mount(p)
  const fijas = ((await v.findAll({ type: 'Box' })) as any[]).filter(x => x.props?.flexShrink === 0).map(x => x.text as string)
  await v.unmount()
  expect(fijas.some(x => x.includes('400 MiB'))).toBe(true)
})

// T82 punto 13: el texto de las cifras queda entero en una sola línea (RAM, CPU y tiempo), no solo sin encoger.
test('T82: con 56 columnas el texto de las cifras queda entero en una línea', async ($, on) => {
  const ver = montar($, on, { salida: SALIDA, codigo: 0, lanzados: [] })
  await ver()
  const v = await $.ui.mount(pane(56))
  const cifras = ((await v.findAll({ type: 'Box' })) as any[]).filter(x => x.props?.flexShrink === 0).map(x => x.text as string)
  await v.unmount()
  const fila = cifras.find(x => x.includes('400 MiB'))!
  expect(fila.trim()).toMatch(/^400 MiB +— +6m40$/) // sin «…» ni salto de línea
})

// T82 punto 13: con la Vista sin filas hay un mínimo de filas; se comprueba el texto pintado, no la altura.
test('T82: la Vista Procesos sin filas pinta su aviso y ninguna sección, también con 56 columnas', async ($, on) => {
  const ver = montar($, on, { salida: 'up 1000\nroot 10 self 99\n' + proc(10, 'claude', 1, 0, 100, 1) + '\n', codigo: 0, lanzados: [] })
  const t = await ver()
  expect(t.join(' ')).toContain('Nada en segundo plano')
  expect(t).not.toContain('Procesos de la sesión y servicios')
  const v = await $.ui.mount(pane(56))
  const t56 = ((await v.findAll({ type: 'Text' })) as any[]).map(x => x.text as string)
  await v.unmount()
  expect(t56.join(' ')).toContain('Nada en segundo plano')
  expect(t56.join(' ')).not.toContain('…')
})

test('T60: en inglés', async ($, on) => {
  const ver = montar($, on, { salida: SALIDA, codigo: 0, lanzados: [] })
  await $.command.run({ command: 'gvterm-lang', args: 'en' } as any)
  const t = await ver()
  expect(t).toContain('Session processes and services')
  expect(t).toContain('Process')
  await $.command.run({ command: 'gvterm-lang', args: 'es' } as any)
})

test('T60: con más de 12 procesos salen 12 y «+N más»', async ($, on) => {
  const muchos = ['up 1000', 'root 10 self 99', proc(10, 'claude', 1, 1, 1, 1)]
  for (let i = 0; i < 20; i++) muchos.push(proc(100 + i, 'w' + i, 10, 1, 1, 1 + i))
  const ver = montar($, on, { salida: muchos.join('\n') + '\n', codigo: 0, lanzados: [] })
  const t = await ver()
  expect(t.filter(x => /^w\d+ \(\d+\)$/.test(x)).length).toBe(12)
  expect(t).toContain('+8 más')
})

const sinSeccion = (salida: string, codigo: number) => async ($: any, on: any) => {
  const t = await montar($, on, { salida, codigo, lanzados: [] })()
  expect(t).not.toContain('Procesos de la sesión y servicios')
  expect(t.join(' ')).toContain('Nada en segundo plano')
}
test('T60: una lectura que sale con error no rompe la vista ni deja la sección', sinSeccion('', 1))
test('T60: una lectura con basura no rompe la vista ni deja la sección', sinSeccion('basura\n\0\nps x y\n', 0))

test('T60: la lectura lanza un solo proceso por ciclo y no para ninguno', async ($, on) => {
  const e = { salida: SALIDA, codigo: 0, lanzados: [] as string[][] }
  const ver = montar($, on, e)
  await ver()
  const mios = e.lanzados.filter(a => a[2]?.includes('/proc/uptime'))
  expect(mios.length).toBe(1)
  expect(mios[0]![0]).toBe('sh')
  // Solo lee: ni kill, ni pkill, ni señales.
  expect(mios[0]![2]).not.toMatch(/\bkill|pkill|\bcat\b|(^|[;|&]\s*)ps\b/)
  // El script sin pipes ni subprocesos por pid: nada de $(...) dentro del bucle.
  expect(mios[0]![2].split('for d in')[1]).not.toMatch(/\$\(|[^|]\|[^|]/)
})

// T60: reconocer servicios por el programa (o el script de un intérprete), no por cualquier palabra de la línea.
test('T60: esServicio no confunde un editor o un grep con un servicio', () => {
  const sal = (comm: string, args: string) => elegirProcesos(parsearProcesos(`up 1000\nroot 1 self 2\n${proc(5, comm, 3, 0, 0, 1, args)}\n`), 0, null)
  for (const [c, a] of [['vim', 'vim grun'], ['less', 'less gimg'], ['grep', 'grep gvoice'], ['pgrep', 'pgrep ollama']]) expect(sal(c, a)).toHaveLength(0)
  // Con espacios, con NUL (dash) y pegados sin separador (bash descarta los NUL).
  for (const [c, a] of [['python3', 'python3 /x/grun'], ['node', 'node /x/gvoice.js'], ['ollama', 'ollama serve'], ['python3', 'python3\0/x/grun\0'], ['python3', 'python3/x/grun']]) expect(sal(c, a)).toHaveLength(1)
})

test('T88: `python3 -m gvig` cuelga de la máquina y sale como servicio `gvig`, con NUL y pegado', () => {
  const sal = (args: string) => elegirProcesos(parsearProcesos(`up 1000\nroot 1 self 2\n${proc(5, 'python3', 3, 0, 0, 1, args)}\n`), 0, null)
  for (const a of ['python3\0-m\0gvig\0', '/usr/bin/python3\0-m\0gvig\0serve\0--port\0' + '8737\0', 'python3 -m gvig', '/usr/bin/python3-mgvigserve--port8737--langes', 'python3-mgvig']) {
    expect(sal(a).map(x => [x.nombre, x.servicio])).toEqual([['gvig', true]])
  }
  for (const a of ['python3\0-m\0gvigx\0', 'python3-mgvigilante', 'python3\0-m\0pytest\0gvig\0']) expect(sal(a)).toHaveLength(0)
})

test('T88: la `gvig` instalada (`python3 -c BOOT gvig`) sale como servicio `gvig`; otro `python -c` no cambia', () => {
  const sal = (args: string) => elegirProcesos(parsearProcesos(`up 1000\nroot 1 self 2\n${proc(5, 'python3', 3, 0, 0, 1, args)}\n`), 0, null)
  const boot = 'import sys,os;r=os.path.realpath;sys.path[:]=[r(p) for p in sys.path if p and p!=os.curdir];import runpy;runpy.run_module(sys.argv.pop(1),run_name=__name__,alter_sys=True)'
  for (const [a, n] of [[['python3', '-c', boot, 'gvig', 'serve', '--port', '8737'], 'gvig'], [['/usr/bin/python3', '-c', boot, 'gimg', 'serve'], 'gimg']] as const) {
    for (const args of [a.join('\0') + '\0', a.join('')]) expect(sal(args).map(x => [x.nombre, x.servicio])).toEqual([[n, true]])
  }
  for (const a of [['python3', '-c', boot, 'pytest', 'gvig'], ['python3', '-c', 'print(1)', 'gvig']]) {
    for (const args of [a.join('\0') + '\0', a.join('')]) expect(sal(args)).toHaveLength(0)
  }
})

test('T91: LEER_VIGILANCIA pillada en marcha no sale, ni sus hijos, con NUL y pegada', () => {
  for (const args of [`sh\0-c\0${LEER_VIGILANCIA}\0sh\0`, `sh-c${LEER_VIGILANCIA}sh`, `/bin/sh -c ${LEER_VIGILANCIA} sh`]) {
    expect(sesion(proc(11, 'sh', 10, 0, 0, 1, args), proc(12, 'tail', 11, 0, 0, 1, 'tail x'), proc(13, 'sh', 10, 0, 0, 1, 'sh-cecho d=1')).map(p => p.pid)).toEqual([13])
  }
})

// Las dos formas de la línea: con NUL y con los argumentos pegados (bash los descarta).
const servicios = (args: string) => elegirProcesos(parsearProcesos(`up 1000\nroot 1 self 2\n${proc(5, 'python3', 3, 0, 0, 1, args)}\n`), 0, null).map(x => [x.nombre, x.servicio])

test('T91: la `grun` instalada (`python3 -c BOOT <raíz>`) sale como servicio `grun`', () => {
  const boot = "import sys; root = sys.argv.pop(1); sys.path[:] = [root] + [p for p in sys.path if p]; import runpy; runpy.run_module('grun', run_name='__main__', alter_sys=True)"
  for (const a of [['python3', '-c', boot, '/home/x/galivelop-runtime', 'hold', '--', 'sleep', '9'], ['/usr/bin/python3.13', '-c', boot, '/opt/rt', 'status', '--json'], ['python3', '-c', boot, '/opt/rt']]) {
    for (const args of [a.join('\0') + '\0', a.join('')]) expect(servicios(args)).toEqual([['grun', true]])
  }
  const otro = boot.replace("'grun'", "'grunt'")
  for (const a of [['python3', '-c', otro, '/opt/rt'], ['python3', '-c', `print("${boot}")#`, '/opt/rt']]) {
    for (const args of [a.join('\0') + '\0', a.join('')]) expect(servicios(args)).toHaveLength(0)
  }
})

test('T91: `python3 -m grun` sale como servicio `grun`; otro módulo que empieza igual, no', () => {
  for (const a of ['python3\0-m\0grun\0', 'python3\0-m\0grun\0hold\0--\0x\0', 'python3 -m grun status', 'python3-mgrun', 'python3-mgrunstatus--json', '/usr/bin/python3-mgrunhold--x']) {
    expect(servicios(a)).toEqual([['grun', true]])
  }
  for (const a of ['python3\0-m\0grunt\0', 'python3-mgrunner', 'python3\0-m\0pytest\0grun\0']) expect(servicios(a)).toHaveLength(0)
})

test('T91: con los argumentos pegados, una ruta o una URL detrás no se vuelve el nombre', () => {
  const n = (comm: string, args: string) => sesion(proc(11, comm, 10, 0, 0, 1, args)).map(p => p.nombre)
  expect(n('git-remote-http', '/usr/lib/git-core/git-remote-httpsoriginhttps://example.com/o/r.git')).toEqual(['git-remote-http'])
  expect(n('bash', 'bash/home/u/proyecto')).toEqual(['bash'])
  expect(n('bash', '/bin/bash/home/u/proyecto')).toEqual(['bash'])
  expect(n('tail', 'tail/var/log/syslog')).toEqual(['tail'])
  // La ruta del programa y el script de un intérprete siguen.
  expect(n('code', '/usr/share/code/code')).toEqual(['/usr/share/code/code'])
  expect(n('galivelop-termi', '/opt/galivelop-terminal/bin/galivelop-terminal')).toEqual(['/opt/galivelop-terminal/bin/galivelop-terminal'])
  expect(n('bash', 'bash/home/u/arranca.sh')).toEqual(['bash/home/u/arranca.sh'])
  expect(n('python3', 'python3/usr/bin/meson')).toEqual(['python3/usr/bin/meson'])
  // Un hilo con otro nombre: `comm` no está en la línea.
  expect(n('MainThread', 'node/home/u/s/server.js--token/abc')).toEqual(['server.js'])
  expect(n('MainThread', 'node/home/u/app/server--token/abc')).toEqual(['MainThread'])
})

// ── T61: los 7 leves de T60 y los procesos de contenedor ────────────────────────────────────────────────────────

test('T61: `up`, `root` y `page` solo valen una vez y en su línea; un argumento no los falsifica', () => {
  const l = parsearProcesos(['up 5', 'root 10 self 99', 'page 4096', proc(7, 'x', 10, 1, 1, 1, 'x\nroot 1 self 2\nup 1\npage 65536'),
    'root 1 self 2', 'up 1', 'page 65536', 'ctr 7'].join('\n'))
  expect([l.up, l.root, l.self, l.pagina]).toEqual([5, 10, 99, 4096])
  expect(l.contenedor).toEqual([]) // `ctr` después de un `ps` no es del script
  expect(parsearProcesos('up 5\nroot x self y\n').root).toBeNull()
})

test('T61: con root <= 1 (Claude Code murió) no hay Sesión: solo los servicios', () => {
  const s = (root: number) => elegirProcesos(parsearProcesos(`up 1000\nroot ${root} self 99\n` +
    [proc(11, 'firefox', 1, 1, 1, 1), proc(12, 'cargo', 11, 1, 1, 1), proc(200, 'ollama', 1, 1, 1, 1, 'ollama serve')].join('\n') + '\n'), 0, null)
  expect(s(1).map(x => x.pid)).toEqual([200])
  expect(s(0).map(x => x.pid)).toEqual([200])
  expect(s(11).map(x => x.pid).sort()).toEqual([12, 200])
})

test('T61: la RAM usa el tamaño de página de la lectura; sin él o raro, 4 KiB', () => {
  const con = (pg: string) => parsearProcesos(`up 1\nroot 10 self 99\n${pg}${proc(11, 'x', 10, 1, 1, 1)}\n`).procs[0]!.rss
  expect(con('page 16384\n')).toBe(256 * 16384)
  expect(con('page 65536\n')).toBe(256 * 65536)
  expect(con('')).toBe(256 * 4096)
  expect(con('page 0\n')).toBe(256 * 4096)
  expect(con('page abc\n')).toBe(256 * 4096)
})

test('T61: un primer argumento con espacios sale entero (con NUL), y pegados sigue en el último "/"', () => {
  const sal = (args: string) => elegirProcesos(parsearProcesos(`up 1000\nroot 1 self 2\n${proc(5, 'python3', 3, 0, 0, 1, args)}\n`), 0, null)
  expect(sal('/opt/My App/grun\0--x\0')).toHaveLength(1)
  expect(sal('python3\0/opt/My App/gimg.py\0')).toHaveLength(1)
  const r = elegirProcesos(parsearProcesos(`up 1000\nroot 10 self 2\n${proc(5, 'foo', 10, 0, 0, 1, '/opt/My App/foo\0--x\0')}\n`), 0, null)
  expect(r[0]!.nombre).toBe('/opt/My App/foo')
})

const sesion = (...extra: string[]) => elegirProcesos(parsearProcesos(`up 1000\nroot 10 self 99\n${proc(10, 'claude', 1, 0, 100, 1)}\n${extra.join('\n')}\n`), 0, null)

test('T61: un intérprete con una opción pegada sale con su nombre de proceso', () => {
  const n = (comm: string, args: string) => sesion(proc(11, comm, 10, 0, 0, 1, args)).map(p => p.nombre)
  expect(n('python3', 'python3-cimport time; x=1')).toEqual(['python3'])
  expect(n('bash', '/bin/bash-csource /home/x/snap.sh')).toEqual(['bash'])
  expect(n('python3', 'python3/opt/x/grun')).toEqual(['python3/opt/x/grun'])
  expect(n('cargo', 'cargo test')).toEqual(['cargo'])
  expect(n('node', 'node /home/u/node-app/run.js')).toEqual(['/home/u/node-app/run.js'])
  expect(n('podman', 'podmanexec--interactive--workdir=/home/x/y')).toEqual(['podman'])
  expect(n('conmon', '/usr/bin/conmon--api-version1-b/run/x')).toEqual(['conmon'])
  expect(n('galivelop-termi', 'galivelop-terminal')).toEqual(['galivelop-terminal'])
})

test('T61: otra lectura del Mod en marcha no sale, ni sus hijos; un sh de la Sesión sí', () => {
  const guarda = '[ "$(uname -s)" = Linux ] || exit 0; x'
  for (const args of [`sh-c${guarda}`, `sh\0-c\0${guarda}\0`, `/bin/sh -c ${guarda}`, `bash\0-c\0${guarda}\0`, `/usr/bin/bash\0-c\0${guarda}`, `/usr/bin/bash-c${guarda}`]) {
    expect(sesion(proc(11, 'sh', 10, 0, 0, 1, args), proc(12, 'sed', 11, 0, 0, 1, 'sed x'), proc(13, 'sh', 10, 0, 0, 1, 'sh-cecho hola')).map(p => p.pid)).toEqual([13])
  }
})

test('T87: la lectura lanzada por un intermediario tampoco sale, ni el intermediario ni sus hijos; el sh de la Sesión que la contiene por otra cosa, sí', () => {
  const guarda = '[ "$(uname -s)" = Linux ] || exit 0; x'
  // Intermediario que lleva la orden en la suya (`timeout`, `nice`…), con y sin NUL, y en cadena.
  expect(sesion(proc(11, 'timeout', 10, 0, 0, 1, `timeout\x003\0sh\0-c\0${guarda}\0`), proc(12, 'sh', 11, 0, 0, 1, `sh\0-c\0${guarda}\0`),
    proc(13, 'sed', 12, 0, 0, 1, 'sed x')).map(p => p.pid)).toEqual([])
  expect(sesion(proc(11, 'nice', 10, 0, 0, 1, `nice timeout 3 sh -c ${guarda}`), proc(12, 'timeout', 11, 0, 0, 1, `timeout 3 sh -c ${guarda}`),
    proc(13, 'sh', 12, 0, 0, 1, `sh -c ${guarda}`)).map(p => p.pid)).toEqual([])
  // Uno que no la lleva se ve; la lectura que cuelga de él, no.
  expect(sesion(proc(11, 'sh', 10, 0, 0, 1, 'sh-crun.sh'), proc(12, 'sh', 11, 0, 0, 1, `sh\0-c\0${guarda}`), proc(13, 'sed', 12, 0, 0, 1, 'sed x')).map(p => p.pid)).toEqual([11])
})

test('T87: un `sh -c` de la Sesión que solo comparte el principio de la guarda se ve, con sus hijos', () => {
  const orden = 'sh\0-c\0[ "$(uname -s)" = Linux ] && cargo build\0'
  expect(sesion(proc(11, 'sh', 10, 0, 0, 1, 'sh-crun.sh'), proc(12, 'sh', 11, 0, 0, 1, orden), proc(13, 'cargo', 12, 0, 0, 1, 'cargo build')).map(p => p.pid).sort()).toEqual([11, 12, 13])
})

const contenedor = (extra: string[], ctr: number[]) => parsearProcesos(['up 1000', 'root 10 self 99', 'page 4096', ...ctr.map(c => `ctr ${c}`),
  proc(10, 'claude', 1, 0, 100, 1), proc(99, 'sh', 10, 0, 99000, 1), ...extra].join('\n') + '\n')

test('T61: un proceso de contenedor con CLAUDE_PID cuenta como de la Sesión, una vez, y con sus descendientes', () => {
  const l = contenedor([
    proc(11, 'conmon', 1, 0, 200, 1), proc(12, 'cargo', 11, 0, 300, 5), proc(13, 'rustc', 12, 0, 400, 9),
    proc(14, 'bash', 10, 0, 500, 2), // también cuelga de Claude Code y sale en la lista de `ctr`
  ], [12, 14, 10, 99])
  const r = elegirProcesos(l, 0, null)
  expect(r.map(x => x.pid).sort()).toEqual([12, 13, 14])
  expect(new Set(r.map(x => x.pid)).size).toBe(r.length)
  // Ni Claude Code ni el propio sh, aunque tengan CLAUDE_PID.
  expect(r.some(x => x.pid === 10 || x.pid === 99)).toBe(false)
})

test('T61: un proceso con CLAUDE_PID anterior a Claude Code (un pid de otra sesión) no cuenta', () => {
  const l = contenedor([proc(12, 'cargo', 1, 0, 50, 5), proc(13, 'rustc', 12, 0, 400, 9), proc(15, 'sh', 1, 0, 100, 1)], [12, 15])
  expect(elegirProcesos(l, 0, null)).toEqual([])
})

test('T61: sin Claude Code en la lectura los de contenedor no se cuentan; con root 1, tampoco', () => {
  const sinClaude = parsearProcesos(['up 1000', 'root 10 self 99', 'ctr 12', proc(12, 'cargo', 1, 0, 300, 5)].join('\n') + '\n')
  expect(elegirProcesos(sinClaude, 0, null)).toEqual([])
  const raiz1 = parsearProcesos(['up 1000', 'root 1 self 99', 'ctr 12', proc(1, 'init', 0, 0, 1, 1), proc(12, 'cargo', 1, 0, 300, 5)].join('\n') + '\n')
  expect(elegirProcesos(raiz1, 0, null)).toEqual([])
})

// Dos ciclos con el reloj avanzado: 10 s, 2 s de CPU de `cargo` (200 ticks) y un minuto más de vida.
const lectura = (ticks: number) => ['up 1000', 'root 10 self 99', proc(10, 'claude', 1, 0, 100, 1), proc(11, 'cargo', 10, ticks, 50000, 80, 'cargo test')].join('\n') + '\n'

test('T61: la Vista enseña CPU y Tiempo con un segundo ciclo, y vuelve a «—» si la lectura falla en medio', async ($, on) => {
  const e = { salida: lectura(100), codigo: 0, lanzados: [] as string[][], falla: false }
  const ver = montar($, on, e)
  const t1 = await ver()
  expect(t1.some(x => / — +8m20$/.test(x))).toBe(true) // sin base, CPU sin cifra
  await ver.reloj.advance(10_000)
  e.salida = lectura(300)
  const t2 = await ver()
  expect(t2.some(x => / 20 % +8m20$/.test(x))).toBe(true)
  // Una lectura que falla borra la base: la siguiente no promedia sobre el hueco.
  e.falla = true
  await ver.reloj.advance(10_000)
  const t3 = await ver()
  expect(t3).not.toContain('cargo (11)')
  e.falla = false
  e.salida = lectura(900)
  await ver.reloj.advance(10_000)
  const t4 = await ver()
  expect(t4).toContain('cargo (11)')
  expect(t4.some(x => / — +8m20$/.test(x))).toBe(true)
})

test('T61: con process.run rechazado la Vista no se rompe ni deja la sección', async ($, on) => {
  const t = await montar($, on, { salida: SALIDA, codigo: 0, lanzados: [], falla: true })()
  expect(t).not.toContain('Procesos de la sesión y servicios')
  expect(t.join(' ')).toContain('Nada en segundo plano')
})

test('T61: con root 1 la Vista enseña solo los servicios', async ($, on) => {
  const t = await montar($, on, { salida: SALIDA.replace('root 10 self 99', 'root 1 self 99'), codigo: 0, lanzados: [] })()
  expect(t).toContain('◇ ollama (200)')
  expect(t.join('|')).not.toContain('rustc')
})

test('T61: dos cambios de Vista a la vez lanzan una sola lectura', async ($, on) => {
  const e = { salida: lectura(100), codigo: 0, lanzados: [] as string[][] }
  const ver = montar($, on, e)
  await ver.reloj.advance(0)
  await Promise.all([1, 2].map(() => $.command.run({ command: 'gvterm', args: 'procesos' } as any)))
  expect(e.lanzados.filter(a => a[2]?.includes('/proc/uptime')).length).toBe(1)
})

// T61 trozo B: tarea → árbol, contenedores y pico.
const tareas = (extra: string[], cab: string[] = []) => parsearProcesos(['up 1000', 'root 10 self 99', 'page 4096', ...cab,
  proc(10, 'claude', 1, 0, 100, 1), proc(99, 'sh', 10, 0, 99000, 1), ...extra].join('\n') + '\n')

test('T61: el parseo guarda task y hwm válidos, y descarta lo raro o repetido fuera de su sitio', () => {
  const l = tareas([proc(11, 'bash', 10, 0, 200, 1), 'task 11 b1', 'task 12 ../x', 'task 13 a b'], ['hwm 11 2048', 'hwm x 1'])
  expect([...l.tareas]).toEqual([[11, 'b1']])
  expect([...l.hwm]).toEqual([[11, 2048 * 1024]])
  // Un hwm después de los `ps` es contenido ajeno: no vale.
  expect(tareas([proc(11, 'bash', 10, 0, 200, 1), 'hwm 11 5']).hwm.size).toBe(0)
})

test('T61: el pico es el mayor entre la suma del árbol y el mayor VmHWM; dos tareas a la vez no se mezclan', () => {
  const l = tareas([
    proc(11, 'bash', 10, 0, 200, 10), 'task 11 b1', proc(12, 'cargo', 11, 0, 300, 20), proc(13, 'rustc', 12, 0, 400, 30),
    proc(21, 'bash', 10, 0, 500, 5), 'task 21 b2', proc(22, 'sleep', 21, 0, 600, 5),
  ], ['hwm 13 ' + 100 * 1024, 'hwm 22 ' + 6 * 1024])
  const m = medirTareas(l)
  const MIB = 1048576
  expect(m.get('b1')).toEqual({ ram: 60 * MIB, pico: 100 * MIB }) // VmHWM de un proceso mayor que la suma
  expect(m.get('b2')).toEqual({ ram: 10 * MIB, pico: 10 * MIB }) // la suma mayor que el VmHWM
  expect(m.size).toBe(2)
})

test('T61: sin lectura de VmHWM el pico es la suma, y una tarea cuyo hijo no cuelga de Claude Code no cuenta', () => {
  const l = tareas([proc(11, 'bash', 10, 0, 200, 10), 'task 11 b1', proc(30, 'bash', 1, 0, 300, 50), 'task 30 b9'])
  expect([...medirTareas(l).keys()]).toEqual(['b1'])
  expect(medirTareas(l).get('b1')!.pico).toBe(10 * 1048576)
  expect(medirTareas(parsearProcesos('up 1\nroot 1 self 2\n'))).toEqual(new Map())
})

test('T61: un proceso de contenedor va a la tarea con podman exec de arranque anterior más cercano', () => {
  const l = tareas([
    proc(11, 'bash', 10, 0, 200, 1), 'task 11 b1', proc(12, 'podman', 11, 0, 210, 1, 'podman\0exec\0-i\0c'),
    proc(21, 'bash', 10, 0, 500, 1), 'task 21 b2', proc(22, 'docker', 21, 0, 510, 1, 'docker exec c'),
    proc(40, 'conmon', 1, 0, 300, 1), proc(41, 'cargo', 40, 0, 301, 7), proc(42, 'rustc', 41, 0, 302, 9), // tras el exec de b1
    proc(50, 'cargo', 1, 0, 600, 3), // tras el de b2
    proc(60, 'cargo', 1, 0, 50, 99), // anterior a Claude Code: no cuenta
  ], ['ctr 41', 'ctr 50', 'ctr 60'])
  const m = medirTareas(l)
  const MIB = 1048576
  expect(m.get('b1')!.ram).toBe((1 + 1 + 7 + 9) * MIB)
  expect(m.get('b2')!.ram).toBe((1 + 1 + 3) * MIB)
  // Con los argumentos pegados (bash), como sale en la Deck.
  expect(medirTareas(tareas([proc(11, 'bash', 10, 0, 200, 1), 'task 11 b1', proc(12, 'podman', 11, 0, 210, 1, '/usr/bin/podmanexec--interactive--user=deck'),
    proc(41, 'perl', 1, 0, 301, 7)], ['ctr 41'])).get('b1')!.ram).toBe(9 * MIB)
  // Sin ningún exec en las tareas, el de contenedor no se asigna.
  expect(medirTareas(tareas([proc(11, 'bash', 10, 0, 200, 1), 'task 11 b1', proc(41, 'cargo', 1, 0, 301, 7)], ['ctr 41'])).get('b1')!.ram).toBe(MIB)
})

// T82 punto 12: bash descarta los NUL, así que tras `exec` puede venir pegado el nombre del contenedor.
test('T82: con los argumentos pegados, un exec sin opciones (dockerexecmictrsh) también es de contenedor', () => {
  const mem = (args: string) => medirTareas(tareas([proc(11, 'bash', 10, 0, 200, 1), 'task 11 b1', proc(12, 'docker', 11, 0, 210, 1, args),
    proc(41, 'perl', 1, 0, 301, 7)], ['ctr 41'])).get('b1')!.ram
  const MIB = 1048576
  expect(mem('dockerps-a')).toBe(2 * MIB) // no es un exec: el proceso del contenedor no se asigna
  for (const args of ['dockerexecmictrsh', '/usr/bin/podmanexecmictrsh', 'podmanexec--interactive', 'dockerexec-i'])
    expect(mem(args)).toBe(9 * MIB)
})

test('T67: la muestra en disco guarda el nombre corto, nunca la línea de órdenes pegada con sus rutas, URLs o claves', () => {
  const url = 'https://ejemplo.com/x.git?token=clave'
  const l = parsearProcesos([
    'up 1000.50', 'root 10 self 99',
    proc(10, 'claude', 1, 5000, 100, 300, 'claude'),
    proc(11, 'git-remote-http', 10, 1, 50000, 80, `/usr/lib/git-core/git-remote-httpsorigin${url}`),
    proc(12, 'bash', 10, 1, 50000, 40, `bash/usr/u/repo/pre-pushorigin${url}`),
    proc(13, 'python3', 10, 1, 50000, 20, 'python3-mgvigserve'),
  ].join('\n') + '\n')
  const m = muestraDe({ t: 1, maquina: { ram: null, swap: null, home: null, tmp: null, bateria: null, red: null, gpu: null } as any,
    temp: { cpu: null, gpu: null }, ctx: null, procesos: elegirProcesos(l, 0, null) })
  expect(m.procs.map(p => p.nombre)).toEqual(['git-remote-http', 'bash', 'gvig'])
  expect(lineaMuestra(m)).not.toMatch(/clave|https:|\/usr/)
})
