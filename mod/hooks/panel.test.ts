import { expect, mock } from 'claude-code/testing'
import { test } from './plazo'
import { filasPanel, repartoGeneral, anchoTexto, anchosTabla, cortar, grafemas, elegirLinea, SEP_LINEA, type TrozoLinea, A_LA_DERECHA, COLUMNAS, DESC_MIN, elegirTrozos, HUECO, SEP_MINI } from './register'
import type { Celdas } from './register'

// T21: la tabla de segundo plano del Panel (variante A), `/gvterm full` y `/gvterm mini` (M1).
// Las filas son las del prototipo con el que se eligió el diseño.

const ANCHOS = [80, 96, 120, 160]

// desc, tipo, modelo, esfuerzo, tokens, estado, tiempo, coste
const FILAS: [string, string, string, string, string, string, string, string][] = [
  ['Arreglos de la revisión de T10 (4 hallazgos)', 'gw-worker', 'Sonnet 5.5', 'med', '45k', '● trabaja', '4m10', '$0.21'],
  ['Revisión del diff de T10 contra origin/main', 'gw-reviewer', 'Opus 5.5', 'high', '182k', '✓ terminado', '11m32', '$2.47'],
  ['Buscar dónde se dibuja la banda del prompt', 'Explore', 'Haiku 5.5', '', '9k', '✓ terminado', '38s', '$0.01'],
  ['claude plugin test mod', 'shell', '', '', '', '● trabaja', '1m05', ''],
  ['CI del PR #18', 'monitor', '', '', '', '● trabaja', '6m40', ''],
  ['↳ bash .claude/gw/scripts/push.sh agent/T10-segundo-plano', 'shell', '', '', '', '✗ falló', '12s', ''],
  ['Mirar el CI de version/0.3.0', 'programada', '', '', '', '◌ programada', '↻ en 12m', ''],
  ['Tarea b7f3e2 lanzada antes de cargar el mod', 'desconocido', '', '', '', '? desconocido', '0s', ''],
]

// Las celdas como las pinta el Panel: con ≥96 columnas, Tipo, «Modelo · esfuerzo» y Estado con texto.
function celdas(ancho: number): { cab: Celdas; filas: Celdas[] } {
  const amplia = ancho >= 96
  const cab: Celdas = { desc: 'SEGUNDO PLANO', tipo: amplia ? 'Tipo' : '', modelo: amplia ? 'Modelo · esfuerzo' : 'Modelo',
    tokens: 'Tokens', estado: amplia ? 'Estado' : '', tiempo: 'Tiempo', coste: 'Coste' }
  const filas = FILAS.map(([desc, tipo, modelo, ef, tokens, estado, tiempo, coste]): Celdas => ({
    desc, tipo: amplia ? tipo : '', modelo: modelo + (amplia && ef ? ' · ' + ef : ''), tokens,
    estado: amplia ? estado : estado[0], tiempo, coste,
  }))
  return { cab, filas }
}

// Ancho que ocupa la tabla: columnas más 2 espacios entre las que salen.
const ocupa = (w: Record<string, number>) => {
  const s = COLUMNAS.filter(k => w[k] > 0)
  return s.reduce((n, k) => n + w[k], 0) + HUECO * (s.length - 1)
}

test('anchosTabla: nunca pasa de ancho − 2 y, con descripción larga, Coste acaba en el borde', () => {
  for (const ancho of ANCHOS) {
    const { cab, filas } = celdas(ancho)
    const w = anchosTabla(cab, filas, ancho)
    expect(ocupa(w)).toBeLessThanOrEqual(ancho - 2)
    expect(w.desc).toBeGreaterThanOrEqual(DESC_MIN)
    expect(ocupa(w)).toBe(ancho - 2) // la descripción se queda con el resto: Coste llega al borde derecho
  }
})

test('anchosTabla: cada columna mide su texto más largo, con la cabecera', () => {
  const { cab, filas } = celdas(160)
  const w = anchosTabla(cab, filas, 160)
  expect(w.tipo).toBe('desconocido'.length)
  expect(w.modelo).toBe('Modelo · esfuerzo'.length)
  expect(w.tokens).toBe('Tokens'.length)
  expect(w.estado).toBe('? desconocido'.length)
  expect(w.tiempo).toBe('↻ en 12m'.length)
  expect(w.coste).toBe('Coste'.length)
})

test('anchosTabla: con menos de 96 columnas no sale Tipo y Estado es solo el icono', () => {
  for (const ancho of [80, 62]) {
    const { cab, filas } = celdas(ancho)
    const w = anchosTabla(cab, filas, ancho)
    expect(w.tipo).toBe(0)
    expect(w.estado).toBe(1)
    expect(ocupa(w)).toBeLessThanOrEqual(ancho - 2)
  }
  const { cab, filas } = celdas(96)
  expect(anchosTabla(cab, filas, 96).tipo).toBeGreaterThan(0)
})

test('anchosTabla: si la descripción ya está en 12 y no cabe, se corta el Modelo', () => {
  const { cab, filas } = celdas(160)
  const natural = anchosTabla(cab, filas, 160)
  const ancho = 2 + ocupa({ ...natural, desc: DESC_MIN }) - 5 // 5 celdas menos de las que hacen falta
  const w = anchosTabla(cab, filas, ancho)
  expect(w.desc).toBe(DESC_MIN)
  expect(w.modelo).toBe(natural.modelo - 5)
  expect(ocupa(w)).toBe(ancho - 2)
  expect({ ...w, modelo: natural.modelo }).toEqual({ ...natural, desc: DESC_MIN })
})

test('anchosTabla: un Modelo de menos de 4 celdas se oculta y la descripción baja de 12; nunca pasa de ancho − 2', () => {
  const v = (desc: string, modelo: string): Celdas =>
    ({ desc, tipo: '', modelo, tokens: 'Tokens', estado: '●', tiempo: 'Tiempo', coste: 'Coste' })
  const cab = v('SEGUNDO PLANO', 'Modelo')
  const filas = [v('Una descripción larga de verdad', 'Sonnet 5.5'), v('x', '12m30s'.padEnd(9, ' '))]
  for (const ancho of [40, 50]) {
    const w = anchosTabla(cab, filas, ancho)
    expect(ocupa(w)).toBeLessThanOrEqual(ancho - 2)
    expect(w.modelo === 0 || w.modelo >= 4).toBe(true)
    expect(w.desc).toBeGreaterThanOrEqual(1)
  }
  // A 40 columnas: Tokens 6, Estado 1, Tiempo 9, Coste 6 y Modelo 10 no dejan sitio al Modelo.
  const w40 = anchosTabla(cab, [v('Una descripción larga', 'Sonnet 5.5'), v('x', '')].map(f => ({ ...f, tiempo: '↻ en 12m '.trim().padEnd(9, '·') })), 40)
  expect(w40.modelo).toBe(0)
  expect(ocupa(w40)).toBeLessThanOrEqual(38)
})

test('anchoTexto cuenta los caracteres anchos por dos', () => {
  expect(anchoTexto('◌ programada')).toBe(12)
  expect(anchoTexto('日本')).toBe(4)
})

