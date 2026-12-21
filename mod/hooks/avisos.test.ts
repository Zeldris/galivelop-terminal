import { expect, test, mock } from 'claude-code/testing'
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
  const estado = { temp: 'k10temp 96000\n', libreMem: 1, idioma: 'es' }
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
