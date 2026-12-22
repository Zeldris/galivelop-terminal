import { anchoTexto } from './register'
import { expect, mock } from 'claude-code/testing'
import { test } from './plazo'
import { leerGrun, grunMiraOtroOllama, PORCIENTO_AMBAR, TEMP_AMBAR, TEMP_MAGENTA, UMBRAL_MAGENTA } from './register'

// T41: `grun status --json` en la Tabla de trabajo en segundo plano: quién tiene la GPU y la CPU y quién espera.

const T0 = 1_000_000
const pane = () => ({ plugin: 'gvterm', component: 'Pane', requestId: 'gvterm', surface: 'terminal',
  props: { title: 'x', isFocused: false, bodyColumns: 160, placement: 'full', scroll: { offset: 0, bodyRows: 60 }, view: {} } }) as any

// Hace 65 s del reloj de los tests, en el formato de grun.
const DESDE = new Date(T0 - 65_000).toISOString().replace(/\.\d+Z$/, 'Z')

const informe = (cambios: Record<string, unknown> = {}) => JSON.stringify({
  schema: 'grun.status/0',
  resources: {
    gpu: { busy: true, capacity: 1, holder: { app: 'forge', pid: 11, since: DESDE },
      waits: [{ app: 'image-gen', pid: 12, resource: 'gpu', entry: null, since: DESDE }] },
    cpu: { capacity: 2, slots: [{ slot: 0, busy: true, holder: { app: 'evaluator', pid: 13, since: DESDE } },
      { slot: 1, busy: false, holder: null }], waits: [] },
  },
  apps: [], ollama: { url: 'http://127.0.0.1:11434', reachable: false, loaded: [] }, warnings: [],
  ...cambios,
})
const LIBRE = informe({ resources: { gpu: { busy: false, capacity: 1, holder: {}, waits: [] },
  cpu: { capacity: 1, slots: [], waits: [] } } })
const SIN_TURNO = informe({ resources: { gpu: { busy: false, capacity: 1, holder: {}, waits: [] } },
  warnings: [{ code: 'status.ollama_without_gpu', params: { models: 'llama3:8b, qwen2.5:7b' } }] })

type Resp = { exitCode?: number; stdout?: string } | 'throw'

// `srv.grun` es lo que contesta grun (sin él, no está); `srv.modelos`, los de Ollama; `srv.env`, el entorno.
function montar($: any, on: any, srv: { grun?: Resp; modelos?: string[]; env?: Record<string, string>; gvsd?: string; gimg?: string; gvig?: string; consultas?: string[] }, lang = 'es', lento: Promise<void> | null = null) {
  const reloj = mock.clock(on, { now: T0 })
  const llamadas: string[] = []
  const asked: number[] = []
  const toasts: unknown[] = []
  let open = false
  on('command.register', () => ({ value: { command: 'gvterm' } }))
  on('store.get', () => ({ value: lang }) as any)
  on('env.get', (_: any, e: any) => ({ value: srv.env?.[e.name] }) as any)
  on('ui.open', (_: any, e: any) => { asked.push(e.rows); open = true; return { value: { isPlaced: true } } })
  on('ui.panes', () => ({ value: open ? [{ id: 'gvterm' }] : [] }) as any)
  on('ui.close', () => ({ value: undefined }) as any)
  on('ui.invalidate', () => ({ value: undefined }) as any)
  on('ui.toast', (_: any, e: any) => { toasts.push(e); return { value: undefined } as any })
  on('agent.list', () => ({ value: [] }) as any)
  on('process.run', async (_: any, e: any) => {
    const c = JSON.stringify(e)
    const sale = (stdout: string, exitCode = 0) => ({ value: { exitCode, stdout, stderr: '' } }) as any
    if (c.includes(':11434/api/ps')) return sale(JSON.stringify({ models: (srv.modelos ?? []).map(name => ({ name })) }))
    if (c.includes('"curl"')) return sale('', 7)
    if (c.includes('"gvsd"')) return sale(srv.gvsd ?? '')
    for (const o of ['gvig', 'gimg'] as const) {
      if (!c.includes(`"${o}"`)) continue
      srv.consultas?.push(o)
      // Sin salida: como la orden `gimg` rota de hoy, que sale con 1 y un error de Python por stderr.
      return srv[o] === undefined ? sale('', 1) : sale(srv[o]!)
    }
    if (!c.includes('"grun"')) return sale('')
    llamadas.push(c)
    const r = srv.grun
    if (lento) await lento
    if (r === undefined || r === 'throw') throw new Error('sin grun')
    return sale(r.stdout ?? '', r.exitCode ?? 0)
  })
  on('turn.complete', () => ({ text: '' }) as any)
  on('tool.call', () => ({ result: {} }) as any)
  const turno = () => $.turn.complete({ answer: '' } as any)
  const textos = async (): Promise<string[]> => {
    const v = await $.ui.mount(pane())
    const l = ((await v.findAll({ type: 'Text' })) as any[]).map(x => x.text as string)
    await v.unmount()
    return l
  }
  const abrir = () => $.command.run({ command: 'gvterm', args: '' } as any)
  return { reloj, llamadas, asked, toasts, turno, textos, abrir }
}