// H3 (B41): la Línea de estado de la prueba manual, con todos sus trozos.
const lineaB41 = (rama = 'version/1.0.1'): TrozoLinea[][] => [
  [{ texto: '◆ galivelop-terminal', quita: 4 }, { texto: '⎇ ' + rama, pega: ' ', rama: true }],
  [{ texto: '✓ lista' }],
  [{ texto: 'Sonnet 5.5', quita: 3 }],
  [{ texto: 'ctx 40%', quita: 5 }, { texto: '5 h 34%', pega: '  ' }, { texto: '7 d 12%', pega: '  ' }],
  [{ texto: 'CPU 55°', quita: 1 }, { texto: 'GPU 48°', pega: ' ', quita: 1 }, { texto: '◌ ↑2 sin subir', pega: '  ', quita: 2 },
    { texto: '/gvterm', pega: '   ', quita: 1 }],
]
const pintar = (g: TrozoLinea[][]) => g.map(x => x.map((y, k) => (k > 0 ? y.pega ?? '' : '') + y.texto).join('')).join(SEP_LINEA)

test('H3: la Línea de estado quita trozos enteros por prioridad y conserva estado, rama y los % de límites', () => {
  const entera = pintar(lineaB41())
  expect(pintar(elegirLinea(lineaB41(), 160))).toBe(entera)
  expect(pintar(elegirLinea(lineaB41(), anchoTexto(entera)))).toBe(entera)
  // Primero se van CPU/GPU y /gvterm.
  expect(pintar(elegirLinea(lineaB41(), anchoTexto(entera) - 1)))
    .toBe('◆ galivelop-terminal ⎇ version/1.0.1 │ ✓ lista │ Sonnet 5.5 │ ctx 40%  5 h 34%  7 d 12% │ ◌ ↑2 sin subir')
  // A 80, sin el modelo y con todos los %.
  const a80 = pintar(elegirLinea(lineaB41(), 80))
  expect(a80).toBe('◆ galivelop-terminal ⎇ version/1.0.1 │ ✓ lista │ ctx 40%  5 h 34%  7 d 12%')
  // A 40, la rama acortada con «…» y el estado y los límites enteros.
  const a40 = pintar(elegirLinea(lineaB41(), 40))
  expect(a40).toBe('⎇ version/… │ ✓ lista │ 5 h 34%  7 d 12%')
  expect(anchoTexto(a40)).toBe(40)
})

// T32: con 30 columnas o menos los % de límites se acortan con «…» en vez de dejar que el Box los corte.
test('H3: con 30 columnas o menos la línea cabe y el final se acorta con «…»', () => {
  for (let ancho = 39; ancho >= 8; ancho--) {
    if (ancho > 30) continue
    const txt = pintar(elegirLinea(lineaB41(), ancho))
    expect(anchoTexto(txt)).toBeLessThanOrEqual(ancho)
    expect(txt.endsWith('…')).toBe(true)
  }
  expect(pintar(elegirLinea(lineaB41(), 30))).toBe('⎇… │ ✓ lista │ 5 h 34%  7 d 1…')
  expect(pintar(elegirLinea(lineaB41(), 40))).toBe('⎇ version/… │ ✓ lista │ 5 h 34%  7 d 12%')
})

test('H3: una rama larga con CJK y 🚀 se acorta con «…» antes de quitar el modelo, y la línea cabe', () => {
  const rama = 'agent/T30-rama-muy-larga-con-tildes-ñandú-日本語-🚀-y-más-texto'
  for (const ancho of [120, 100, 80]) {
    const l = elegirLinea(lineaB41(rama), ancho)
    const txt = pintar(l)
    expect(anchoTexto(txt)).toBeLessThanOrEqual(ancho)
    expect(txt).toContain('✓ lista')
    expect(txt).toContain('5 h 34%  7 d 12%')
    expect(l.flat().find(x => x.rama)?.texto.endsWith('…')).toBe(true)
  }
  expect(pintar(elegirLinea(lineaB41(rama), 120))).toContain('Sonnet 5.5')
})

test('H11: los emojis (🚀, ✅, ⚡) miden dos y las marcas que no ocupan, cero; los símbolos de la interfaz, uno', () => {
  expect(anchoTexto('🚀')).toBe(2)
  expect(anchoTexto('✅⚡')).toBe(4)
  expect(anchoTexto('🧪')).toBe(2)
  expect(anchoTexto('e\u0301')).toBe(1)
  expect(anchoTexto('❤\ufe0f')).toBe(2)
  expect(anchoTexto('⚠️✔️')).toBe(4)
  expect(anchoTexto('👨‍👩‍👧')).toBe(2)
  expect(anchoTexto('👍🏽')).toBe(2)
  expect(anchoTexto('1️⃣')).toBe(2)
  expect(anchoTexto('🇪🇸')).toBe(2)
  expect(anchoTexto('🟠🀄🃏🆎🆑🈁')).toBe(12)
  expect(anchoTexto('✓✗●◌◆⎇↻…')).toBe(8)
})

test('cortar no parte un grafema: ni una familia con ZWJ, ni un tono de piel, ni una tecla', () => {
  for (const e of ['👨‍👩‍👧', '👍🏽', '1️⃣', '⚠️']) {
    expect(cortar('ab' + e + 'cdefgh', 4)).toBe('ab…')
  }
  expect(cortar('ab👨‍👩‍👧cdefgh', 5)).toBe('ab👨‍👩‍👧…')
  expect(grafemas('a👨‍👩‍👧b')).toEqual(['a', '👨‍👩‍👧', 'b'])
})

test('H11: un Siguiente paso con CJK y 🚀 se corta con «…» y sin pasarse del ancho a 140, 80 y 50', () => {
  const largo = ('Revisar 日本語のテキスト 🚀 y el informe ✅ de la rama ').repeat(8)
  for (const ancho of [140, 80, 50]) {
    const c = cortar(largo, ancho)
    expect(c.endsWith('…')).toBe(true)
    expect(anchoTexto(c)).toBeLessThanOrEqual(ancho)
    expect(anchoTexto(c)).toBeGreaterThanOrEqual(ancho - 1)
  }
})

test('elegirTrozos: cae desde el final y, si ni el primero cabe, lo corta con «…»', () => {
  const textos = ['● trabajando', '● 2 subagentes  ● 2 shells', 'ctx ▰▰▰▱▱▱ 54%', '$3.21']
  const junto = (n: number) => textos.slice(0, n).join(SEP_MINI)
  expect(elegirTrozos(textos, 200).n).toBe(4)
  expect(elegirTrozos(textos, anchoTexto(junto(4))).n).toBe(4)
  expect(elegirTrozos(textos, anchoTexto(junto(4)) - 1).n).toBe(3) // primero se va el coste
  expect(elegirTrozos(textos, anchoTexto(junto(3)) - 1).n).toBe(2) // luego el contexto
  expect(elegirTrozos(textos, anchoTexto(junto(2)) - 1).n).toBe(1) // luego el segundo plano
  expect(elegirTrozos(textos, 12)).toEqual({ n: 1, primero: '● trabajando' })
  expect(elegirTrozos(textos, 11)).toEqual({ n: 1, primero: '● trabajan…' })
  expect(elegirTrozos([], 10).n).toBe(0)
})

// ── Con el motor ───────────────────────────────────────────────────────────────────────

const pane = (cols: number) => ({ plugin: 'gvterm', component: 'Pane', requestId: 'gvterm', surface: 'terminal',
  props: { title: 'x', isFocused: false, bodyColumns: cols, placement: 'inline', scroll: { offset: 0, bodyRows: 30 }, view: {} } }) as any
const banda = (cols: number, isWorking = true) => ({ plugin: 'gvterm', component: 'AbovePrompt', surface: 'terminal',
  props: { hasSurvey: false, isCollapsed: false, isWorking, maxRows: 5, bodyColumns: cols, scroll: { offset: 0, bodyRows: 5 }, view: {} } }) as any

