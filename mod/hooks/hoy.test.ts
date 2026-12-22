import { expect, test, mock } from 'claude-code/testing'
import { diaLocal, filaHoy, gastoHoy, nuevoEstadoHoy, releerResumenesCon, textoHoy, type DepsHoy, type Resumen } from './register'

// T69, trozo B: la fila Hoy. El día se inyecta o se calcula con `diaLocal` (la misma zona que el mod) y el disco es falso.

const UTC = (t: number) => diaLocal(t, 0)
const T = Date.UTC(2026, 11, 21, 12)
const HOY = '2026-12-21'

test('hoy suma varios resúmenes; la media, los días anteriores con gasto', () => {
  const g = gastoHoy([{ [HOY]: 10, '2026-12-20': 4, '2026-12-19': 2 }, { [HOY]: 2.4, '2026-12-20': 2, '2026-12-10': 6 }], HOY)
  expect([g.hoy, g.media, g.ambar]).toEqual([12.4, (6 + 2 + 6) / 3, true])
})

test('la media: los 7 últimos días con gasto antes de hoy, sin días a 0 ni futuros', () => {
  const g: Record<string, number> = { [HOY]: 1, '2026-12-22': 500, '2026-12-20': 0 }
  for (let d = 10; d <= 19; d++) g[`2026-12-${d}`] = d
  expect(gastoHoy([g], HOY).media).toBe(16) // 13 a 19
})

test('con menos de 3 días con gasto no hay media ni ámbar', () => {
  const g = gastoHoy([{ [HOY]: 900, '2026-12-20': 1, '2026-12-19': 1, '2026-12-18': 0 }], HOY)
  expect([g.media, g.ambar]).toEqual([null, false])
  expect(gastoHoy([{ '2026-12-20': 1, '2026-12-19': 1, '2026-12-18': 1 }], HOY).media).toBe(1)
})

test('ámbar solo si hoy pasa de 1,5 veces la media', () => {
  const antes = { '2026-12-20': 2, '2026-12-19': 2, '2026-12-18': 2 }
  expect(gastoHoy([antes, { [HOY]: 3 }], HOY).ambar).toBe(false)
  expect(gastoHoy([antes, { [HOY]: 3.01 }], HOY).ambar).toBe(true)
})

test('sin gasto, no numéricos, negativos o claves que no son un día no cuentan', () => {
  const g = gastoHoy([undefined, null, 'x', 5, { [HOY]: '3' }, { [HOY]: -2 }, { [HOY]: NaN }, { [HOY]: Infinity }, { ayer: 9 }, { [HOY]: 1 }], HOY)
  expect([g.hoy, g.media]).toEqual([1, null])
})

test('el texto, en los dos idiomas, con y sin media', () => {
  expect(textoHoy({ hoy: 12.4, media: 9.1, ambar: false }, 'es')).toBe('hoy $12.40 · media $9.10')
  expect(textoHoy({ hoy: 12.4, media: 9.1, ambar: false }, 'en')).toBe('today $12.40 · avg $9.10')
  expect(textoHoy({ hoy: 0, media: null, ambar: false }, 'es')).toBe('hoy $0.00')
})

const DIR = '/estado/gvterm/resumenes'
const res = (gasto?: unknown, v = 1) => JSON.stringify({ v, id: 'x', inicio: 1, fin: 1, gasto })

function mundo(archivos: Record<string, { texto: string; mtimeMs: number }> = {}) {
  const arch = new Map(Object.entries(archivos))
  const w = { carpeta: true, falla: '' as '' | 'read' | 'list', puerta: null as Promise<void> | null, leidos: [] as string[] }
  const d: DepsHoy = {
    env: async n => n === 'XDG_STATE_HOME' ? '/estado' : null,
    fs: {
      exists: async p => p === DIR && w.carpeta,
      list: async () => {
        if (w.falla === 'list') throw new Error('EACCES')
        return [...arch].map(([name, x]) => ({ name, kind: 'file', size: 1, mtimeMs: x.mtimeMs }))
      },
      read: async p => {
        const n = p.slice(DIR.length + 1)
        w.leidos.push(n)
        if (w.puerta) await w.puerta
        if (w.falla === 'read') throw new Error('EACCES')
        return arch.get(n)!.texto
      },
    },
  }
  const st = nuevoEstadoHoy()
  const fila = (actual: Parameters<typeof filaHoy>[1] = null, t = T) => filaHoy(st, actual, t, UTC)
  return { d, arch, w, st, fila, releer: () => releerResumenesCon(d, st) }
}
const actual = (id: string, gasto: Record<string, number>) =>
  ({ ruta: `${DIR}/${id}.json`, resumen: { v: 1, id, inicio: T, fin: T, muestras: 1, gasto } as Resumen })

test('sin carpeta o sin resúmenes no hay fila', async () => {
  const x = mundo()
  x.w.carpeta = false
  await x.releer()
  expect(x.fila()).toBeNull()
  x.w.carpeta = true
  await x.releer()
  expect(x.fila()).toBeNull()
})

test('JSON roto y versión futura no cuentan; sin gasto hay fila a cero; los temporales no se leen', async () => {
  const x = mundo({ 'roto.json': { texto: '{no', mtimeMs: 1 }, 'futuro.json': { texto: res({ [HOY]: 9 }, 2), mtimeMs: 1 },
    'a.json.tmp': { texto: res({ [HOY]: 9 }), mtimeMs: 1 } })
  await x.releer()
  expect(x.fila()).toBeNull()
  x.arch.set('vacio.json', { texto: res(), mtimeMs: 1 })
  await x.releer()
  expect(x.fila()).toEqual({ hoy: 0, media: null, ambar: false })
  expect(x.w.leidos).not.toContain('a.json.tmp')
})