const cuantos = (l: string[], x: string) => l.filter(y => y === x).length

test('titular y espera de GPU y un slot de CPU: sus filas, debajo de los modelos y sin contar como activas', async ($, on) => {
  const m = montar($, on, { grun: { stdout: informe() }, modelos: ['llama3:8b'] })
  await m.turno()
  const l = await m.textos()
  const desde = l.indexOf('llama3:8b')
  expect(desde).toBeGreaterThan(-1)
  for (const app of ['forge', 'image-gen', 'evaluator']) expect(l.indexOf(app)).toBeGreaterThan(desde)
  // En orden: titular y espera de la GPU, y después la CPU.
  expect(l.indexOf('forge')).toBeLessThan(l.indexOf('image-gen'))
  expect(l.indexOf('image-gen')).toBeLessThan(l.indexOf('evaluator'))
  expect(cuantos(l, 'grun')).toBe(3)
  expect(cuantos(l, 'gpu')).toBe(2)
  expect(cuantos(l, 'cpu')).toBe(1)
  expect(cuantos(l, '● trabaja')).toBe(2)
  expect(cuantos(l, '◌ espera')).toBe(1)
  expect(cuantos(l, '1m05')).toBe(3)
  expect(l).toContain('ninguno')
  expect(l.some(x => /en marcha|2\.º plano/.test(x))).toBe(false)
  expect(m.toasts.length).toBe(0)
})

test('llama solo a «grun status --json», con 5 s de límite', async ($, on) => {
  const m = montar($, on, { grun: { stdout: LIBRE } })
  await m.turno()
  expect(m.llamadas.length).toBe(1)
  expect(m.llamadas[0]).toContain('["grun","status","--json"]')
  expect(m.llamadas[0]).toContain('"timeoutMs":5000')
})

// grun lee GRUN_OLLAMA_URL; el Mod, OLLAMA_HOST. `llega` es la GRUN_OLLAMA_URL que el Mod le añade (null: ninguna).
const entorno = (env: Record<string, string>, llega: string | null) => async ($: any, on: any) => {
  const m = montar($, on, { grun: { stdout: LIBRE }, env })
  await m.turno()
  expect(m.llamadas.length).toBe(1)
  expect(JSON.parse(m.llamadas[0]!).init?.env).toEqual(llega === null ? undefined : { GRUN_OLLAMA_URL: llega })
}
test('con OLLAMA_HOST en otro puerto, grun recibe esa dirección',
  entorno({ OLLAMA_HOST: '127.0.0.1:12000' }, 'http://127.0.0.1:12000'))
test('OLLAMA_HOST «0.0.0.0» llega a grun como 127.0.0.1', entorno({ OLLAMA_HOST: '0.0.0.0' }, 'http://127.0.0.1:11434'))
test('OLLAMA_HOST en [::1] o localhost llega a grun', entorno({ OLLAMA_HOST: '::1' }, 'http://[::1]:11434'))
test('una GRUN_OLLAMA_URL de la persona se respeta',
  entorno({ OLLAMA_HOST: '127.0.0.1:12000', GRUN_OLLAMA_URL: 'http://127.0.0.1:13000' }, null))
test('un OLLAMA_HOST de otra máquina, que grun rechaza, no se le pasa', entorno({ OLLAMA_HOST: 'ollama.example.com:11434' }, null))
test('sin OLLAMA_HOST, grun va con su dirección', entorno({}, null))