const T0 = 1_000_000

// Una sesión con dos subagentes, dos shells, un monitor y una programada en marcha, contexto al 54 % y $3.21.
// `vacia`: sin subagentes ni cifras.
function montar($: any, on: any, vacia = false, malo = false, sinSitio = false, sinHora = false, unAgente = false, minutos = 12) {
  mock.clock(on, { now: T0 })
  const abiertos: any[] = []
  let abierto = false
  const agente = (id: string, tipo: string, modelo: string) => ({ id, description: 'tarea ' + id, label: id, type: tipo, status: 'running',
    taskStatus: 'running', model: modelo, effort: 'medium', tokenCount: 45_000, startTime: T0 - 250_000, cost: { usd: 0.21 } })
  const salidas: Record<string, any> = { 'sleep 1': { backgroundTaskId: 'b1' }, 'sleep 3': { backgroundTaskId: 'b3' }, 'sleep 2': { backgroundTaskId: 'b2' },
    'gh run watch': { taskId: 'm1' }, 'cron': sinHora ? { id: 'c1', recurring: false } : { id: 'c1', recurring: false, nextFireAt: T0 + minutos * 60_000 } }
  let fallo = malo
  const comandos: any[] = []
  on('command.register', (_: any, e: any) => { comandos.push(e); return { value: { command: 'gvterm' } } })
  on('store.get', () => ({ value: 'es' }) as any)
  on('ui.open', (_: any, e: any) => { abiertos.push(e); abierto = true; return { value: { isPlaced: !sinSitio } } })
  // `retener`: la próxima lectura de `ui.panes` devuelve lo que había y espera a que se suelte (una carrera con otra orden).
  let retener: Promise<void> | null = null
  let tomada: () => void = () => {}
  const lecturaTomada = new Promise<void>(r => { tomada = r })
  // `negarCierre`: otro mod ataja `ui.close` y el Panel se queda.
  let negarCierre = false
  on('ui.panes', () => {
    const v = { value: abierto ? [{ id: 'gvterm' }] : [] } as any
    if (!retener) return v
    const r = retener
    retener = null
    tomada()
    return r.then(() => v)
  })
  on('ui.close', () => { if (!negarCierre) abierto = false; return { value: undefined } as any })
  on('ui.invalidate', () => ({ value: undefined }) as any)
  on('ui.toast', () => ({ value: undefined }) as any)
  on('agent.list', () => ({ value: vacia ? [] : [agente('a', 'gw-worker', 'claude-sonnet-5-5'), ...(unAgente ? [] : [{ ...agente('b', 'gw-reviewer', 'claude-opus-5-5'), ...(fallo ? { status: 'failed', taskStatus: 'failed' } : {}) }])] }) as any)
  on('session.usage', () => {
    if (vacia) throw new Error('sin cifras')
    return { value: { context: { percent: 54, tokens: 86_000, window: 160_000 }, cost: { usd: 3.21 }, rateLimits: [] } } as any
  })
  on('process.run', () => ({ value: { exitCode: 0, stdout: '', stderr: '' } }) as any)
  on('turn.complete', () => ({ text: '' }) as any)
  on('tool.call', (_: any, e: any) => ({ result: salidas[e.command] ?? {} }) as any)
  const preparar = async () => {
    await $.tool.call({ tool: 'Bash', command: 'sleep 1', description: 'claude plugin test mod', run_in_background: true } as any)
    await $.tool.call({ tool: 'Bash', command: 'sleep 2', description: 'push de la rama', run_in_background: true } as any)
    await $.tool.call({ tool: 'Monitor', command: 'gh run watch', description: 'CI del PR #18' } as any)
    await $.tool.call({ tool: 'CronCreate', command: 'cron', cron: '* * * * *', prompt: 'Mirar el CI de version/0.3.0' } as any)
    await $.turn.complete({ answer: '' } as any)
  }
  const orden = (args: string, extra: object = {}) => $.command.run({ command: 'gvterm', args, ...extra } as any)
  const retenerPanes = () => {
    let soltar: () => void = () => {}
    retener = new Promise<void>(r => { soltar = r })
    return { soltar, lecturaTomada }
  }
  return { fallar: () => { fallo = true }, abiertos, comandos, preparar, orden, abierto: () => abierto, retenerPanes, negarCierre: () => { negarCierre = true } }
}

const textos = async (v: any) => ((await v.findAll({ type: 'Text' })) as any[]).map(x => x.text as string)

test('la tabla: 2 espacios entre columnas, cifras a la derecha, Tipo atenuado, Modelo en acento, a 80, 96, 120 y 160', async ($, on) => {
  const m = montar($, on)
  await m.preparar()
  for (const ancho of ANCHOS) {
    const v = await $.ui.mount(pane(ancho))
    const caja = async (k: string) => (await v.find({ key: k } as any)) as any
    const anchos: Record<string, number> = {}
    for (const k of COLUMNAS) anchos[k] = (await caja(k))?.props.width ?? 0
    expect(ocupa(anchos)).toBe(ancho - 2) // nunca más ancha que ancho − 2 y Coste en el borde derecho
    for (const k of COLUMNAS.filter(k => anchos[k] > 0)) {
      expect((await caja(k)).props.marginLeft ?? 0).toBe(k === 'desc' ? 0 : HUECO)
      expect((await caja(k)).props.justifyContent ?? 'flex-start').toBe(A_LA_DERECHA.includes(k) ? 'flex-end' : 'flex-start')
    }
    expect((await v.find({ type: 'Text', text: /^gw-worker$/ }) as any)?.props.dimColor).toBe(ancho >= 96 ? true : undefined)
    expect(anchos.tipo > 0).toBe(ancho >= 96)
    expect(!!(await v.find({ type: 'Text', text: /^Tipo$/ }))).toBe(ancho >= 96)
    expect(!!(await v.find({ type: 'Text', text: /^● trabaja$/ }))).toBe(ancho >= 96)
    expect(anchos.estado).toBe(ancho >= 96 ? '◌ programada'.length : 1)
    expect((await v.find({ type: 'Text', text: /^Sonnet 5\.5/ }) as any)?.props.color).toBe('#8f82ee')
    await v.unmount()
  }
})

test('T83: /gvterm acepta sesión y máquina con tilde y en mayúsculas; un argumento malo sigue dando argPanelMal con el texto original', async ($, on) => {
  const m = montar($, on)
  for (const [arg, nombre] of [['sesión', 'Sesión'], ['sesion', 'Sesión'], ['SESIÓN', 'Sesión'], ['máquina', 'Máquina'], ['Maquina', 'Máquina'], ['MÁQUINA', 'Máquina']]) {
    expect((await m.orden(arg)).text).toBe(`Panel de GVTerm: vista ${nombre}.`)
  }
  expect((await m.orden('Sesíon  ')).text).toBe('Panel de GVTerm: vista Sesión.')
  expect((await m.orden('Sesiones')).text).toContain('No conozco «Sesiones».')
  expect((await m.orden('maquinas')).text).toContain('No conozco «maquinas».')
})

