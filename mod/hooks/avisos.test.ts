import { expect, mock } from 'claude-code/testing'
import { test } from './plazo'
import { alertasMaquina, type Alertas } from './register'

// T68: los Avisos de la Máquina (RAM, disco, batería y temperaturas en magenta).

const GIB = 1024 ** 3
const NADA = { ram: null, swap: null, home: null, tmp: null, bateria: null, red: null, gpu: null }
const SIN_TEMP = { cpu: null, gpu: null }
const ram = (pct: number) => ({ ...NADA, ram: { usada: pct, total: 100 } })
const disco = (pct: number, libre = 10 * GIB) => ({ pct, libre })

// Pasa las lecturas, separadas 10 s, y dice qué avisa cada una.
function pasar(lecturas: [Parameters<typeof alertasMaquina>[0], Parameters<typeof alertasMaquina>[1]?][], cada = 10_000) {
  let estado: Alertas = {}
  return lecturas.map(([m, temp], i) => {
    const r = alertasMaquina(m, temp ?? SIN_TEMP, estado, i * cada)
    estado = r.estado
    return r.avisos
  })
}

test('T68: dos lecturas seguidas en magenta avisan y una sola no', () => {
  expect(pasar([[ram(95)], [ram(96)]])).toEqual([[], ['ram']])
  expect(pasar([[ram(96)], [ram(50)], [ram(96)]])).toEqual([[], [], []])
})

test('T68: una ráfaga de lecturas no cuenta como la segunda', () => {
  expect(pasar([[ram(96)], [ram(96)], [ram(96)]], 100)).toEqual([[], [], []])
})

test('T68: no repite en magenta ni en ámbar y se rearma al volver a verde', () => {
  const l = (...p: number[]) => pasar(p.map(x => [ram(x)]))
  expect(l(96, 96, 96, 90, 96, 96)).toEqual([[], ['ram'], [], [], [], []])
  expect(l(96, 96, 84, 96, 96)).toEqual([[], ['ram'], [], [], ['ram']])
})

test('T68: la temperatura avisa desde 95 °C y se rearma bajo 85 °C', () => {
  const l = (...c: number[]) => pasar(c.map(x => [NADA, { cpu: x, gpu: null }]))
  expect(l(94, 94)).toEqual([[], []])
  expect(l(95, 95, 85, 95, 95, 84, 95, 95)).toEqual([[], ['cpu'], [], [], [], [], [], ['cpu']])
})

test('T68: cada disco y cada sensor avisa y se rearma por su cuenta', () => {
  const lleno = { ...NADA, home: disco(97), tmp: disco(50) }
  const dos = { ...NADA, home: disco(97), tmp: disco(10, GIB / 4) }
  expect(pasar([[lleno], [dos], [dos]])).toEqual([[], ['home'], ['tmp']])
  expect(pasar([[NADA, { cpu: 96, gpu: 40 }], [NADA, { cpu: 96, gpu: 96 }], [NADA, { cpu: 96, gpu: 96 }]]))
    .toEqual([[], ['cpu'], ['gpu']])
})

test('T68: la batería cargando no avisa, y sin cargar en 10 % sí', () => {
  const bat = (pct: number, carga: boolean) => ({ ...NADA, bateria: { pct, carga } })
  expect(pasar([[bat(5, true)], [bat(5, true)]])).toEqual([[], []])
  expect(pasar([[bat(10, false)], [bat(10, false)], [bat(9, true)], [bat(9, false)], [bat(9, false)]]))
    .toEqual([[], ['bateria'], [], [], ['bateria']])
})

test('T68: una lectura desconocida no avisa ni rearma', () => {
  expect(pasar([[NADA], [NADA]])).toEqual([[], []])
  expect(pasar([[ram(96)], [ram(96)], [NADA], [ram(96)], [ram(96)]])).toEqual([[], ['ram'], [], [], []])
})

