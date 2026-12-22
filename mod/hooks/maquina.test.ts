import { expect, mock } from 'claude-code/testing'
import { test } from './plazo'
import { anchoTexto, repartoGeneral, barrasDe, filasGrafica, muestrasQueCaben, seriesGrafica, type BloqueGeneral, type Muestra } from './register'

// T58: la Máquina (RAM, swap, disco, batería, red y GPU). El doble responde lo que diría el script de lectura en Linux;
// las líneas son las de una Deck (/proc/meminfo, df -Pk, /sys/class/power_supply, /sys/class/drm, /proc/net/dev).

const MAGENTA = '#e0559a'
const AMBAR = '#e0a526'
const GIB_KIB = 1024 * 1024

type Lectura = {
  ram?: [total: number, libre: number] | null // KiB
  swap?: [total: number, libre: number] | null
  home?: [libre: number, pct: number] | null // KiB, %
  tmp?: [libre: number, pct: number] | null
  bat?: string[]
  gpu?: string[]
  red?: boolean
  iface?: string[]
  dev?: [string, number, number][]
}

const df = (clave: string, [libre, pct]: [number, number]) => `${clave} /dev/nvme0n1p8    236857156 189401736    ${libre}       ${pct}% /x`
const dev = ([i, rx, tx]: [string, number, number]) => `dev ${i}: ${rx} 1 0 0 0 0 0 0 ${tx} 1 0 0 0 0 0 0`

function salida(l: Lectura): string {
  const s: string[] = []
  if (l.ram) s.push(`mem MemTotal ${l.ram[0]}`, `mem MemAvailable ${l.ram[1]}`)
  if (l.swap) s.push(`mem SwapTotal ${l.swap[0]}`, `mem SwapFree ${l.swap[1]}`)
  if (l.home) s.push(df('home', l.home))
  if (l.tmp) s.push(df('tmp', l.tmp))
  for (const b of l.bat ?? []) s.push('bat ' + b)
  for (const g of l.gpu ?? []) s.push('gpu ' + g)
  if (l.red) s.push('red')
  for (const i of l.iface ?? []) s.push('iface ' + i)
  for (const d of l.dev ?? []) s.push(dev(d))
  return s.join('\n') + '\n'
}

// Todo lo que se puede leer, sin nada con Estado.
const TODO: Lectura = {
  ram: [16 * GIB_KIB, 12 * GIB_KIB], swap: [8 * GIB_KIB, 6 * GIB_KIB], home: [45 * GIB_KIB, 80], tmp: [6 * GIB_KIB, 13],
  bat: ['76 Not charging'], gpu: ['1073741824 85184512 7'], red: true, iface: ['wlan0'], dev: [['lo', 9, 9], ['wlan0', 0, 0]],
}

const pane = (cols = 160, placement = 'full') => ({ plugin: 'gvterm', component: 'Pane', requestId: 'gvterm', surface: 'terminal',
  props: { title: 'x', isFocused: false, bodyColumns: cols, placement, scroll: { offset: 0, bodyRows: 60 }, view: {} } }) as any