const sinFilas = (grun: Resp | undefined) => async ($: any, on: any) => {
  const m = montar($, on, { grun })
  await m.turno()
  const l = await m.textos()
  expect(l.some(x => /SEGUNDO PLANO|grun/.test(x))).toBe(false)
  expect(m.toasts.length).toBe(0)
  expect(m.llamadas.length).toBe(1)
}
test('nada ocupado ni en espera: sin filas', sinFilas({ stdout: LIBRE }))
test('sin grun: sin filas ni errores', sinFilas(undefined))
test('otro schema: sin filas ni errores', sinFilas({ stdout: informe({ schema: 'grun.status/1' }) }))
test('grun sale con error: sin filas', sinFilas({ exitCode: 2, stdout: informe() }))

test('tras fallar no se vuelve a llamar antes de 60 s; después sí', async ($, on) => {
  const m = montar($, on, { grun: { stdout: informe({ schema: 'otro' }) } })
  await m.turno()
  await m.reloj.advance(10_000); await m.turno()
  await m.reloj.advance(40_000); await m.turno()
  expect(m.llamadas.length).toBe(1)
  await m.reloj.advance(10_001); await m.turno()
  expect(m.llamadas.length).toBe(2)
})

test('si contesta, cada 10 s como mucho', async ($, on) => {
  const m = montar($, on, { grun: { stdout: LIBRE } })
  await m.turno()
  await m.turno()
  await m.turno()
  expect(m.llamadas.length).toBe(1)
  await m.reloj.advance(10_000); await m.turno()
  expect(m.llamadas.length).toBe(2)
})

test('no frena el refresco y no hay dos llamadas a la vez', async ($, on) => {
  let soltar = () => {}
  const lento = new Promise<void>(r => { soltar = r })
  const m = montar($, on, { grun: { stdout: informe() } }, 'es', lento)
  await m.turno()
  await m.reloj.advance(30_000); await m.turno()
  expect(m.llamadas.length).toBe(1)
  expect((await m.textos()).includes('forge')).toBe(false)
  soltar()
  await m.reloj.advance(1)
  expect((await m.textos()).includes('forge')).toBe(true)
})

test('un solo fallo conserva las filas; dos seguidos las quitan', async ($, on) => {
  const srv: { grun?: Resp } = { grun: { stdout: informe() } }
  const m = montar($, on, srv)
  await m.turno()
  srv.grun = 'throw'
  await m.reloj.advance(10_000); await m.turno()
  expect((await m.textos()).includes('forge')).toBe(true)
  await m.reloj.advance(60_000); await m.turno()
  expect((await m.textos()).includes('forge')).toBe(false)
})

test('el Panel pide filas para las de grun, y la tabla sale solo con ellas', async ($, on) => {
  const srv: { grun?: Resp } = { grun: { stdout: LIBRE } }
  const m = montar($, on, srv)
  await m.abrir()
  await m.turno()
  const sin = m.asked.at(-1)!
  srv.grun = { stdout: informe() }
  await m.reloj.advance(10_000); await m.turno()
  await m.reloj.advance(1); await m.turno()
  expect(m.asked.at(-1)).toBe(sin + 1) // en la General, el bloque Ecosistema es una fila
  await $.command.run({ command: 'gvterm', args: 'ecosistema' } as any)
  expect(m.asked.at(-1)).toBe(Math.max(6, 1 + 2 + 3)) // en su Vista: separador, cabecera y una por fila
  await $.command.run({ command: 'gvterm', args: 'general' } as any)
})

test('aviso: en la fila del modelo de Ollama sin acción; no pisa la de uno con acción', async ($, on) => {
  const m = montar($, on, { grun: { stdout: SIN_TURNO }, modelos: ['llama3:8b', 'qwen2.5:7b', 'otro:1b'] })
  await m.turno()
  expect(cuantos(await m.textos(), '⚠ sin turno de GPU')).toBe(2)
  await $.tool.call({ tool: 'Bash', command: 'ollama run llama3:8b "mi prompt"' } as any)
  await m.turno()
  const l = await m.textos()
  expect(l).toContain('mi prompt')
  expect(cuantos(l, '⚠ sin turno de GPU')).toBe(1)
  expect(m.toasts.length).toBe(0)
})

test('T75: con OLLAMA_HOST en otra máquina, el aviso de grun no sale en la fila del modelo', async ($, on) => {
  const m = montar($, on, { grun: { stdout: SIN_TURNO }, modelos: ['llama3:8b'], env: { OLLAMA_HOST: 'ollama.example.com:11434' } })
  await m.turno()
  expect(m.llamadas.length).toBe(1)
  expect(cuantos(await m.textos(), '⚠ sin turno de GPU')).toBe(0)
})