test('/gvterm full abre el Panel a ventana entera; /gvterm sin argumento lo deja como estaba', async ($, on) => {
  const m = montar($, on)
  expect((await m.orden('full')).text).toBe('Panel de GVTerm a ventana entera (Esc lo devuelve a su sitio).')
  expect(m.abiertos.at(-1).placement).toBe('full')
  expect((await m.orden('')).text).toBe('Panel de GVTerm cerrado.') // abierto, /gvterm lo cierra
  expect((await m.orden('')).text).toBe('Panel de GVTerm abierto.')
  expect(m.abiertos.at(-1).placement).toBeUndefined()
  expect((await m.orden('otra')).text).toContain('/gvterm full, /gvterm mini, /gvterm right, /gvterm bottom o /gvterm <vista> (general, sesion, maquina, procesos, ecosistema)')
})

test('/gvterm se descubre: argumentHint y los comandos /gvterm-full y /gvterm-mini', async ($, on) => {
  const m = montar($, on)
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const de = (n: string) => m.comandos.find(c => c.name === n)
  expect(de('gvterm').argumentHint).toBe('[full|mini|right|bottom|general|sesion|maquina|procesos|ecosistema]')
  expect(de('gvterm-full').description).toContain('ventana entera')
  expect(de('gvterm-mini').description).toContain('una fila')
  expect((await $.command.run({ command: 'gvterm-full' } as any)).text).toBe('Panel de GVTerm a ventana entera (Esc lo devuelve a su sitio).')
  expect(m.abiertos.at(-1).placement).toBe('full')
  expect((await $.command.run({ command: 'gvterm-mini' } as any)).text).toBe('Resumen de GVTerm sobre el prompt.')
})

test('/gvterm full fuera de la pantalla completa abre el Panel donde quepa y lo dice', async ($, on) => {
  const m = montar($, on)
  const r = await m.orden('full', { presentation: { isFullscreen: false, columns: 120 } })
  expect(r.text).toBe('La ventana entera pide la pantalla completa de Claude Code: Panel de GVTerm abierto donde cabe.')
  expect(m.abiertos.at(-1).placement).toBeUndefined()
  expect(m.abierto()).toBe(true)
})

test('/gvterm right y bottom abren el Panel y dicen qué /tui falta cuando el sitio no coincide', async ($, on) => {
  const m = montar($, on)
  const fs = { isFullscreen: true, columns: 140 }, normal = { isFullscreen: false, columns: 140 }
  expect((await m.orden('right', { presentation: fs })).text).toBe('Panel de GVTerm a la derecha del chat.')
  expect((await m.orden('derecha', { presentation: normal })).text).toContain('/tui fullscreen')
  expect((await m.orden('right', { presentation: { isFullscreen: true, columns: 90 } })).text).toContain('110 columnas')
  expect((await m.orden('bottom', { presentation: normal })).text).toBe('Panel de GVTerm encima del prompt.')
  expect((await m.orden('abajo', { presentation: fs })).text).toContain('/tui default')
  expect(m.abierto()).toBe(true)
})

test('T66: el mini sin hora conocida dice solo «◌ 1 programada», como antes', async ($, on) => {
  const m = montar($, on, false, false, false, true)
  await m.preparar()
  await m.orden('mini')
  const v = await $.ui.mount(banda(160))
  expect((await textos(v)).join('')).toBe('● trabajando +5 │ ● 2 subagentes  ● 2 shells  ● 1 monitor  ◌ 1 programada │ ctx ▰▰▰▱▱▱ 54% │ $3.21')
  await v.unmount()
})

test('el mini y el Panel nunca están a la vez', async ($, on) => {
  const m = montar($, on)
  await m.preparar()
  const hayMini = async () => {
    const v = await $.ui.mount(banda(160))
    const n = (await textos(v)).length
    await v.unmount()
    return n > 0
  }
  await m.orden('')
  await m.orden('mini')
  expect([m.abierto(), await hayMini()]).toEqual([false, true])
  await m.orden('')
  expect([m.abierto(), await hayMini()]).toEqual([true, false])
  await m.orden('mini')
  await m.orden('full')
  expect([m.abierto(), await hayMini()]).toEqual([true, false])
  await m.orden('mini')
  await m.orden('mini')
  expect([m.abierto(), await hayMini()]).toEqual([false, false])
})

test('/gvterm mini pone y quita la fila sobre el prompt', async ($, on) => {
  const m = montar($, on)
  await m.preparar()
  const sinFila = await $.ui.mount(banda(160))
  expect(await textos(sinFila)).toEqual([])
  await sinFila.unmount()
  expect((await m.orden('mini')).text).toBe('Resumen de GVTerm sobre el prompt.')
  const v = await $.ui.mount(banda(160))
  expect((await textos(v)).join('')).toContain('$3.21')
  await v.unmount()
  expect((await m.orden('mini')).text).toBe('Resumen de GVTerm quitado.')
  const otra = await $.ui.mount(banda(160))
  expect(await textos(otra)).toEqual([])
  await otra.unmount()
})

test('el mini a 80, 96, 120 y 160 columnas cabe en una fila y cae por el final', async ($, on) => {
  const m = montar($, on)
  await m.preparar()
  await m.orden('mini')
  const COMPLETO = '● trabajando +5 │ ● 2 subagentes  ● 2 shells  ● 1 monitor  ◌ 1 programada · en 12m │ ctx ▰▰▰▱▱▱ 54% │ $3.21'
  const SIN_COSTE = COMPLETO.slice(0, COMPLETO.lastIndexOf(SEP_MINI))
  const SIN_CTX = SIN_COSTE.slice(0, SIN_COSTE.lastIndexOf(SEP_MINI))
  const SOLO_PRIMERO = '● trabajando +5'
  // Cuando no cabe, primero se quita « · en 12m» y solo después se descartan trozos.
  const SH = (x: string) => x.replace(' · en 12m', '')
  const dibujado = async (cols: number, isWorking = true) => {
    const v = await $.ui.mount(banda(cols, isWorking))
    const out = (await textos(v)).join('')
    const raiz: any = await v.drawn()
    await v.unmount()
    return { out, alto: raiz.props.height }
  }
  for (const [cols, esperado] of [[160, COMPLETO], [120, COMPLETO], [anchoTexto(COMPLETO), COMPLETO], [anchoTexto(COMPLETO) - 1, SH(COMPLETO)], [96, SH(SIN_COSTE)] /* a 96 se quita la hora y cabe el ctx */,
    [anchoTexto(SH(COMPLETO)) - 1, SH(SIN_COSTE)], [anchoTexto(SH(SIN_COSTE)) - 1, SIN_CTX], [anchoTexto(SH(SIN_CTX)) - 1, SOLO_PRIMERO],
    [80, SH(SIN_CTX)] /* a 80 la hora no cabe (82) y sin ella caben subagentes, shells, monitor y programada */, [15, SOLO_PRIMERO], [12, '● trabajand…'], [11, '● trabajan…']] as [number, string][]) {
    const d = await dibujado(cols)
    expect(d.out).toBe(esperado)
    expect(anchoTexto(d.out)).toBeLessThanOrEqual(cols)
    expect(d.alto).toBe(1)
  }
  expect((await dibujado(160, false)).out).toBe(COMPLETO.replace('● trabajando +5', '● espera: 2.º plano (5)'))
  // Los colores: el separador en alga, el Nivel del contexto en verde, en marcha en celeste y programada en ámbar.
  const v = await $.ui.mount(banda(160))
  const color = async (re: RegExp) => ((await v.find({ type: 'Text', text: re })) as any)?.props.color
  expect(await color(/^ │ $/)).toBe('#8fb09e')
  expect(await color(/^ctx /)).toBe('#3fb27f')
  expect(await color(/^● 2 subagentes$/)).toBe('#1aa6df')
  expect(await color(/^ {2}◌ 1 programada · en 12m$/)).toBe('#e0a526')
  await v.unmount()
})

