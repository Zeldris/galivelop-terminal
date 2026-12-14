import { expect, test, mock } from 'claude-code/testing'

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

const pane = (cols = 160) => ({ plugin: 'gvterm', component: 'Pane', requestId: 'gvterm', surface: 'terminal',
  props: { title: 'x', isFocused: false, bodyColumns: cols, placement: 'full', scroll: { offset: 0, bodyRows: 60 }, view: {} } }) as any

function montar($: any, on: any) {
  const reloj = mock.clock(on, { now: 1_000_000 })
  const estado = { lectura: {} as Lectura, codigo: 0 }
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
    return { value: { exitCode: maquina ? estado.codigo : 0, stdout: maquina ? salida(estado.lectura) : '', stderr: '' } } as any
  })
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
  return { reloj, estado, abiertos, turno, orden, ver }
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