function montar($: any, on: any) {
  const reloj = mock.clock(on, { now: 1_000_000 })
  const estado = { lectura: {} as Lectura, codigo: 0, temp: '' }
  const abiertos: any[] = []
  let abierto = false
  on('command.register', () => ({ value: { command: 'gvterm' } }))
  on('store.get', () => ({ value: 'es' }) as any)
  on('store.set', () => ({ value: undefined }) as any)
  on('ui.open', (_: any, ev: any) => { abiertos.push(ev); abierto = true; return { value: { isPlaced: true } } })
  on('ui.panes', () => ({ value: abierto ? [{ id: 'gvterm' }] : [] }) as any)
  on('ui.close', () => { abierto = false; return { value: undefined } as any })
  on('ui.invalidate', () => ({ value: undefined }) as any)
  on('ui.toast', () => ({ value: undefined }) as any)
  on('agent.list', () => ({ value: [] }) as any)
  on('process.run', (_: any, ev: any) => {
    const maquina = ev.argv[0] === 'sh' && ev.argv[2].includes('/proc/meminfo')
    const sensores = ev.argv[0] === 'sh' && ev.argv[2].includes('hwmon')
    return { value: { exitCode: maquina ? estado.codigo : 0, stdout: maquina ? salida(estado.lectura) : sensores ? estado.temp : '', stderr: '' } } as any
  })
  on('session.usage', () => ({ value: { context: { percent: 54, tokens: 86_000, window: 160_000 }, cost: { usd: 3.21 }, rateLimits: [] } }) as any)
  on('turn.complete', () => ({ text: '' }) as any)
  const turno = () => $.turn.complete({ answer: '' } as any)
  const orden = (a: string) => $.command.run({ command: 'gvterm', args: a } as any)
  // Lee y pinta la Vista Máquina (o la que se diga).
  const ver = async (lectura: Lectura, vista = 'maquina') => {
    estado.lectura = lectura
    await turno()
    await orden(vista)
    const v = await $.ui.mount(pane())
    const todos = (await v.findAll({ type: 'Text' })) as any[]
    await v.unmount()
    return todos.map(x => ({ texto: x.text as string, color: x.props?.color as string | undefined }))
  }
  // La fila MÁQUINA de la General en el Panel: sus textos, del título a lo que venga después.
  const compacta = async (lectura: Lectura, cols = 200) => {
    estado.lectura = lectura
    await turno()
    await orden('general')
    const v = await $.ui.mount(pane(cols, 'inline'))
    const todos = ((await v.findAll({ type: 'Text' })) as any[]).map(x => ({ texto: x.text as string, color: x.props?.color as string | undefined }))
    await v.unmount()
    const i = todos.findIndex(x => x.texto === 'MÁQUINA')
    return i < 0 ? [] : todos.slice(i + 1).map(x => ({ ...x, texto: x.texto.trim() }))
  }
  // El mini puesto (`/gvterm mini`), dibujado con `cols` columnas.
  const mini = async (lectura: Lectura, cols = 200) => {
    estado.lectura = lectura
    await turno()
    const v = await $.ui.mount({ plugin: 'gvterm', component: 'AbovePrompt', surface: 'terminal',
      props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 5, bodyColumns: cols, scroll: { offset: 0, bodyRows: 5 }, view: {} } } as any)
    const todos = ((await v.findAll({ type: 'Text' })) as any[]).map(x => ({ texto: x.text as string, color: x.props?.color as string | undefined }))
    await v.unmount()
    return todos
  }
  return { reloj, estado, abiertos, turno, orden, ver, compacta, mini }
}

type Textos = { texto: string; color: string | undefined }[]
const dice = (l: Textos) => l.map(x => x.texto)
// El valor de la fila cuya etiqueta se da: el texto que la sigue.
const valor = (l: Textos, etiqueta: string) => {
  const i = l.findIndex(x => x.texto === etiqueta)
  return i < 0 ? undefined : l[i + 1]
}
const ETIQUETAS = ['RAM', 'Swap', 'Disco ~', '/tmp', 'Batería', 'Red', 'Uso GPU', 'VRAM']

test('T58: un df colgado no se lleva el resto de la lectura', async ($, on) => {
  const guiones: string[] = []
  on('process.run', (_: any, ev: any) => {
    if (ev.argv[0] === 'sh') guiones.push(ev.argv[2])
    return { value: { exitCode: 0, stdout: '', stderr: '' } } as any
  })
  on('store.get', () => ({ value: 'es' }) as any)
  on('turn.complete', () => ({ text: '' }) as any)
  await $.turn.complete({ answer: '' } as any)
  const guion = guiones.find(g => g.includes('/proc/meminfo')) ?? ''
  // Cada `df` con plazo propio, menor que el del proceso entero (3 s).
  expect(guion.match(/timeout 1 df -Pk/g)?.length).toBe(2)
  expect(guion.match(/df -Pk/g)?.length).toBe(2)
})

test('T58: cada dato leído sale en su fila', async ($, on) => {
  const m = montar($, on)
  await m.ver(TODO)
  await m.reloj.advance(10_000)
  const l = await m.ver({ ...TODO, dev: [['lo', 9e9, 9e9], ['wlan0', 20 * 1024 * 1024, 300 * 1024]] })
  expect(valor(l, 'RAM')?.texto).toBe('25% · 4.0/16.0 GiB')
  expect(valor(l, 'Swap')?.texto).toBe('2.0/8.0 GiB')
  expect(valor(l, 'Disco ~')?.texto).toBe('80% · 45.0 GiB libres')
  expect(valor(l, '/tmp')?.texto).toBe('13% · 6.0 GiB libres')
  expect(valor(l, 'Batería')?.texto).toBe('76% sin cargar')
  expect(valor(l, 'Red')?.texto).toBe('↓ 2 MiB/s ↑ 30 KiB/s') // bytes entre las dos lecturas, sin `lo`
  expect(valor(l, 'Uso GPU')?.texto).toBe('7%')
  expect(valor(l, 'VRAM')?.texto).toBe('0.1/1.0 GiB')
  await m.orden('general')
})