test('en inglés: «waiting», «working» y el aviso', async ($, on) => {
  const aviso = JSON.parse(SIN_TURNO).warnings
  const m = montar($, on, { grun: { stdout: informe({ warnings: aviso }) }, modelos: ['llama3:8b'] }, 'en')
  await $.command.run({ command: 'gvterm-lang', args: 'en' } as any)
  await m.turno()
  const l = await m.textos()
  expect(l).toContain('◌ waiting')
  expect(l).toContain('● working')
  expect(l).toContain('⚠ no GPU turn')
})

test('leerGrun: lo que no es el contrato es null', () => {
  expect(leerGrun('')).toBeNull()
  expect(leerGrun('<html>')).toBeNull()
  expect(leerGrun('null')).toBeNull()
  expect(leerGrun(informe({ schema: 'grun.status/1' }))).toBeNull()
  expect(leerGrun(informe({ resources: undefined }))).toBeNull()
  expect(leerGrun(informe({ resources: {} }))).toBeNull()
})

test('leerGrun: titular desconocido, sin app, `busy` null, otro recurso y campos de más', () => {
  const g = leerGrun(informe({ nuevo: 1, resources: {
    gpu: { busy: true, capacity: 1, holder: {}, waits: [{ app: null, pid: 7, resource: 'gpu', entry: 3, since: 'ayer', mas: 1 }] },
    cpu: { capacity: 3, waits: [], slots: [{ slot: 0, busy: null, holder: null }, { slot: 1, busy: true, holder: null },
      { slot: 2, busy: false, holder: null }] },
    npu: { capacity: 1, slots: [], waits: [{ app: 'x', pid: 8, resource: 'npu', entry: null, since: null }] },
  } }))
  expect(g?.filas).toEqual([
    { recurso: 'gpu', espera: false, desc: '', desde: null },
    { recurso: 'gpu', espera: true, desc: 'pid 7', desde: null },
    { recurso: 'cpu', espera: false, desc: '', desde: null },
    { recurso: 'npu', espera: true, desc: 'x', desde: null },
  ])
  expect(leerGrun(informe({ resources: { gpu: { busy: null, holder: {}, waits: [] } } }))?.filas).toEqual([])
  expect(leerGrun(SIN_TURNO)?.sinGpu).toEqual(['llama3:8b', 'qwen2.5:7b'])
})

// T57: cada dato en su Vista. Las filas de grun ya no salen en Procesos ni los modelos de IA local fuera de Máquina.
const montarT57 = ($: any, on: any) => {
  const m = montar($, on, { grun: { stdout: informe() }, modelos: ['llama3:8b'] })
  const ver = async (v: string) => { await $.command.run({ command: 'gvterm', args: v } as any); return m.textos() }
  // La altura la pide cada Vista: botones + su contenido.
  const filas = async (v: string) => { await ver(v); return m.asked.at(-1) }
  return { m, ver, filas }
}

test('T57: las filas de grun son de Ecosistema, y no llevan modelos de IA local', async ($, on) => {
  const { m, ver, filas } = montarT57($, on)
  await m.turno()
  const ecosistema = await ver('ecosistema')
  for (const app of ['forge', 'image-gen', 'evaluator']) expect(ecosistema).toContain(app)
  expect(ecosistema).not.toContain('llama3:8b')
  expect(await filas('ecosistema')).toBe(1 + 2 + 3)
})

test('T57: los modelos de IA local son de Máquina, sin filas de grun', async ($, on) => {
  const { m, ver, filas } = montarT57($, on)
  await m.turno()
  const maquina = await ver('maquina')
  expect(maquina).toContain('llama3:8b')
  expect(maquina).toContain('MÁQUINA')
  for (const app of ['forge', 'image-gen', 'evaluator']) expect(maquina).not.toContain(app)
  expect(await filas('maquina')).toBe(1 + 5 + 2 + 1)
})

test('T57: Procesos no lleva filas de grun ni modelos', async ($, on) => {
  const { m, ver } = montarT57($, on)
  await m.turno()
  const procesos = await ver('procesos')
  for (const x of ['forge', 'image-gen', 'evaluator', 'llama3:8b']) expect(procesos).not.toContain(x)
  expect(procesos).toContain('Nada en segundo plano: lanza un subagente, un shell o un monitor en segundo plano y saldrá aquí.')
})