test('T66: el mini con poco ancho y sin filas quita la hora antes que trozos', async ($, on) => {
  const m = montar($, on)
  await m.preparar()
  await m.orden('mini')
  const v = await $.ui.mount(banda(75))
  const out = (await textos(v)).join('')
  await v.unmount()
  expect(out).toContain('◌ 1 programada')
  expect(out).not.toContain('· en')
  expect(anchoTexto(out)).toBeLessThanOrEqual(75)
})

test('T86 (Q-258): a 80 columnas el mini conserva «· en 4m» si quitarlo no hace caber otro trozo', async ($, on) => {
  const m = montar($, on, false, false, false, false, true, 4) // un solo subagente: sin la hora 54 y con ella 62
  await m.preparar()
  await m.orden('mini')
  const v = await $.ui.mount(banda(80))
  const out = (await textos(v)).join('')
  await v.unmount()
  expect(out).toBe('● trabajando +4 │ ● 1 subagente  ● 2 shells  ● 1 monitor  ◌ 1 programada · en 4m')
  expect(anchoTexto(out)).toBe(80)
  // Con una columna menos la hora no cabe y se quita, y es lo que hace caber un trozo más.
  const v2 = await $.ui.mount(banda(79))
  const out2 = (await textos(v2)).join('')
  await v2.unmount()
  expect(out2).toBe('● trabajando +4 │ ● 1 subagente  ● 2 shells  ● 1 monitor  ◌ 1 programada')
})

test('el mini, sin segundo plano ni cifras, solo dice la espera; en inglés, con sus palabras', async ($, on) => {
  const m = montar($, on, true)
  await $.turn.complete({ answer: '' } as any)
  await m.orden('mini')
  const v = await $.ui.mount(banda(160, false))
  expect((await textos(v)).join('')).toBe('✓ lista')
  await v.unmount()
  await m.preparar()
  await $.command.run({ command: 'gvterm-lang', args: 'en' } as any)
  const w = await $.ui.mount(banda(160))
  expect((await textos(w)).join('')).toBe('● working +3 │ ● 2 shells  ● 1 monitor  ◌ 1 scheduled · in 12m')
  await w.unmount()
})

const hayMini = async ($: any) => {
  const v = await $.ui.mount(banda(160))
  const n = (await textos(v)).length
  await v.unmount()
  return n > 0
}

test('T32 e: un ajuste del Panel que esperaba no lo reabre si el mini se puso mientras', async ($, on) => {
  const m = montar($, on)
  await m.orden('')
  await m.preparar()
  const antes = m.abiertos.length
  await $.tool.call({ tool: 'Bash', command: 'sleep 3', description: 'otro', run_in_background: true } as any) // más filas
  const r = m.retenerPanes()
  const turno = $.turn.complete({ answer: '' } as any) // refresca y lee ui.panes
  await r.lecturaTomada
  await m.orden('mini')
  r.soltar()
  await turno
  expect([m.abierto(), m.abiertos.length, await hayMini($)]).toEqual([false, antes, true])
})

test('T32 e: cambiar el idioma que esperaba no reabre el Panel si el mini se puso mientras', async ($, on) => {
  const m = montar($, on)
  await m.orden('')
  const antes = m.abiertos.length
  const r = m.retenerPanes()
  const lang = $.command.run({ command: 'gvterm-lang', args: 'en' } as any)
  await r.lecturaTomada
  await m.orden('mini')
  r.soltar()
  await lang
  expect([m.abierto(), m.abiertos.length, await hayMini($)]).toEqual([false, antes, true])
})

test('T32 f: si algo ataja el cierre del Panel, el mini no se pone y se dice', async ($, on) => {
  const m = montar($, on)
  await m.preparar()
  await m.orden('')
  m.negarCierre()
  expect((await m.orden('mini')).text).toContain('No se pudo cerrar el Panel')
  expect([m.abierto(), await hayMini($)]).toEqual([true, false])
})

test('T32 g: el aviso sin pantalla completa, en inglés, dice «Claude Code\'s fullscreen layout»', async ($, on) => {
  const m = montar($, on)
  await $.command.run({ command: 'gvterm-lang', args: 'en' } as any)
  const r = await $.command.run({ command: 'gvterm', args: 'full', presentation: { isFullscreen: false } } as any)
  expect(r.text).toContain("Claude Code's fullscreen layout")
})

// T57: las Vistas del Panel. La Vista activa es el único texto de botón en negrita (el nombre, no el título de columna).
const NOMBRES = /^[1-5] (General|Sesión|Máquina|Procesos|Ecosistema|Overview|Session|Machine|Processes|Ecosystem)$/
async function activa(v: any): Promise<string | undefined> {
  const l = (await v.findAll({ type: 'Text' })) as any[]
  return l.find(x => NOMBRES.test(x.text) && x.props.bold === true)?.text.slice(2)
}

test('T57: /gvterm <vista> elige la Vista por su nombre en español e inglés, sin tomar el foco', async ($, on) => {
  const m = montar($, on)
  on('store.set', () => ({ value: undefined }) as any)
  const ver = async () => { const v = await $.ui.mount(pane(160)); const a = await activa(v); await v.unmount(); return a }
  for (const [n, nombre] of [['sesion', 'Sesión'], ['Maquina', 'Máquina'], ['procesos', 'Procesos'], ['ecosistema', 'Ecosistema'], ['general', 'General']]) {
    expect((await m.orden(n)).text).toBe(`Panel de GVTerm: vista ${nombre}.`)
    expect(m.abiertos.at(-1).focus).toBeUndefined()
    expect(m.abierto()).toBe(true)
    expect(await ver()).toBe(nombre)
  }
  await $.command.run({ command: 'gvterm-lang', args: 'en' } as any)
  for (const [n, nombre] of [['session', 'Session'], ['machine', 'Machine'], ['processes', 'Processes'], ['ecosystem', 'Ecosystem'], ['overview', 'Overview']]) {
    expect((await m.orden(n)).text).toBe(`GVTerm panel: ${nombre} view.`)
    expect(await ver()).toBe(nombre)
  }
  // Un nombre desconocido contesta con la lista de Vistas y no cambia la Vista.
  expect((await m.orden('nada')).text).toBe('Unknown "nada". Use /gvterm, /gvterm full, /gvterm mini, /gvterm right, /gvterm bottom or /gvterm <view> (overview, session, machine, processes, ecosystem).')
  expect(await ver()).toBe('Overview')
  await $.command.run({ command: 'gvterm-lang', args: 'es' } as any)
  expect((await m.orden('nada')).text).toContain('(general, sesion, maquina, procesos, ecosistema)')
})

test('T57: /gvterm a secas reabre la última Vista usada', async ($, on) => {
  const m = montar($, on)
  const ver = async () => { const v = await $.ui.mount(pane(160)); const a = await activa(v); await v.unmount(); return a }
  await m.orden('procesos')
  expect((await m.orden('')).text).toBe('Panel de GVTerm cerrado.')
  expect((await m.orden('')).text).toBe('Panel de GVTerm abierto.')
  expect(await ver()).toBe('Procesos')
  await m.orden('general')
})