test('T58: lo que no se puede leer no sale', async ($, on) => {
  const m = montar($, on)
  const l = await m.ver({ ram: [16 * GIB_KIB, 12 * GIB_KIB] })
  expect(dice(l)).toContain('RAM')
  for (const e of ETIQUETAS.slice(1)) expect(dice(l)).not.toContain(e)
  // Sin swap, sin su fila; GPU sin uso ni VRAM usada; RAM sin MemAvailable.
  const g = await m.ver({ swap: [0, 0], gpu: ['1073741824 - -'], home: [45 * GIB_KIB, 80] })
  for (const e of ['RAM', 'Swap', '/tmp', 'Uso GPU', 'VRAM']) expect(dice(g)).not.toContain(e)
  expect(dice(g)).toContain('Disco ~')
  // Sin nada que leer, la Vista dice que no hay datos.
  const nada = await m.ver({})
  expect(dice(nada).join('|')).toContain('Sin datos de la máquina')
  await m.orden('general')
})

test('T58: si la lectura falla, los datos anteriores dejan de salir', async ($, on) => {
  const m = montar($, on)
  expect(dice(await m.ver(TODO))).toContain('RAM')
  m.estado.codigo = 1
  expect(dice(await m.ver(TODO))).not.toContain('RAM')
  await m.orden('general')
})

test('T58: con varias baterías la de menos carga y con varias GPU la de más VRAM', async ($, on) => {
  const m = montar($, on)
  const l = await m.ver({ bat: ['90 Charging', '40 Discharging'], gpu: ['1073741824 0 3', '8589934592 1073741824 55', '536870912 0 9'] })
  expect(valor(l, 'Batería')?.texto).toBe('40% sin cargar')
  expect(valor(l, 'Uso GPU')?.texto).toBe('55%')
  expect(valor(l, 'VRAM')?.texto).toBe('1.0/8.0 GiB')
  await m.orden('general')
})

test('T58: la red necesita dos lecturas; sin ninguna activa dice «sin red»', async ($, on) => {
  const m = montar($, on)
  const red: Lectura = { ram: [16 * GIB_KIB, 12 * GIB_KIB], red: true, iface: ['wlan0'], dev: [['wlan0', 1000, 1000]] }
  expect(dice(await m.ver(red))).not.toContain('Red') // la primera lectura no da tasa
  await m.reloj.advance(10_000)
  // Lo que pasa por una interfaz que no está activa no cuenta.
  const l = await m.ver({ ...red, dev: [['wlan0', 11_240, 1000], ['docker0', 9e9, 9e9]] })
  expect(valor(l, 'Red')?.texto).toBe('↓ 1 KiB/s ↑ 0 KiB/s')
  const sin = await m.ver({ red: true, dev: [['wlan0', 11_240, 1000]] })
  expect(valor(sin, 'Red')?.texto).toBe('◌ sin red')
  expect(valor(sin, 'Red')?.color).toBe(AMBAR)
  // Si no se pudo mirar la red, no hay fila (ni «sin red»).
  expect(dice(await m.ver({ ram: red.ram }))).not.toContain('Red')
  await m.orden('general')
})

// Cada umbral por sus dos lados: la marca del texto, su color y la del botón de la Vista.
async function umbral($: any, on: any, etiqueta: string, casos: [Lectura, string][]) {
  const m = montar($, on)
  for (const [lectura, marca] of casos) {
    const v = valor(await m.ver(lectura), etiqueta)!
    const nota = `${etiqueta} ${JSON.stringify(lectura)}`
    expect([nota, v.texto.match(/^[✗◌]/)?.[0] ?? '']).toEqual([nota, marca])
    expect([nota, v.color === MAGENTA ? '✗' : v.color === AMBAR ? '◌' : '']).toEqual([nota, marca])
    // El botón de Máquina, visto desde otra Vista, lleva esa marca.
    const b = dice(await m.ver(lectura, 'ecosistema'))
    const i = b.findIndex(x => x.startsWith('3 Máquina'))
    expect([nota, b.slice(i, i + 3).join('').match(/^3 Máquina ([✗◌])/)?.[1] ?? '']).toEqual([nota, marca])
  }
  await m.orden('general')
}