test('la sesión propia sale de memoria y su archivo no se cuenta dos veces', async () => {
  const x = mundo({ 'yo.json': { texto: res({ [HOY]: 3 }), mtimeMs: 1 }, 'otra.json': { texto: res({ [HOY]: 2 }), mtimeMs: 1 } })
  await x.releer()
  expect(x.fila(actual('yo', { [HOY]: 4 }))?.hoy).toBe(6)
  expect(x.fila()?.hoy).toBe(5) // aún sin nada en memoria: vale su archivo
})

test('solo se releen los de fecha nueva; uno borrado sale de la caché', async () => {
  const x = mundo({ 'a.json': { texto: res({ [HOY]: 1 }), mtimeMs: 1 }, 'b.json': { texto: res({ [HOY]: 2 }), mtimeMs: 1 } })
  expect(await x.releer()).toBe(true)
  x.w.leidos.length = 0
  expect(await x.releer()).toBe(false)
  x.arch.set('a.json', { texto: res({ [HOY]: 5 }), mtimeMs: 2 })
  expect(await x.releer()).toBe(true)
  expect([x.w.leidos, x.fila()?.hoy]).toEqual([['a.json'], 7])
  x.arch.delete('b.json')
  expect(await x.releer()).toBe(true)
  expect(x.fila()?.hoy).toBe(5)
  x.w.carpeta = false
  await x.releer()
  expect(x.fila()).toBeNull()
})

test('un fallo de disco no lanza: queda lo último leído y se reintenta', async () => {
  const x = mundo({ 'a.json': { texto: res({ [HOY]: 1 }), mtimeMs: 1 } })
  await x.releer()
  x.arch.set('a.json', { texto: res({ [HOY]: 8 }), mtimeMs: 2 })
  x.w.falla = 'list'
  expect(await x.releer()).toBe(false)
  x.w.falla = 'read'
  await x.releer()
  expect(x.fila()?.hoy).toBe(1)
  x.w.falla = ''
  await x.releer()
  expect(x.fila()?.hoy).toBe(8)
})

test('una relectura en curso no se solapa con otra', async () => {
  const x = mundo({ 'a.json': { texto: res({ [HOY]: 1 }), mtimeMs: 1 } })
  let abrir!: () => void
  x.w.puerta = new Promise<void>(r => { abrir = r })
  const a = x.releer()
  expect(await x.releer()).toBe(false)
  abrir()
  expect(await a).toBe(true)
  expect(x.w.leidos).toEqual(['a.json'])
})

test('al pasar la medianoche, hoy empieza de cero y ayer entra en la media', async () => {
  const x = mundo({ 'a.json': { texto: res({ [HOY]: 6, '2026-12-20': 3, '2026-12-19': 3 }), mtimeMs: 1 } })
  await x.releer()
  expect(x.fila()).toEqual({ hoy: 6, media: null, ambar: false })
  expect(x.fila(null, T + 86_400_000)).toEqual({ hoy: 0, media: 4, ambar: false })
})

// ── En el Panel ─────────────────────────────────────────────────────────────────────────

test('la fila Hoy sale en la Vista Sesión, en ámbar, se relee cada 60 s y no sale en la General', async ($: any, on: any) => {
  const reloj = mock.clock(on, { now: T })
  mock.env(on, { XDG_STATE_HOME: '/estado' })
  const dia = (n: number) => diaLocal(T - n * 86_400_000)
  let hoy = 10, mtime = 1
  on('command.register', () => ({ value: { command: 'gvterm' } }))
  on('store.get', () => ({ value: 'es' }))
  on('ui.invalidate', () => ({ value: undefined }))
  on('ui.panes', () => ({ value: [] }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('agent.list', () => ({ value: [] }))
  on('process.run', () => ({ value: { exitCode: 0, stdout: '', stderr: '' } }))
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  on('fs.exists', (_: any, e: any) => ({ value: e.path === DIR }))
  on('fs.list', () => ({ value: [{ name: 'otra.json', kind: 'file', size: 1, mtimeMs: mtime }] }))
  on('fs.read', (_: any, e: any) => {
    if (e.path !== `${DIR}/otra.json`) throw new Error('ENOENT')
    return { value: res({ [dia(0)]: hoy, [dia(1)]: 2, [dia(2)]: 2, [dia(3)]: 2 }) }
  })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const ver = async (cols: number, re: RegExp) => {
    const v = await $.ui.mount({ plugin: 'gvterm', component: 'Pane', requestId: 'gvterm', surface: 'terminal',
      props: { title: 'x', isFocused: false, bodyColumns: cols, placement: 'full', scroll: { offset: 0, bodyRows: 60 }, view: {} } } as any)
    const r = await v.find({ type: 'Text', text: re }) as any
    await v.unmount()
    return r
  }
  expect(await ver(160, /^hoy \$/)).toBeFalsy() // General
  await $.command.run({ command: 'gvterm', args: 'sesion' } as any)
  const fila = await ver(160, /^hoy \$10\.00 · media \$2\.00$/)
  expect([fila?.props.color, fila?.props.wrap]).toEqual(['#e0a526', 'truncate-end'])
  expect((await ver(40, /^hoy \$/))?.props.wrap).toBe('truncate-end')
  hoy = 1
  mtime = 2
  await reloj.advance(60_000)
  const despues = await ver(160, /^hoy \$1\.00 · media \$2\.00$/)
  expect(despues?.props.color).not.toBe('#e0a526')
  expect(despues).toBeTruthy()
})