test('T57: pulsar un botón o su tecla cambia de Vista', async ($, on) => {
  const m = montar($, on)
  await m.orden('general')
  const v = await $.ui.mount(pane(160))
  const b = (await v.findAll({ type: 'Button' })) as any[]
  expect(b.map(x => x.props.hotkey)).toEqual(['1', '2', '3', '4', '5'])
  await v.press({ key: 'vista-maquina' })
  await v.unmount()
  const w = await $.ui.mount(pane(160))
  expect(await activa(w)).toBe('Máquina')
  await w.unmount()
  await m.orden('general')
})

// Los botones como los pinta el Panel: nombre (o inicial) y su marca de Estado, por Vista.
async function leerBotones($: any, cols: number): Promise<Record<string, string>> {
  const v = await $.ui.mount(pane(cols))
  const l = await textos(v)
  await v.unmount()
  // Tras cada nombre (o inicial) sale, si lo lleva, su marca de Estado.
  const r: Record<string, string> = {}
  const marca = /^ [✗◌]$/
  const boton = /^[1-5] (G|S|M|P|E|General|Sesión|Máquina|Procesos|Ecosistema)$/
  const nombres = ['general', 'sesion', 'maquina', 'procesos', 'ecosistema']
  let k = 0
  for (const x of l.slice(0, 12)) {
    if (marca.test(x)) { r[nombres[k - 1]] += x; continue }
    if (k < 5 && boton.test(x)) { expect(x[0]).toBe(String(k + 1)); r[nombres[k++]] = x.slice(2) }
  }
  return r
}

test('T57: cada botón lleva el peor Estado de su Vista y la activa, su Acento', async ($, on) => {
  const m = montar($, on)
  await m.preparar()
  m.fallar() // un subagente que se vio en marcha acaba mal
  await $.turn.complete({ answer: '' } as any)
  await m.orden('sesion')
  const b = await leerBotones($, 160)
  expect(Object.keys(b)).toHaveLength(5)
  expect(b.procesos).toContain('✗')
  expect(b.sesion).not.toMatch(/[✗◌]/) // la activa se marca con Acento, no con Estado
  expect(b.maquina).not.toMatch(/[✗◌]/)
  expect(b.general).toContain('✗') // la General lleva el peor de las demás
  await m.orden('general')
})

test('T57: por debajo de 62 columnas los botones se quedan en la inicial, salvo el de la Vista activa; siempre cinco', async ($, on) => {
  const m = montar($, on)
  await m.orden('procesos')
  const corto = await leerBotones($, 61)
  expect(Object.values(corto)).toHaveLength(5)
  expect(corto.procesos).toContain('Procesos')
  expect(corto.sesion.trim()).toBe('S')
  expect(corto.maquina.trim()).toBe('M')
  expect(corto.ecosistema.trim()).toBe('E')
  expect(corto.general.trim()).toBe('G')
  const ancho = await leerBotones($, 62)
  expect(ancho.sesion).toContain('Sesión')
  expect(ancho.ecosistema).toContain('Ecosistema')
  await m.orden('general')
})

test('T57: una Vista sin datos dice qué falta y cómo tenerlo, en español e inglés', async ($, on) => {
  const m = montar($, on, true)
  on('store.set', () => ({ value: undefined }) as any)
  const dice = async () => { const v = await $.ui.mount(pane(160)); const l = await textos(v); await v.unmount(); return l.join('|') }
  await m.orden('procesos')
  expect(await dice()).toContain('Nada en segundo plano: lanza un subagente, un shell o un monitor en segundo plano y saldrá aquí.')
  await m.orden('ecosistema')
  expect(await dice()).toContain('Sin filas de grun: instala `grun`')
  await m.orden('maquina')
  const l = await dice()
  expect(l).toContain('Sin datos de la máquina: hacen falta sensores de temperatura')
  expect(l).not.toContain('MÁQUINA')
  await $.command.run({ command: 'gvterm-lang', args: 'en' } as any)
  await m.orden('processes')
  expect(await dice()).toContain('Nothing in the background: start a subagent')
  await m.orden('ecosystem')
  expect(await dice()).toContain('No grun rows: install `grun`')
  await m.orden('machine')
  expect(await dice()).toContain('No machine data: needs temperature sensors')
  await m.orden('overview')
})

test('T57: sesión: columnas y FLUJO, sin MÁQUINA ni la tabla; procesos: la tabla sin columnas', async ($, on) => {
  const m = montar($, on)
  await m.preparar()
  const dice = async () => { const v = await $.ui.mount(pane(160)); const l = await textos(v); await v.unmount(); return l }
  await m.orden('sesion')
  let l = await dice()
  expect(l).toEqual(expect.arrayContaining(['SESIÓN', 'USO', 'LÍMITES']))
  expect(l).not.toContain('MÁQUINA')
  expect(l).not.toContain('claude plugin test mod')
  await m.orden('procesos')
  l = await dice()
  expect(l).toContain('claude plugin test mod')
  expect(l).not.toContain('SESIÓN')
  expect(l).not.toContain('MÁQUINA')
  await m.orden('maquina')
  l = await dice()
  expect(l).toContain('Sin datos de la máquina: hacen falta sensores de temperatura (k10temp, coretemp, amdgpu) o un servidor de IA local (Ollama, llama.cpp, LM Studio) en marcha.')
  expect(l).not.toContain('claude plugin test mod')
  await m.orden('general')
})

test('T57: cada Vista pide su altura y cambiar de Vista la cambia', async ($, on) => {
  const m = montar($, on)
  await m.preparar()
  const v = await $.ui.mount(pane(160)) // fija el ancho para el cálculo de filas
  await v.unmount()
  const filas = async (n: string) => { await m.orden(n); return m.abiertos.at(-1).rows }
  const general = await filas('general')
  const sesion = await filas('sesion')
  const maquina = await filas('maquina')
  const procesos = await filas('procesos')
  const ecosistema = await filas('ecosistema')
  expect(sesion).toBe(7) // botones + columnas de 6
  expect(maquina).toBe(6) // sin sensores ni modelos: botones + su aviso, con el mínimo de 6
  expect(procesos).toBe(1 + 2 + 6) // botones, separador, cabecera y seis filas
  expect(ecosistema).toBe(6)
  expect(general).toBe(1 + 6 + 2 + 6)
  await m.orden('general')
})

// T57: la General. Un bloque por Vista (Sesión, Procesos, Máquina, Ecosistema); lo que no cabe se quita desde el final.
const paneG = (cols: number, filas: number, placement: 'inline' | 'full') => ({ plugin: 'gvterm', component: 'Pane', requestId: 'gvterm',
  surface: 'terminal', props: { title: 'x', isFocused: false, bodyColumns: cols, placement, scroll: { offset: 0, bodyRows: filas }, view: {} } }) as any
const generalEn = async ($: any, filas: number, placement: 'inline' | 'full' = 'inline') => {
  const v = await $.ui.mount(paneG(160, filas, placement))
  const l = await textos(v)
  await v.unmount()
  return l
}

test('T91: un bloque con `minimo` que no cabe entero entra recortado, y sin ninguna fila libre no', () => {
  const b = [{ vista: 'sesion' as const, compacto: 4, detalle: 4 }, { vista: 'ecosistema' as const, compacto: 2, detalle: 6, minimo: 1 }]
  expect(repartoGeneral(b, 5, false)).toEqual({ caben: [{ vista: 'sesion', detalle: false }, { vista: 'ecosistema', detalle: false, filas: 1 }], fuera: [] })
  expect(repartoGeneral(b, 4, false).fuera).toEqual(['ecosistema'])
  expect(repartoGeneral(b, 5, true).caben.map(c => c.detalle)).toEqual([true, false])
})