test('T58: RAM ◌ desde el 85 % y ✗ desde el 95 %', async ($, on) => {
  const ram = (libre: number): Lectura => ({ ram: [1_000_000, libre] })
  await umbral($, on, 'RAM', [[ram(151_000), ''], [ram(150_000), '◌'], [ram(51_000), '◌'], [ram(50_000), '✗']])
})

test('T58: el disco de $HOME ◌ desde el 90 % o con menos de 2 GiB, ✗ desde el 97 % o con menos de 512 MiB', async ($, on) => {
  const d = (libre: number, pct: number): Lectura => ({ home: [libre, pct] })
  await umbral($, on, 'Disco ~', [
    [d(10 * GIB_KIB, 89), ''], [d(10 * GIB_KIB, 90), '◌'], [d(10 * GIB_KIB, 96), '◌'], [d(10 * GIB_KIB, 97), '✗'],
    [d(2 * GIB_KIB, 50), ''], [d(2 * GIB_KIB - 1, 50), '◌'], [d(GIB_KIB / 2, 50), '◌'], [d(GIB_KIB / 2 - 1, 50), '✗'],
  ])
})

test('T58: /tmp lleva los mismos umbrales', async ($, on) => {
  const d = (libre: number, pct: number): Lectura => ({ tmp: [libre, pct] })
  await umbral($, on, '/tmp', [
    [d(10 * GIB_KIB, 89), ''], [d(10 * GIB_KIB, 90), '◌'], [d(10 * GIB_KIB, 97), '✗'],
    [d(2 * GIB_KIB - 1, 50), '◌'], [d(GIB_KIB / 2 - 1, 50), '✗'],
  ])
})

test('T58: la batería sin cargar ◌ desde el 20 % y ✗ desde el 10 %; cargando, sin Estado', async ($, on) => {
  const b = (x: string): Lectura => ({ bat: [x] })
  await umbral($, on, 'Batería', [
    [b('21 Discharging'), ''], [b('20 Discharging'), '◌'], [b('11 Discharging'), '◌'], [b('10 Discharging'), '✗'],
    [b('20 Not charging'), '◌'], [b('5 Charging'), ''],
  ])
})

test('T58: la swap, el uso de GPU y la VRAM no llevan Estado', async ($, on) => {
  const m = montar($, on)
  const lleno: Lectura = { swap: [8 * GIB_KIB, 0], gpu: ['1073741824 1073741824 100'] }
  const l = await m.ver(lleno)
  for (const e of ['Swap', 'Uso GPU', 'VRAM']) {
    expect([e, valor(l, e)?.texto !== undefined]).toEqual([e, true])
    expect(valor(l, e)?.texto).not.toMatch(/^[✗◌]/)
    expect([MAGENTA, AMBAR]).not.toContain(valor(l, e)?.color)
  }
  const b = dice(await m.ver(lleno, 'ecosistema'))
  const i = b.findIndex(x => x.startsWith('3 Máquina'))
  expect(b.slice(i, i + 3).join('')).not.toMatch(/^3 Máquina [✗◌]/)
  await m.orden('general')
})

test('T58: la Vista Máquina pide una fila por dato', async ($, on) => {
  const m = montar($, on)
  const filas = async (lectura: Lectura) => {
    await m.ver(lectura)
    return m.abiertos.at(-1).rows
  }
  // botones + título, CPU, GPU, los datos y Agentes; el mínimo del Panel es 6.
  expect(await filas({ ram: [16 * GIB_KIB, 12 * GIB_KIB] })).toBe(6)
  await m.reloj.advance(10_000)
  await filas(TODO)
  await m.reloj.advance(10_000)
  expect(await filas(TODO)).toBe(1 + 4 + 8)
  await m.orden('general')
})

test('T58: la General a pantalla completa enseña las filas de la Máquina', async ($, on) => {
  const m = montar($, on)
  const l = await m.ver(TODO, 'general')
  expect(dice(l)).toContain('MÁQUINA')
  expect(valor(l, 'RAM')?.texto).toBe('25% · 4.0/16.0 GiB')
  expect(valor(l, 'VRAM')?.texto).toBe('0.1/1.0 GiB')
})