test('T57: Sesión no lleva grun ni Máquina; una espera de grun es Atención de Ecosistema y de General', async ($, on) => {
  const { m, ver, filas } = montarT57($, on)
  await m.turno()
  const sesion = await ver('sesion')
  expect(sesion).not.toContain('forge')
  expect(sesion).not.toContain('MÁQUINA')
  expect(await filas('sesion')).toBe(1 + 6)
  expect(await filas('general')).toBe(1 + 6 + 1 + 1)
  const l = await ver('sesion')
  expect(l.filter(x => x === ' ◌')).toHaveLength(2)
  await ver('general')
})

test('T75: grun mira otro Ollama solo con OLLAMA_HOST remoto y sin GRUN_OLLAMA_URL', () => {
  expect(grunMiraOtroOllama('otra-maquina:11434', undefined)).toBe(true)
  expect(grunMiraOtroOllama('http://ollama.example.com:11434', '')).toBe(true)
  expect(grunMiraOtroOllama('otra-maquina:11434', 'http://localhost:11434')).toBe(false)
  expect(grunMiraOtroOllama('127.0.0.1:11434', undefined)).toBe(false)
  expect(grunMiraOtroOllama('0.0.0.0', undefined)).toBe(false)
  expect(grunMiraOtroOllama(undefined, undefined)).toBe(false)
})

test('T75: los umbrales de color son los mismos que los de peorEstado', () => {
  expect([PORCIENTO_AMBAR, UMBRAL_MAGENTA, TEMP_AMBAR, TEMP_MAGENTA]).toEqual([60, 85, 85, 95])
})

// T63: la cola de grun (`<data>/queue.json`) sale en la Tabla con su progreso.
const conCola = (queue: string, size = queue.length) => async ($: any, on: any) => {
  const m = montar($, on, { grun: { stdout: informe({ apps: [{ name: 'a', data: '/d/a' }] }) } })
  on('fs.stat', (_: any, e: any) => ({ value: { size: e.path === '/d/a/queue.json' ? size : 0 } }) as any)
  on('fs.read', (_: any, e: any) => ({ value: e.path === '/d/a/queue.json' ? queue : '' }) as any)
  await m.turno()
  await $.command.run({ command: 'gvterm', args: 'ecosistema' } as any)
  return await m.textos()
}
const QUEUE = JSON.stringify({ entries: [
  { id: 1, state: 'running', progress: { step: 3, steps: 20, etaS: 41.5 }, project: 'proyecto-cola' },
  { id: 2, state: 'queued' }, { id: 3, state: 'done' },
] })

test('la cola de grun: en curso con paso y estimación, y en espera', async ($, on) => {
  const l = await conCola(QUEUE)($, on)
  expect(l).toContain('proyecto-cola')
  expect(l).toContain('#2')
  expect(l.some(x => x.startsWith('3/20 ~'))).toBe(true)
  expect(cuantos(l, 'Cola')).toBe(2)
  expect(l).not.toContain('#3')
})

test('un queue.json de más de 1 MiB se ignora', async ($, on) => {
  const l = await conCola(QUEUE, 2_000_000)($, on)
  expect(l).not.toContain('proyecto-cola')
  expect(cuantos(l, 'Cola')).toBe(0)
})

// T87: el resumen de Ecosistema de la General cuenta también las Peticiones del Buzón y el servicio `gimg`.
const resumenEco = (srv: Parameters<typeof montar>[2], cols: number) => async ($: any, on: any) => {
  const m = montar($, on, srv)
  await $.command.run({ command: 'gvterm', args: 'general' } as any)
  await m.turno()
  await m.reloj.advance(100)
  await m.turno()
  const base = pane()
  const v = await $.ui.mount({ ...base, props: { ...base.props, bodyColumns: cols, placement: 'panel' } })
  const l = ((await v.findAll({ type: 'Text' })) as any[]).map(x => (x.text as string).trim())
  await v.unmount()
  return l
}
const INBOX = JSON.stringify({ kind: 'gvsd.inbox/1', items: [{ short: 'p-1', channel: 'request', title: 'a' }, { short: 'p-2', channel: 'request', title: 'b' }] })

test('T87: solo con Peticiones y `gimg`, el resumen de Ecosistema los nombra, también con 56 columnas', async ($, on) => {
  const l = await resumenEco({ grun: { stdout: LIBRE }, gvsd: INBOX, gimg: '{"running": true, "port": 8737}' }, 56)($, on)
  expect(l).toContain('grun: 0 filas')
  expect(l).toContain('Buzón: 2')
  expect(l).toContain('gimg :8737')
})