test('T57: repartoGeneral quita bloques enteros desde el final y a pantalla completa sube al detalle lo que cabe', () => {
  const b = [
    { vista: 'sesion' as const, compacto: 6, detalle: 6 }, { vista: 'procesos' as const, compacto: 4, detalle: 9 },
    { vista: 'maquina' as const, compacto: 1, detalle: 7 }, { vista: 'ecosistema' as const, compacto: 1, detalle: 5 },
  ]
  expect(repartoGeneral(b, 11, false)).toEqual({ caben: b.slice(0, 3).map(x => ({ vista: x.vista, detalle: false })), fuera: ['ecosistema'] })
  // Se quita desde el final: si el tercero no cabe, el cuarto tampoco aunque sea de una fila.
  expect(repartoGeneral(b, 10, false).fuera).toEqual(['maquina', 'ecosistema'])
  expect(repartoGeneral(b, 5, false).caben).toEqual([{ vista: 'sesion', detalle: false }]) // el primero siempre se queda
  expect(repartoGeneral(b, 100, false).fuera).toEqual([])
  // Pantalla completa: detalle por orden mientras quepa.
  const lleno = repartoGeneral(b, 25, true)
  expect(lleno.fuera).toEqual([])
  expect(lleno.caben.map(c => c.detalle)).toEqual([true, true, true, false]) // 12 + 5 + 6 = 23; el cuarto pasa de 25
  expect(repartoGeneral(b, 12, true).caben.map(c => c.detalle)).toEqual([true, false, false, false])
})

test('T57: la General quita el bloque que no cabe y el botón de su Vista lleva «…»', async ($, on) => {
  const m = montar($, on)
  await m.preparar()
  await m.orden('general')
  const todo = await generalEn($, 30)
  expect(todo).toContain('claude plugin test mod')
  expect(todo).not.toContain('…')
  // 1 de botones + 6 de Sesión caben en 7; Procesos (8 filas) no.
  const corto = await generalEn($, 7)
  expect(corto).toContain('SESIÓN')
  expect(corto).not.toContain('claude plugin test mod')
  expect(corto.filter(x => x.includes('…'))).toEqual([' …'])
  expect(corto[corto.indexOf('4 Procesos') + 1]).toBe(' …') // en el botón de Procesos, no en otro
  await m.orden('general')
})

test('T57: un bloque sin nada que decir no sale ni marca «…»', async ($, on) => {
  const m = montar($, on, true)
  await m.orden('general')
  const l = await generalEn($, 30, 'full')
  expect(l).toContain('SESIÓN')
  for (const x of ['SEGUNDO PLANO', 'MÁQUINA', 'ECOSISTEMA']) expect(l).not.toContain(x)
  expect(l.some(x => x.includes('…'))).toBe(false)
})

test('T57: a pantalla completa cada bloque da más detalle que en el Panel; los bloques y su orden son los mismos', async ($, on) => {
  const m = montar($, on)
  await m.preparar()
  m.fallar() // el subagente «b» acaba mal: ya no está activo
  await $.turn.complete({ answer: '' } as any)
  await m.orden('general')
  const panel = await generalEn($, 40, 'inline')
  const lleno = await generalEn($, 40, 'full')
  expect(panel).toContain('tarea a')
  expect(panel).not.toContain('tarea b') // en el Panel, solo las filas activas
  expect(lleno).toContain('tarea a')
  expect(lleno).toContain('tarea b') // a pantalla completa, todas
  const titulos = (l: string[]) => ['SESIÓN', 'SEGUNDO PLANO'].filter(x => l.includes(x))
  expect(titulos(panel)).toEqual(['SESIÓN', 'SEGUNDO PLANO'])
  expect(titulos(lleno)).toEqual(titulos(panel))
  for (const l of [panel, lleno]) expect(l.indexOf('SESIÓN')).toBeLessThan(l.indexOf('SEGUNDO PLANO'))
  expect(lleno.length).toBeGreaterThan(panel.length)
  await m.orden('general')
})

test('T57: la Vista vacía reserva las filas de su texto a 80 columnas, en español e inglés', async ($, on) => {
  const m = montar($, on, true)
  on('store.set', () => ({ value: undefined }) as any)
  const alto = async (marca: string) => {
    const v = await $.ui.mount(pane(80))
    const l = await textos(v)
    await v.unmount()
    const texto = l.find(x => x.includes(marca))!
    expect(texto).toBeDefined()
    return { filas: filasPanel(), texto }
  }
  const casos: [string, string, string][] = [
    ['procesos', 'Nada en segundo plano', 'processes'], ['ecosistema', 'Sin filas de grun', 'ecosystem'], ['maquina', 'Sin datos de la máquina', 'machine'],
  ]
  for (const [es, marca] of casos.map(c => [c[0], c[1]])) {
    await m.orden(es)
    const { filas, texto } = await alto(marca)
    expect(filas).toBeGreaterThanOrEqual(1 + Math.ceil(texto.length / 78))
  }
  await $.command.run({ command: 'gvterm-lang', args: 'en' } as any)
  for (const [, marca, en] of [['', 'Nothing in the background', 'processes'], ['', 'No grun rows', 'ecosystem'], ['', 'No machine data', 'machine']]) {
    await m.orden(en)
    const { filas, texto } = await alto(marca)
    expect(filas).toBeGreaterThanOrEqual(1 + Math.ceil(texto.length / 78))
  }
  await m.orden('overview')
})

test('T57: /gvterm <vista> con el Panel sin sitio responde que espera, no la vista', async ($, on) => {
  const m = montar($, on, false, false, true)
  expect((await m.orden('sesion')).text).toBe('El panel se abrirá cuando la terminal sea más ancha.')
})

// Las claves React de los bloques de la General van al mismo array: no pueden repetirse entre bloques.
test('la General a pantalla completa con la Máquina en detalle no repite claves entre bloques', async ($, on) => {
  mock.clock(on, { now: T0 })
  on('command.register', () => ({ value: { command: 'gvterm' } }))
  on('store.get', () => ({ value: 'es' }) as any)
  on('ui.invalidate', () => ({ value: undefined }) as any)
  on('ui.panes', () => ({ value: [] }) as any)
  on('agent.list', () => ({ value: [] }) as any)
  on('process.run', (_, e: any) => ({ value: { exitCode: 0, stdout: JSON.stringify(e).includes('hwmon') ? 'coretemp 71000\n' : '', stderr: '' } }) as any)
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.complete', () => ({ text: '' }) as any)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.turn.complete({ answer: '' } as any)
  const v = await $.ui.mount(paneG(160, 60, 'full'))
  const l = await textos(v)
  expect(l).toContain('SESIÓN')
  expect(l).toContain('MÁQUINA')
  const claves = ((await v.findAll({ type: 'Box' })) as any[]).map(b => b.key ?? b.props?.key).filter(Boolean) as string[]
  expect(claves).toContain('sesion-cols')
  expect(claves).toContain('maq-cols')
  expect(claves.filter(k => k === 'cols')).toEqual([])
  await v.unmount()
})

// ── T76: huecos de T22, T41 y T57 ──────────────────────────────────────────────────────