test('T58: en inglés', async ($, on) => {
  const m = montar($, on)
  await $.command.run({ command: 'gvterm-lang', args: 'en' } as any)
  await m.ver(TODO)
  await m.reloj.advance(10_000)
  const l = await m.ver(TODO)
  expect(valor(l, 'Disk ~')?.texto).toBe('80% · 45.0 GiB free')
  expect(valor(l, 'Battery')?.texto).toBe('76% not charging')
  expect(valor(l, 'GPU use')?.texto).toBe('7%')
  expect(dice(l)).toContain('Network')
  expect(valor(await m.ver({ red: true }), 'Network')?.texto).toBe('◌ no network')
  expect(valor(await m.ver({ bat: ['50 Charging'] }), 'Battery')?.texto).toBe('50% charging')
  await $.command.run({ command: 'gvterm-lang', args: 'es' } as any)
  await m.orden('general')
})

// Todo con Estado: RAM ◌, disco de $HOME ✗, batería ◌ y sin red.
const ALERTAS: Lectura = {
  ram: [1_000_000, 140_000], swap: [8 * GIB_KIB, 0], home: [GIB_KIB / 4, 98], tmp: [6 * GIB_KIB, 13],
  bat: ['15 Discharging'], gpu: ['1073741824 1073741824 100'], red: true,
}
const PIEZAS = ['RAM ◌ 86%', 'Disco ~ ✗ 98% · 256 MiB libres', 'Batería ◌ 15%', 'Red ◌ sin red']

test('T58: la General en el Panel enseña CPU, GPU y RAM; disco, batería y red solo con Estado', async ($, on) => {
  const m = montar($, on)
  m.estado.temp = 'k10temp 55000\namdgpu 50000\n'
  expect(dice(await m.compacta(TODO))).toEqual(['CPU 55 °C', 'GPU 50 °C', 'RAM 25%'])
  const l = await m.compacta(ALERTAS)
  expect(dice(l)).toEqual(['CPU 55 °C', 'GPU 50 °C', ...PIEZAS])
  expect(l.slice(2).map(x => x.color)).toEqual([AMBAR, MAGENTA, AMBAR, AMBAR])
})

test('T58: en un Panel estrecho la fila compacta quita piezas enteras, antes las que no avisan', async ($, on) => {
  const m = montar($, on)
  m.estado.temp = 'k10temp 55000\namdgpu 50000\n'
  expect(dice(await m.compacta(ALERTAS, 90))).toEqual(PIEZAS)
  expect(dice(await m.compacta(ALERTAS, 80))).toEqual([...PIEZAS.slice(0, 3), '…'])
})

test('T58: la fila compacta de la General sin temperaturas ni modelos no se queda en el título', async ($, on) => {
  const m = montar($, on)
  expect(dice(await m.compacta({ ram: [16 * GIB_KIB, 12 * GIB_KIB] }))).toEqual(['RAM 25%'])
  expect(dice(await m.compacta({ bat: ['15 Discharging'] }))).toEqual(['Batería ◌ 15%'])
  // Nada que decir en una fila: en el Panel no sale el bloque; a pantalla completa, sus filas sí.
  const poco: Lectura = { swap: [8 * GIB_KIB, 6 * GIB_KIB], bat: ['76 Charging'] }
  expect(await m.compacta(poco)).toEqual([])
  expect(dice(await m.ver(poco, 'general'))).toContain('Swap')
  await m.orden('general')
})

test('T58: el mini suma un trozo por cada dato de Máquina con Estado', async ($, on) => {
  const m = montar($, on)
  await m.turno()
  await m.orden('mini')
  const maquina = async (lectura: Lectura) => (await m.mini(lectura)).filter(x => /^(RAM|Swap|Disco|\/tmp|Batería|Red|Uso GPU|VRAM) /.test(x.texto))
  expect(await maquina(TODO)).toEqual([])
  const l = await maquina(ALERTAS)
  expect(dice(l)).toEqual(PIEZAS)
  expect(l.map(x => x.color)).toEqual([AMBAR, MAGENTA, AMBAR, AMBAR])
  const solos: [Lectura, string][] = [
    [{ ram: ALERTAS.ram }, PIEZAS[0]], [{ home: ALERTAS.home }, PIEZAS[1]], [{ tmp: [10 * GIB_KIB, 90] }, '/tmp ◌ 90% · 10.0 GiB libres'],
    [{ bat: ALERTAS.bat }, PIEZAS[2]], [{ red: true }, PIEZAS[3]],
  ]
  for (const [lectura, pieza] of solos) expect(dice(await maquina(lectura))).toEqual([pieza])
  await m.orden('mini')
})