// Con el Mod entero. `session.usage` falla: los Avisos de la Máquina no dependen de ello.
function montar($: any, on: any) {
  const reloj = mock.clock(on, { now: 1_000_000 })
  const estado = { temp: 'k10temp 96000\n', libreMem: 1, idioma: 'es', procesos: null as string | null, lecturas: 0 }
  const toasts: string[] = []
  on('store.get', () => ({ value: estado.idioma }) as any)
  on('ui.invalidate', () => ({ value: undefined }) as any)
  on('ui.panes', () => ({ value: [] }) as any)
  on('ui.toast', (_: any, ev: any) => { toasts.push(JSON.stringify(ev)); return { value: undefined } as any })
  on('agent.list', () => ({ value: [] }) as any)
  on('process.run', (_: any, ev: any) => {
    const maquina = ev.argv[0] === 'sh' && ev.argv[2].includes('/proc/meminfo')
    const sensores = ev.argv[0] === 'sh' && ev.argv[2].includes('hwmon')
    const stdout = maquina ? `mem MemTotal 100\nmem MemAvailable ${estado.libreMem}\n` : sensores ? estado.temp : ''
    if (ev.argv[0] === 'sh' && ev.argv[2].includes('CLAUDE_PID')) {
      estado.lecturas++
      return { value: { exitCode: estado.procesos === null ? 1 : 0, stdout: estado.procesos ?? '', stderr: '' } } as any
    }
    return { value: { exitCode: sensores && !stdout ? 1 : 0, stdout, stderr: '' } } as any
  })
  on('session.usage', () => { throw new Error('sin cifras') })
  on('turn.complete', () => ({ text: '' }) as any)
  return { reloj, estado, toasts, turno: () => $.turn.complete({ answer: '' } as any) }
}

test('T68: avisa con qué, cuánto y una pista, una vez, sin cifras de uso', async ($, on) => {
  const m = montar($, on)
  await m.turno()
  await m.turno()
  expect(m.toasts).toEqual([])
  await m.reloj.advance(10_000)
  await m.turno()
  await m.reloj.advance(10_000)
  await m.turno()
  const todo = m.toasts.join('\n')
  expect(m.toasts.length).toBe(2)
  expect(todo).toContain('RAM al 99 %: cierra lo que no uses')
  expect(todo).toContain('CPU a 96 °C: para o aligera')
  expect(todo).toContain('15000')
})

test('T68: una lectura de sensores fallida no cuenta como segunda', async ($, on) => {
  const m = montar($, on)
  m.estado.libreMem = 50
  await m.turno()
  m.estado.temp = ''
  await m.reloj.advance(10_000)
  await m.turno()
  expect(m.toasts).toEqual([])
})

// Un proceso como lo lee LEER_PROCESOS: tras `comm`, el estado, el ppid y, en los campos 14, 15, 22 y 24, ticks, inicio y
// páginas de RAM.
function proceso(pid: number, nombre: string, mib: number, args: string) {
  const f = Array(22).fill(0)
  f[0] = 'S'
  f[1] = 1
  f[21] = mib * 256
  return `ps ${pid} ${pid} (${nombre}) ${f.join(' ')}\ncmd ${pid} ${args}`
}

// Con la Vista General no se leen procesos: el aviso de RAM los lee él, y mira todos, no solo los de la Sesión.
async function cruzar(m: ReturnType<typeof montar>) {
  m.estado.temp = 'k10temp 40000\n'
  await m.turno()
  expect(m.estado.lecturas).toBe(0)
  await m.reloj.advance(10_000)
  await m.turno()
  await m.reloj.advance(10_000)
  await m.turno()
  return m.toasts.join('\n')
}

test('T68: el aviso de RAM nombra el proceso que más usa, aunque no sea de la Sesión', async ($, on) => {
  const m = montar($, on)
  m.estado.procesos = ['up 1000', 'root 10 self 99', 'page 4096', proceso(10, 'claude', 500, 'claude'),
    proceso(300, 'firefox', 3072, '/usr/lib/firefox/firefox')].join('\n') + '\n'
  const todo = await cruzar(m)
  expect(todo).toContain('RAM al 99 % (lo que más usa: firefox, 3.0 GiB): cierra lo que no uses')
  expect(m.toasts.length).toBe(1)
  expect(m.estado.lecturas).toBe(1)
})

test('T68: si no se leen los procesos, el aviso de RAM sale sin el nombre', async ($, on) => {
  const m = montar($, on)
  expect(await cruzar(m)).toContain('RAM al 99 %: cierra lo que no uses')
})