// Un motor con lo justo para controlar cada entrada del peor Estado: lo que dice grun, las temperaturas, los commits sin subir
// y el estado de un subagente. Sin cifras de sesión, para que el contexto no cuente.
type Entradas = { grun?: string; temp?: string; sinSubir?: number; agente?: string }
const GRUN_FILAS = (espera: boolean) => JSON.stringify({ schema: 'grun.status/0', resources: {
  gpu: { busy: true, capacity: 1, holder: { app: 'forge', pid: 11 }, waits: espera ? [{ app: 'image-gen', pid: 12, resource: 'gpu' }] : [] } },
  warnings: [] })
function montarE($: any, on: any, e: Entradas = {}) {
  mock.clock(on, { now: T0 })
  let abierto = false
  const abiertos: any[] = []
  on('command.register', () => ({ value: { command: 'gvterm' } }))
  on('store.get', () => ({ value: 'es' }) as any)
  on('ui.open', (_: any, ev: any) => { abiertos.push(ev); abierto = true; return { value: { isPlaced: true } } })
  on('ui.panes', () => ({ value: abierto ? [{ id: 'gvterm' }] : [] }) as any)
  on('ui.close', () => { abierto = false; return { value: undefined } as any })
  on('ui.invalidate', () => ({ value: undefined }) as any)
  on('ui.toast', () => ({ value: undefined }) as any)
  on('agent.list', () => ({ value: e.agente ? [{ id: 'a', description: 'tarea', label: 'a', type: 'gw-worker', status: e.agente,
    taskStatus: 'running', model: 'claude-sonnet-5-5', effort: 'medium', tokenCount: 1000, startTime: T0 - 5000, cost: { usd: 0.1 } }] : [] }) as any)
  on('session.usage', () => { throw new Error('sin cifras') })
  on('process.run', (_: any, ev: any) => {
    const es = (...argv: string[]) => JSON.stringify(ev.argv) === JSON.stringify(argv)
    const sale = (stdout: string, exitCode = 0) => ({ value: { exitCode, stdout, stderr: '' } }) as any
    // Con la raíz hay Proyecto, y sin Proyecto la Línea de estado no pinta nada.
    if (es('git', 'rev-parse', '--show-toplevel')) return sale('/repo/demo')
    if (es('grun', 'status', '--json')) return e.grun ? sale(e.grun) : sale('', 1)
    if (ev.argv.length === 3 && es('sh', '-c', ev.argv[2]) && ev.argv[2].includes('/sys/class/hwmon/')) return sale(e.temp ?? '')
    if (es('git', 'rev-list', '--count', '@{upstream}..HEAD')) return e.sinSubir === undefined ? sale('', 1) : sale(String(e.sinSubir))
    return sale('')
  })
  on('turn.complete', () => ({ text: '' }) as any)
  on('tool.call', () => ({ result: {} }) as any)
  const turno = () => $.turn.complete({ answer: '' } as any)
  return { turno, abiertos, abierto: () => abierto }
}

// Los botones de las cinco Vistas tras una vuelta del reloj, con la General a un lado para no ser la activa.
async function botonesTras($: any, on: any, e: Entradas, vista = 'ecosistema') {
  const m = montarE($, on, e)
  await m.turno()
  await $.command.run({ command: 'gvterm', args: vista } as any)
  const b = await leerBotones($, 160)
  await $.command.run({ command: 'gvterm', args: 'general' } as any)
  return b
}
const sinMarca = (b: Record<string, string>, ...vistas: string[]) => { for (const v of vistas) expect(b[v]).not.toMatch(/[✗◌]/) }

test('T22: /gvterm-full con isFullscreen falso abre el Panel donde cabe (sin placement full) y lo dice', async ($, on) => {
  const m = montarE($, on)
  const r = await $.command.run({ command: 'gvterm-full', presentation: { isFullscreen: false, columns: 120 } } as any)
  expect(r.text).toBe('La ventana entera pide la pantalla completa de Claude Code: Panel de GVTerm abierto donde cabe.')
  expect(m.abiertos.at(-1).placement).toBeUndefined()
  expect(m.abierto()).toBe(true)
})

test('T41: las filas de grun salen en la vista completa y no en /gvterm mini ni en la Línea de estado', async ($, on) => {
  const m = montarE($, on, { grun: GRUN_FILAS(true) })
  await m.turno()
  const completa = await $.ui.mount(paneG(160, 60, 'full'))
  const lc = await textos(completa)
  await completa.unmount()
  expect(lc).toContain('forge')
  expect(lc).toContain('image-gen')
  await $.command.run({ command: 'gvterm', args: 'mini' } as any)
  const mini = await $.ui.mount(banda(160))
  const lm = (await textos(mini)).join('|')
  await mini.unmount()
  expect(lm.length).toBeGreaterThan(0) // el mini existe: el contraste no es vacío
  expect(lm).not.toMatch(/forge|image-gen|grun/)
  const linea = await $.ui.mount({ plugin: 'gvterm', component: 'StatusLine', surface: 'terminal', props: { isWorking: false, text: '' } } as any)
  const ll = (await textos(linea)).join('|')
  await linea.unmount()
  await $.command.run({ command: 'gvterm', args: 'mini' } as any) // quita el mini: es estado de módulo del mod
  expect(ll).toContain('◆ demo') // la Línea de estado se ha pintado: el contraste no es vacío
  expect(ll).not.toMatch(/forge|image-gen|grun/)
})

test('T57: ◌ en Sesión con commits sin subir; sin ellos, ningún botón', async ($, on) => {
  const b = await botonesTras($, on, { sinSubir: 2 })
  expect(b.sesion).toContain('◌')
  expect(b.sesion).not.toContain('✗')
  expect(b.general).toContain('◌')
  sinMarca(b, 'maquina', 'procesos', 'ecosistema')
})

const bordeTemp = (grados: number, marca: string) => async ($: any, on: any) => {
  const b = await botonesTras($, on, { temp: `k10temp ${grados}000` })
  expect(b.maquina.replace(/^\S+/, '').trim()).toBe(marca)
}
test('T57: Máquina a 84 °C no lleva marca', bordeTemp(84, ''))
test('T57: Máquina a 85 °C lleva ◌', bordeTemp(85, '◌'))
test('T57: Máquina a 94 °C lleva ◌', bordeTemp(94, '◌'))
test('T57: Máquina a 95 °C lleva ✗', bordeTemp(95, '✗'))

test('T57: Máquina con la GPU a 95 °C da ✗ y la General lo hereda', async ($, on) => {
  const b = await botonesTras($, on, { temp: 'k10temp 40000\namdgpu 95000' })
  expect(b.maquina).toContain('✗')
  expect(b.general).toContain('✗')
  sinMarca(b, 'sesion', 'procesos', 'ecosistema')
})

test('T57: ◌ en Ecosistema con una fila de grun esperando', async ($, on) => {
  const b = await botonesTras($, on, { grun: GRUN_FILAS(true) }, 'sesion')
  expect(b.ecosistema).toContain('◌')
  sinMarca(b, 'maquina', 'procesos')
  expect(b.general).toContain('◌')
})

test('T57: grun sin nadie esperando no marca Ecosistema ni la General', async ($, on) => {
  const b = await botonesTras($, on, { grun: GRUN_FILAS(false) }, 'sesion')
  sinMarca(b, 'ecosistema', 'general')
})

test('T57: ◌ en Procesos con un agente en espera', async ($, on) => {
  const b = await botonesTras($, on, { agente: 'waiting' })
  expect(b.procesos).toContain('◌')
  expect(b.procesos).not.toContain('✗')
  expect(b.general).toContain('◌')
  sinMarca(b, 'sesion', 'maquina', 'ecosistema')
})