test('T58: con poco ancho el mini quita primero lo de la Máquina, desde el final, y la espera sigue la primera', async ($, on) => {
  const m = montar($, on)
  await m.turno()
  await m.orden('mini')
  const todo = dice(await m.mini(ALERTAS)).join('')
  expect(todo.split(' │ ').slice(1)).toEqual(['ctx ▰▰▰▱▱▱ 54%', '$3.21', ...PIEZAS])
  const espera = todo.split(' │ ')[0]
  expect(espera).toContain('lista')
  let resto = todo.split(' │ ')
  while (resto.length > 1) {
    const cols = anchoTexto(resto.join(' │ ')) - 1
    resto = resto.slice(0, -1)
    expect([cols, dice(await m.mini(ALERTAS, cols)).join('')]).toEqual([cols, resto.join(' │ ')])
  }
  await m.orden('mini')
})

test('T81: la lectura de la Máquina no lanza `cat` y vacía cada variable antes de leerla', async ($, on) => {
  const guiones: string[] = []
  on('process.run', (_: any, ev: any) => {
    if (ev.argv[0] === 'sh') guiones.push(ev.argv[2])
    return { value: { exitCode: 0, stdout: '', stderr: '' } } as any
  })
  on('store.get', () => ({ value: 'es' }) as any)
  on('turn.complete', () => ({ text: '' }) as any)
  await $.turn.complete({ answer: '' } as any)
  const guion = guiones.find(g => g.includes('/proc/meminfo')) ?? ''
  expect(guion).not.toMatch(/\bcat\b/)
  // Tipo, ámbito (dos sitios), capacidad, estado, VRAM total y usada, uso, operstate y carrier.
  const lecturas = [...guion.matchAll(/(\w)=(?:;| &&) (?:\{ )?read -r (\w) 2>\/dev\/null < "\$\w\//g)]
  expect(lecturas.length).toBe(9)
  expect(guion.match(/read -r \w 2>/g)?.length).toBe(9)
  for (const l of lecturas) expect(l[1]).toBe(l[2])
})

// Un Bloque Máquina de 0 filas: nada que enseñar en el Panel, con su detalle a pantalla completa.
const bloques = (maquina: number): BloqueGeneral[] => [
  { vista: 'sesion', compacto: 6, detalle: 6 }, { vista: 'procesos', compacto: 4, detalle: 8 },
  { vista: 'maquina', compacto: 0, detalle: maquina },
]

test('T81: en el Panel el bloque de 0 filas nunca va a `fuera`, aunque uno anterior no quepa', () => {
  expect(repartoGeneral(bloques(5), 8, false).fuera).toEqual(['procesos'])
  expect(repartoGeneral(bloques(5), 4, false).fuera).toEqual(['procesos'])
  expect(repartoGeneral(bloques(5), 10, false).fuera).toEqual([])
})

test('T81: a pantalla completa el bloque de 0 filas sin sitio para su detalle va a `fuera`', () => {
  expect(repartoGeneral(bloques(5), 14, true)).toEqual({ caben: [{ vista: 'sesion', detalle: true }, { vista: 'procesos', detalle: true }], fuera: ['maquina'] })
  expect(repartoGeneral(bloques(5), 19, true)).toEqual({ caben: [
    { vista: 'sesion', detalle: true }, { vista: 'procesos', detalle: true }, { vista: 'maquina', detalle: true }], fuera: [] })
  // Sin sitio para el bloque anterior, el de 0 filas tampoco se enseña: también lleva «…».
  expect(repartoGeneral(bloques(5), 8, true).fuera).toEqual(['procesos', 'maquina'])
})

// ── T67: gráficas pequeñas de la vista Máquina ──────────────────────────────────────

const mu = (t: number, o: Partial<Muestra> = {}): Muestra => ({ v: 1, t, ram: { usada: 4e9, total: 16e9 }, swap: null, home: null, tmp: null,
  temp: { cpu: 60, gpu: null }, bat: null, gpu: null, red: { bajada: 100, subida: 20 }, procs: [{ nombre: 'a', ram: 1, cpu: 10 }, { nombre: 'b', ram: 1, cpu: 5 }], ctx: 50_000, ...o })

test('T67: las barras escalan del mínimo al máximo, y null es un hueco', () => {
  expect(barrasDe([0, 7, 3.5])).toBe('▁█▅')
  expect(barrasDe([0, null, 7])).toBe('▁ █')
  expect(barrasDe([null, null])).toBe('  ')
  expect(barrasDe([])).toBe('')
})

test('T67: con todos los valores iguales, o con uno solo, sale la barra media', () => {
  expect(barrasDe([5, 5, 5])).toBe('▄▄▄')
  expect(barrasDe([9])).toBe('▄')
})

test('T67: con tope la escala es fija de 0 al tope: un 74,9 y un 75,1 no son una subida a fondo', () => {
  expect(barrasDe([74.9, 75.1], 100)).toBe('▆▆')
  expect(barrasDe([0, 100, 50, null], 100)).toBe('▁█▅ ')
  expect(barrasDe([74.9, 75.1])).toBe('▁█')
  expect(barrasDe([150], 150)).toBe('█')
})

test('T67: la RAM va a escala fija y la CPU a 0..max(100, máximo)', () => {
  const ram = (p: number) => mu(p, { ram: { usada: p, total: 100 } })
  expect(filasGrafica([ram(25), ram(75)], false, 5).find(f => f.serie === 'ram')!.barras).toBe('▃▆')
  const cpu = (c: number) => mu(c, { procs: [{ nombre: 'a', ram: 1, cpu: c }] })
  expect(filasGrafica([cpu(50), cpu(200)], true, 5).find(f => f.serie === 'cpu')!.barras).toBe('▃█')
})

test('T67: caben tantas muestras como celdas quedan, y al menos una', () => {
  expect(muestrasQueCaben(40, 15)).toBe(25)
  expect(muestrasQueCaben(10, 15)).toBe(1)
  expect(muestrasQueCaben(0, 0)).toBe(1)
})

test('T67: el Panel dibuja RAM, temperatura y red; la pantalla completa suma CPU y contexto', () => {
  expect(seriesGrafica(false)).toEqual(['ram', 'temp', 'red'])
  expect(seriesGrafica(true)).toEqual(['ram', 'temp', 'red', 'cpu', 'ctx'])
  const ms = [mu(1), mu(2, { temp: { cpu: 70, gpu: null } })]
  expect(filasGrafica(ms, false, 10).map(f => f.serie)).toEqual(['ram', 'temp', 'red'])
  expect(filasGrafica(ms, true, 10).map(f => f.serie)).toEqual(['ram', 'temp', 'red', 'cpu', 'ctx'])
})

test('T67: la CPU es la suma de la de los procesos, y solo salen las últimas muestras que caben, la más reciente a la derecha', () => {
  const ms = [1, 2, 3, 4].map(i => mu(i, { procs: [{ nombre: 'a', ram: 1, cpu: i * 10 }, { nombre: 'b', ram: 1, cpu: 5 }] }))
  const f = filasGrafica(ms, true, 2).find(x => x.serie === 'cpu')!
  expect(f.ultimo).toBe(45)
  expect(f.barras).toBe('▃▄')
})

test('T67: sin muestras no sale ninguna fila, y una serie sin ningún valor tampoco', () => {
  expect(filasGrafica([], true, 10)).toEqual([])
  const ms = [mu(1, { ctx: null, red: null, temp: { cpu: null, gpu: null } })]
  expect(filasGrafica(ms, true, 10).map(f => f.serie)).toEqual(['ram', 'cpu'])
})

test('T67: la vista Máquina pinta las gráficas a 20 columnas y a pantalla completa, y la altura del Panel las cuenta', async ($, on) => {
  const m = montar($, on)
  on('session.info', () => ({ value: {} }) as any) // sin transcript: las muestras quedan en memoria y no tocan el disco
  on('env.get', () => ({ value: undefined }) as any)
  // El mod corre en su propia carga del módulo: las muestras salen de sus propias vueltas (una cada 30 s), con la RAM en 25, 50 y 75 %.
  const ram = (libreGiB: number): Lectura => ({ ...TODO, ram: [16 * GIB_KIB, libreGiB * GIB_KIB] })
  await m.ver(ram(12))
  for (const libre of [8, 4]) {
    await m.reloj.advance(30_000)
    await m.ver(ram(libre))
  }
  await m.reloj.advance(10_000)
  const lleno = await m.ver(ram(4))
  expect(dice(lleno).filter(t => /^[▁▂▃▄▅▆▇█ ]+ \d+%$/.test(t))).toContain('▃▅▆ 75%')
  expect(dice(lleno)).toContain('Contexto')
  expect(m.abiertos.at(-1).rows).toBe(1 + 4 + 8 + 4) // botones, título, CPU, GPU, 8 datos y Agentes, más línea en blanco y RAM, línea en blanco y Red (Contexto y CPU %, solo a pantalla completa)
  // Una línea en blanco antes de cada gráfica (la primera separa la VRAM de la RAM); ninguna después de la última.
  const separadas = (textos: string[], graficas: number) => {
    const barras = textos.flatMap((x, i) => /^ *[▁▂▃▄▅▆▇█][▁▂▃▄▅▆▇█ ]* /.test(x) ? [i] : []) // la red empieza por un hueco: su primera muestra no tiene cifra
    expect(barras.length).toBe(graficas)
    const [primera, ultima] = [barras[0]!, barras.at(-1)!]
    // Entre una fila de barras y la siguiente van la línea en blanco y la etiqueta.
    expect(barras.map(i => i - primera)).toEqual(barras.map((_, n) => n * 3))
    expect(barras.map(i => textos[i - 2])).toEqual(barras.map(() => ' '))
    expect(textos[ultima + 1]).not.toBe(' ')
  }
  separadas(dice(lleno), 3) // sin temperatura ni procesos en las muestras: RAM, red y contexto
  await m.orden('maquina')
  const v = await $.ui.mount(pane(20, 'inline'))
  const t = ((await v.findAll({ type: 'Text' })) as any[]).map(x => x.text as string)
  await v.unmount()
  expect(t).not.toContain('Contexto')
  separadas(t, 2)
  expect(t.some(x => /^[▁▂▃▄▅▆▇█ ]+ 75%$/.test(x))).toBe(true)
  // Las filas de barras caben junto a su etiqueta (9 columnas) en las 17 de la columna (su relleno derecho se lleva una).
  expect(t.filter(x => /^[▁▂▃▄▅▆▇█ ]+ \d+%$/.test(x)).every(x => anchoTexto(x) <= 20 - 3 - 9)).toBe(true)
})

test('T67: sin muestras la vista Máquina no trae filas de gráfica', async ($, on) => {
  const m = montar($, on)
  const l = await m.ver(TODO)
  expect(dice(l)).not.toContain('CPU %')
  expect(l.some(x => /^[▁▂▃▄▅▆▇█]+ /.test(x.texto))).toBe(false)
  expect(dice(l)).not.toContain(' ')
  expect(m.abiertos.at(-1).rows).toBe(1 + 4 + 7) // sin gráficas no se resta ni se suma ninguna fila (la red aún no tiene cifra)
})

test('T68: la temperatura es ◌ desde 85 °C y ✗ desde 95 °C', async ($, on) => {
  const m = montar($, on)
  for (const [grados, color] of [[84, null], [85, AMBAR], [94, AMBAR], [95, MAGENTA]] as const) {
    m.estado.temp = `k10temp ${grados}000\n`
    const fila = (await m.ver({})).find(x => x.texto === `${grados} °C`)!
    if (color) expect(fila.color).toBe(color)
    else expect([AMBAR, MAGENTA]).not.toContain(fila.color)
  }
})

test('T91: a 20 columnas la fila de Red cabe: unidades cortas y, si ni así, sin barras', async ($, on) => {
  const m = montar($, on)
  on('session.info', () => ({ value: {} }) as any)
  on('env.get', () => ({ value: undefined }) as any)
  const red = async (porVuelta: number) => {
    for (const n of [1, 2, 3]) {
      await m.reloj.advance(30_000)
      await m.ver({ ...TODO, dev: [['wlan0', n * porVuelta, 0]] })
    }
    await m.orden('maquina')
    const v = await $.ui.mount(pane(20, 'inline'))
    const t = ((await v.findAll({ type: 'Text' })) as any[]).map(x => x.text as string).filter(x => x.includes('/s') && !x.includes('↓'))
    await v.unmount()
    return t
  }
  const cero = await red(0)
  expect(cero.length).toBe(1)
  expect(cero[0]).toMatch(/^[▁▂▃▄▅▆▇█ ]+ 0K\/s$/)
  expect(anchoTexto(cero[0]!)).toBeLessThanOrEqual(20 - 3 - 9)
  const mucho = await red(30 * 1000 * 1024) // 1000 KiB/s
  expect(mucho).toEqual(['1000K/s'])
})