test('T87: con solo `gimg` parado, no hay bloque Ecosistema en la General', async ($, on) => {
  const l = await resumenEco({ grun: { stdout: LIBRE }, gimg: '{"running": false}' }, 56)($, on)
  expect(l.some(x => /ECOSISTEMA|grun:|gimg/.test(x))).toBe(false)
})

// T88: `gvig` primero y `gimg` si no responde; la fila se llama como la orden que respondió.
const ARRIBA = JSON.stringify({ schema: 'gvig.status/1', running: true, port: 8737, startedAt: new Date(T0 - 7_200_000).toISOString(), model: null, job: null })
const servicioEco = async ($: any, on: any, srv: Parameters<typeof montar>[2]) => {
  const m = montar($, on, srv)
  await $.command.run({ command: 'gvterm', args: 'ecosistema' } as any)
  await m.turno()
  await m.reloj.advance(100)
  await m.turno()
  return (await m.textos()).map(x => x.trim())
}

test('T88: solo responde `gvig`: fila `gvig` con puerto y tiempo', async ($, on) => {
  const consultas: string[] = []
  const l = await servicioEco($, on, { gvig: ARRIBA, consultas })
  expect(l.some(x => /\bgvig\b/.test(x))).toBe(true)
  expect(l.some(x => x.includes(':8737'))).toBe(true)
  expect(l.some(x => x.startsWith('2h0'))).toBe(true)
  expect(consultas).not.toContain('gimg')
})

test('T88: `gvig` no está y `gimg` responde: fila `gimg`', async ($, on) => {
  const consultas: string[] = []
  const l = await servicioEco($, on, { gimg: ARRIBA, consultas })
  expect(l.some(x => /\bgimg\b/.test(x))).toBe(true)
  expect(l.some(x => /\bgvig\b/.test(x))).toBe(false)
  expect(consultas.slice(0, 2)).toEqual(['gvig', 'gimg'])
})

test('T88: `gvig` dice `running: false`: fila `gvig` parada y `gimg` no se llama', async ($, on) => {
  const consultas: string[] = []
  const l = await servicioEco($, on, { gvig: '{"running": false}', gimg: ARRIBA, consultas })
  expect(l.some(x => /\bgvig\b/.test(x))).toBe(true)
  expect(l.some(x => x.includes('parado'))).toBe(true)
  expect(consultas).toContain('gvig')
  expect(consultas).not.toContain('gimg')
})

test('T88: ni `gvig` ni `gimg`: sin fila', async ($, on) => {
  const consultas: string[] = []
  const l = await servicioEco($, on, { consultas })
  expect(consultas.slice(0, 2)).toEqual(['gvig', 'gimg'])
  expect(l.some(x => /\b(gvig|gimg)\b/.test(x))).toBe(false)
})

test('T88: en el resumen de la General, con 56 columnas, sale `gvig` y su puerto', async ($, on) => {
  const l = await resumenEco({ grun: { stdout: LIBRE }, gvig: ARRIBA }, 56)($, on)
  expect(l).toContain('gvig :8737')
})

test('T87: sin filas de ningún tipo, no hay bloque Ecosistema en la General', async ($, on) => {
  const l = await resumenEco({ grun: { stdout: LIBRE }, gvsd: JSON.stringify({ kind: 'gvsd.inbox/1', items: [] }) }, 56)($, on)
  expect(l.some(x => /ECOSISTEMA|Buzón|grun:/.test(x))).toBe(false)
})

test('T91: a 40 columnas el resumen de Ecosistema pasa de línea en vez de cortar sus textos', async ($, on) => {
  const m = montar($, on, { grun: { stdout: LIBRE }, gvsd: INBOX, gimg: '{"running": true, "port": 87370000000000}' })
  await $.command.run({ command: 'gvterm', args: 'general' } as any)
  await m.turno()
  await m.reloj.advance(100)
  await m.turno()
  const base = pane()
  const v = await $.ui.mount({ ...base, props: { ...base.props, bodyColumns: 40, placement: 'panel' } })
  const lineas: string[] = []
  for (let i = 0; i < 4; i++) {
    const caja = await v.find({ key: 'eco-l' + i } as any) as any
    if (!caja) break
    lineas.push(caja.text as string)
  }
  const textos = ((await v.findAll({ type: 'Text' })) as any[]).map(x => (x.text as string).trim())
  await v.unmount()
  expect(lineas.length).toBeGreaterThan(1)
  expect(lineas.filter(x => anchoTexto(x) > 40 - 2)).toEqual([]) // ninguna línea pide más de lo que hay
  expect(textos).toContain('Buzón: 2')
})
