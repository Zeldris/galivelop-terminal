import { expect, test, mock } from 'claude-code/testing'
import { leerVigilancia, avanzarArchivo, leerSalidaVigilancia, bloquesVigilancia, filasVigilancia, type Vigilancia } from './register'

// T65: los archivos `watch/*.jsonl` de `gvc`: el Bloque vigilado en curso y el último.

const GIB = 1024 ** 3
const T = (h: number, m = 0, s = 0) => `2026-12-19T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}Z`
const ms = (iso: string) => Date.parse(iso)
const l = (o: unknown) => JSON.stringify(o)
const start = (ts: string, o: Record<string, unknown> = {}) => l({ event: 'start', ts, engine: 'ollama', model: 'qwen3.5:9b', boot_id: 'B1', pid: 4242, ...o })
const sample = (ts: string, k10temp: number | null, amdgpu: number | null, swap: number | null, o: Record<string, unknown> = {}) =>
  l({ event: 'sample', ts, temps: { k10temp, amdgpu, nvme: 99 }, power_w: 12, mem_available: 5 * GIB, swap_used: swap, ...o })
const end = (ts: string, o: Record<string, unknown> = {}) => l({ event: 'end', ts, engine: 'ollama', model: 'qwen3.5:9b', tripped: false, ...o })
const cut = (ts: string, reason: string) => l({ event: 'cut', ts, reason, cut_error: null, error: null })
const cooldown = (ts: string, seconds: number, capped = false) => l({ event: 'cooldown', ts, engine: 'ollama', model: 'qwen3.5:9b', seconds, temps_before: {}, temps: {}, capped, interrupted: false })

test('bloque abierto con muestras: máxima de k10temp y amdgpu (no nvme) y swap máximo', () => {
  const e = leerVigilancia([start(T(10)), sample(T(10, 0, 5), 70, 60, 1 * GIB), sample(T(10, 0, 10), 65, 86, 2 * GIB), sample(T(10, 0, 15), null, null, null)])
  expect(e.bloques.length).toBe(1)
  const b = e.bloques[0]
  expect([b.engine, b.model, b.boot, b.pid, b.fin]).toEqual(['ollama', 'qwen3.5:9b', 'B1', 4242, null])
  expect([b.tempMax, b.swapMax, b.ultimo]).toEqual([86, 2 * GIB, ms(T(10, 0, 15))])
})

test('cerrado bien, con `tripped` y con `cut` (motivo limpio)', () => {
  expect(leerVigilancia([start(T(10)), end(T(10, 8))]).bloques[0]).toMatchObject({ fin: ms(T(10, 8)), tripped: false, corte: null })
  expect(leerVigilancia([start(T(10)), end(T(10, 8), { tripped: true })]).bloques[0]).toMatchObject({ tripped: true })
  const c = leerVigilancia([start(T(10)), cut(T(10, 5), 'swap 3.1 GiB\n\u001b[31m> 3 GiB\u0007'), end(T(10, 5, 1), { tripped: true })]).bloques[0]
  expect(c.corte).toBe('swap 3.1 GiB [31m> 3 GiB')
  expect(c.tripped).toBe(true)
})

test('dos bloques en un archivo; `end` cierra el abierto de su motor y modelo', () => {
  const e = leerVigilancia([
    start(T(10)), start(T(10, 1), { model: 'otro:1b', pid: 4243 }),
    end(T(10, 2)), // el de qwen, aunque el de «otro» es más reciente
    start(T(11), { engine: 'llama-server' }),
    end(T(11, 1), { engine: 'ollama', model: 'nada:1' }), // sin bloque que cerrar
  ])
  expect(e.bloques.map(b => [b.model, b.fin !== null])).toEqual([['qwen3.5:9b', true], ['otro:1b', false], ['qwen3.5:9b', false]])
})

test('línea rota, evento desconocido, sin `event`, sin `ts` y campos de más: se ignoran', () => {
  const e = leerVigilancia(['{"event":"sam', '', 'no es json', '[]', 'null', l({ ts: T(10) }), l({ event: 'raro', ts: T(10) }), l({ event: 'start' }),
    start(T(10), { extra: { a: 1 }, schema: 'gvc.watch/1' }), l({ event: 'sample', ts: T(10, 0, 5), temps: 'caliente', swap_used: 'mucho' })])
  expect(e.ajeno).toBe(false)
  expect(e.bloques.length).toBe(1)
  expect(e.bloques[0]).toMatchObject({ tempMax: null, swapMax: null })
})

test('`null` en las muestras y `pid` raro: sin dato, sin fallar', () => {
  const e = leerVigilancia([start(T(10), { pid: 'x' }), sample(T(10, 0, 5), null, 50, null)])
  expect(e.bloques[0]).toMatchObject({ pid: null, tempMax: 50, swapMax: null })
})

test('`schema` con otro mayor: no se enseña nada; con 1 (o 1.x), sí', () => {
  const v = (lineas: string[]): Vigilancia => ({ boot: 'B1', vivos: [4242], archivos: [{ nombre: 'a', offset: 0, est: leerVigilancia(lineas) }] })
  const ahora = ms(T(10, 5))
  expect(filasVigilancia(v([start(T(10), { schema: 'gvc.watch/2' })]), ahora, 'ecosistema')).toEqual([])
  expect(filasVigilancia(v([start(T(10)), sample(T(10, 0, 5), 1, 1, 1, { schema: 2 })]), ahora, 'ecosistema')).toEqual([])
  expect(filasVigilancia(v([start(T(10), { schema: 'gvc.watch/1' })]), ahora, 'ecosistema').length).toBe(1)
})

const COMPLETO = [cooldown(T(9, 59, 58), 300, true), start(T(10)), sample(T(10, 0, 5), 70, 80, GIB), cut(T(10, 5), 'swap'), sample(T(10, 0, 10), 90, 0, 3 * GIB), end(T(10, 8))]

test('lectura incremental: el mismo resultado de una vez o en dos trozos', () => {
  const todo = leerVigilancia(COMPLETO)
  for (let i = 0; i <= COMPLETO.length; i++) {
    expect(leerVigilancia(COMPLETO.slice(i), leerVigilancia(COMPLETO.slice(0, i)))).toEqual(todo)
  }
  const previo = leerVigilancia(COMPLETO.slice(0, 2))
  leerVigilancia(COMPLETO.slice(2), previo)
  expect(previo).toEqual(leerVigilancia(COMPLETO.slice(0, 2))) // no toca el previo
})

test('lectura incremental por bytes: una línea cortada al final se deja para la siguiente vuelta', () => {
  const texto = COMPLETO.join('\n') + '\n'
  const todo = avanzarArchivo(null, 'a.jsonl', 0, texto, true)
  expect(todo.offset).toBe(new TextEncoder().encode(texto).length)
  for (const corte of [1, 40, texto.indexOf('\n') + 1, texto.indexOf('\n') + 20, texto.length - 3, texto.length]) {
    const a = avanzarArchivo(null, 'a.jsonl', 0, texto.slice(0, corte), texto[corte - 1] === '\n')
    expect(a.offset).toBeLessThanOrEqual(corte)
    // La segunda vuelta empieza donde la primera dejó (el Mod le pide `tail -c +offset+1`).
    const resto = new TextDecoder().decode(new TextEncoder().encode(texto).slice(a.offset))
    const b = avanzarArchivo(a, 'a.jsonl', a.offset, resto, true)
    expect(b.est).toEqual(todo.est)
    expect(b.offset).toBe(todo.offset)
  }
})

test('lectura incremental: con acentos el desplazamiento cuenta bytes', () => {
  const texto = start(T(10), { model: 'ñandú:1b' }) + '\n' + sample(T(10, 0, 5), 50, 50, 0).slice(0, 20)
  const a = avanzarArchivo(null, 'a.jsonl', 0, texto, false)
  expect(a.offset).toBe(new TextEncoder().encode(start(T(10), { model: 'ñandú:1b' }) + '\n').length)
  expect(a.est.bloques[0].model).toBe('ñandú:1b')
})

test('T86: un byte que no es UTF-8 (U+FFFD al decodificar) cuenta 1 byte, no 3, en el desplazamiento', () => {
  const ascii = start(T(10)) + '\n'
  // La orden lee bytes y el motor los decodifica: un 0xff suelto en una línea, y el resto de un carácter cortado (0x80) al empezar.
  const bytes = (b: number[]) => new TextDecoder().decode(new Uint8Array(b))
  const dentro = ascii.slice(0, -2) + bytes([0xff]) + '\n'
  expect(dentro).toContain('\uFFFD')
  expect(avanzarArchivo(null, 'a.jsonl', 0, dentro, true, [], dentro.length).offset).toBe(dentro.length) // todo ASCII salvo 1 byte = 1 carácter U+FFFD
  const cortado = bytes([0x80, 0x80]) + 'x"}\n' + ascii
  expect(avanzarArchivo(null, 'a.jsonl', 7000, cortado, true, [], 7000 + cortado.length).offset).toBe(7000 + cortado.length)
})

test('T87: el desplazamiento sale de los bytes que dice la orden, con un U+FFFD legítimo o una secuencia truncada', () => {
  const linea = (modelo: string) => start(T(10), { model: modelo })
  const n = (s: string) => new TextEncoder().encode(s).length
  const salida = (texto: string, tam: number, fin: boolean) => ['file a.jsonl ' + tam + ' 0', ...texto.split('\n').filter(Boolean).map(x => 'L ' + x), '', 'fin ' + (fin ? 1 : 0)].join('\n')
  // U+FFFD de verdad en el archivo (EF BF BD): 3 bytes.
  const real = linea('a\uFFFDb') + '\n'
  expect(leerSalidaVigilancia(salida(real, n(real), true)).archivos[0].offset).toBe(n(real))
  // Secuencia truncada (E2 82, 2 bytes) dentro de una línea: llega como un solo U+FFFD.
  const roto = linea('a\uFFFDb') + '\n'
  expect(leerSalidaVigilancia(salida(roto, n(roto) - 1, true)).archivos[0].offset).toBe(n(roto) - 1)
  // Cortada al final (2 de los 3 bytes): el desplazamiento no pasa del principio de la línea cortada.
  const entera = linea('m') + '\n'
  const cola = entera + '{"x":"\uFFFD'
  const off = leerSalidaVigilancia(salida(cola, n(entera) + 8, false)).archivos[0].offset
  expect(off).toBeLessThanOrEqual(n(entera))
  expect(off).toBeGreaterThanOrEqual(n(entera) - 2)
})

test('empezar a mitad (primera vez con archivo grande) salta la primera línea; otro desplazamiento o nombre empieza de nuevo', () => {
  const a = avanzarArchivo(null, 'a.jsonl', 500, 'e":"sample"}\n' + start(T(10)) + '\n', true)
  expect(a.est.bloques.length).toBe(1)
  const sigue = avanzarArchivo(a, 'a.jsonl', a.offset, sample(T(10, 0, 5), 70, 70, 0) + '\n', true)
  expect(sigue.est.bloques[0].tempMax).toBe(70)
  // Encogió (otro desplazamiento): vuelve a empezar y no arrastra el bloque anterior.
  const nuevo = avanzarArchivo(sigue, 'a.jsonl', 0, start(T(12), { model: 'otro:1b' }) + '\n', true)
  expect(nuevo.est.bloques.map(b => b.model)).toEqual(['otro:1b'])
  const otro = avanzarArchivo(sigue, 'b.jsonl', sigue.offset, sample(T(10, 0, 9), 99, 99, 0) + '\n', true)
  expect(otro.est.bloques).toEqual([])
})

test('empezar a mitad: la `cabeza` (lo que no es `sample` de lo saltado) deja pasar `start` y `end`, y no cuenta en el desplazamiento', () => {
  const cola = sample(T(10, 0, 5), 70, 70, 0) + '\n'
  const a = avanzarArchivo(null, 'a.jsonl', 5000, 'e":"sample"}\n' + cola, true, [start(T(10)), end(T(10, 8))])
  expect(a.offset).toBe(5000 + new TextEncoder().encode('e":"sample"}\n' + cola).length)
  expect(a.est.bloques.map(b => [b.model, b.fin !== null])).toEqual([['qwen3.5:9b', true]])
  expect(leerSalidaVigilancia(['file a.jsonl 9000 5000', 'H ' + start(T(10)), 'L mitad', 'L ' + cola.trim(), '', 'fin 1'].join('\n')).archivos[0].est.bloques.length).toBe(1)
})

test('pausa (`cooldown`): la de dentro del bloque y la que lo precede en menos de 10 s; una más antigua no', () => {
  expect(leerVigilancia(COMPLETO).bloques[0].pausa).toEqual({ ts: ms(T(9, 59, 58)), seconds: 300, capped: true })
  expect(leerVigilancia([cooldown(T(9, 59, 40), 60), start(T(10))]).bloques[0].pausa).toBeNull()
  expect(leerVigilancia([start(T(10)), cooldown(T(10, 3), 120)]).bloques[0].pausa).toEqual({ ts: ms(T(10, 3)), seconds: 120, capped: false })
})

// Vivo o interrumpido.
const vig = (lineas: string[], boot = 'B1', vivos = [4242]): Vigilancia => ({ boot, vivos, archivos: [{ nombre: 'a', offset: 0, est: leerVigilancia(lineas) }] })

test('vivo: abierto, de este arranque y con su pid; si no, el último, `interrumpido`, con su última línea como fin', () => {
  const abierto = [start(T(10)), sample(T(10, 5), 80, 80, 0)]
  const ahora = ms(T(10, 12))
  expect(bloquesVigilancia(vig(abierto), ahora).vivo).not.toBeNull()
  for (const v of [vig(abierto, 'B2'), vig(abierto, 'B1', []), vig(abierto, 'B1', [1])]) {
    const r = bloquesVigilancia(v, ahora)
    expect(r.vivo).toBeNull()
    expect(r.ultimo?.fin).toBeNull()
    const f = filasVigilancia(v, ahora, 'ecosistema')
    expect(f.map(x => x.estado.texto)).toEqual(['interrumpido'])
    expect(f[0].tiempo).toBe('hace 7 min')
  }
  expect(bloquesVigilancia(vig([start(T(10), { pid: undefined })]), ahora).vivo).toBeNull()
  expect(bloquesVigilancia(vig([start(T(10), { boot_id: undefined })], ''), ahora).vivo).toBeNull()
  expect(bloquesVigilancia(null, ahora)).toEqual({ vivo: null, ultimo: null })
})

test('filas: vivo, último cerrado bien o cortado, y el de hace más de 24 h no sale', () => {
  const ahora = ms(T(12))
  const viva = filasVigilancia(vig(COMPLETO.slice(0, 4), 'B1'), ahora, 'ecosistema')
  expect(viva.length).toBe(1)
  expect(viva[0].desc).toBe('gvc · qwen3.5:9b · máx 80 °C · swap 1.0 GiB · pausa 5:00 al tope · cortado: swap')
  expect(viva[0].tiempo).toBe('2h00')
  const bien = filasVigilancia(vig([start(T(10)), sample(T(10, 0, 5), 86, 40, 0), end(T(10, 8))]), ahora, 'ecosistema')
  expect(bien[0]).toMatchObject({ desc: 'último: qwen3.5:9b · 8 min · máx 86 °C · swap 0 KiB', tiempo: 'hace 1h52', estado: { texto: 'acabó bien' } })
  const cortado = filasVigilancia(vig([start(T(10)), cut(T(10, 5), 'swap 4 GiB'), end(T(10, 5, 1), { tripped: true })]), ahora, 'ecosistema')
  expect(cortado[0]).toMatchObject({ estado: { texto: 'cortado' }, desc: expect.stringMatching(/ · cortado: swap 4 GiB$/) })
  expect(cortado[0].cola).toBeUndefined()
  expect(filasVigilancia(vig([start(T(10)), end(T(10, 8))]), ms('2026-12-20T10:08:00Z'), 'ecosistema')).toEqual([])
  expect(filasVigilancia(vig([start(T(10)), end(T(10, 8))]), ms('2026-12-20T10:07:59Z'), 'ecosistema').length).toBe(1)
})

test('T86: «menos de 1 min» es «<1 min» (cabe en la columna Tiempo)', () => {
  const ahora = ms(T(12))
  const viva = filasVigilancia(vig([start(T(11, 59, 30)), sample(T(11, 59, 40), 70, 70, 0)], 'B1'), ahora, 'ecosistema')
  expect(viva[0].tiempo).toBe('<1 min')
  const bien = filasVigilancia(vig([start(T(11, 59, 10)), end(T(11, 59, 40))]), ahora, 'ecosistema')
  expect(bien[0]).toMatchObject({ tiempo: 'hace <1 min', desc: 'último: qwen3.5:9b · <1 min' })
  expect(Math.max(viva[0].tiempo.length, bien[0].tiempo.length)).toBeLessThanOrEqual(12)
})

test('el motivo del corte va al final de la descripción (se recorta por la derecha), no en `cola`', () => {
  const f = filasVigilancia(vig([start(T(10)), cut(T(10, 5), 'x'.repeat(200))]), ms(T(10, 6)), 'ecosistema')
  expect(f.length).toBe(1)
  expect(f[0].cola).toBeUndefined()
  expect(f[0].desc.startsWith('gvc · qwen3.5:9b')).toBe(true)
  expect(f[0].desc).toMatch(/ · cortado: x+.*$/)
})

test('General: solo el bloque vivo; sin él, ninguna fila; en la Ecosistema, vivo y último (el alto)', () => {
  const ahora = ms(T(12))
  const dos: Vigilancia = { boot: 'B1', vivos: [4243], archivos: [
    { nombre: 'a', offset: 0, est: leerVigilancia([start(T(9)), end(T(9, 8))]) },
    { nombre: 'b', offset: 0, est: leerVigilancia([start(T(11, 50), { pid: 4243 })]) },
  ] }
  expect(filasVigilancia(dos, ahora, 'general').map(f => f.id)).toEqual(['vg0'])
  expect(filasVigilancia(dos, ahora, 'ecosistema').map(f => f.id)).toEqual(['vg0', 'vg1'])
  const sinVivo = vig([start(T(10)), end(T(10, 8))])
  expect(filasVigilancia(sinVivo, ahora, 'general')).toEqual([])
  expect(filasVigilancia(sinVivo, ahora, 'ecosistema').length).toBe(1)
})

test('la salida de la orden: arranque, vivos y dos archivos, con lo que ya se leyó', () => {
  const a = start(T(9)) + '\n' + end(T(9, 8)) + '\n'
  const b = start(T(11), { pid: 7 }) + '\n' + sample(T(11, 0, 5), 66, 55, 0)
  const salida = ['boot B1', 'vivo 7', 'vivo xx', `file a.jsonl ${new TextEncoder().encode(a).length} 0`, ...a.trimEnd().split('\n').map(x => 'L ' + x), '', 'fin 1',
    `file b.jsonl ${new TextEncoder().encode(b).length} 0`, ...b.split('\n').map(x => 'L ' + x), '', 'fin 0', ''].join('\n')
  const v = leerSalidaVigilancia(salida)
  expect([v.boot, v.vivos, v.archivos.map(x => x.nombre)]).toEqual(['B1', [7], ['a.jsonl', 'b.jsonl']])
  expect(v.archivos[0].offset).toBe(new TextEncoder().encode(a).length)
  expect(v.archivos[1].est.bloques[0].tempMax).toBeNull() // la muestra va sin salto final: queda para la siguiente vuelta
  expect(v.archivos[1].offset).toBe(new TextEncoder().encode(start(T(11), { pid: 7 }) + '\n').length)
  expect(leerSalidaVigilancia('').archivos).toEqual([])
})

// Con el Panel. Los tests no pueden lanzar `sh`: el doble de `process.run` hace lo que haría la orden según su propio texto (el
// guion real lo corre `scripts/test_leer_vigilancia.py`): si lleva el paso `p:` (la versión vieja) dice `vivo` solo de los `p:`
// que recibe; si no, del pid del nombre de cada archivo que lee; y antepone `H ` solo si el guion lo hace.
const BOOT = 'B1'
const T0 = ms(T(12))
const PID = 4242
const VIVOS = [PID]
const ENC = new TextEncoder()
function emularOrden(script: string, args: string[], archivos: Record<string, string[]>): string {
  const out = ['boot ' + BOOT]
  const viejo = script.includes('p:*)')
  if (viejo) for (const a of args) if (/^p:\d+$/.test(a) && VIVOS.includes(Number(a.slice(2)))) out.push('vivo ' + a.slice(2))
  const nombres = Object.keys(archivos).sort().slice(-2)
  nombres.forEach((n, i) => {
    const texto = archivos[n].join('\n') + '\n'
    const bytes = ENC.encode(texto)
    const s = bytes.length
    const dado = args.find(a => a.startsWith(`f:${n}:`))?.slice(`f:${n}:`.length) ?? ''
    let o = /^\d+$/.test(dado) ? Number(dado) : 0
    if (o > s) o = 0
    const m = i === nombres.length - 1 ? 4194304 : 65536
    let corte = false
    if (s - o > m) { o = s - m; corte = true }
    const pid = /-(\d+)\.jsonl$/.exec(n)?.[1]
    if (!viejo && pid && VIVOS.includes(Number(pid))) out.push('vivo ' + pid)
    out.push(`file ${n} ${s} ${o}`)
    const cabeza = new TextDecoder().decode(bytes.slice(0, o))
    if (corte && script.includes('/^/H /')) out.push(...cabeza.split('\n').filter(x => x && !/"event": *"sample"/.test(x)).map(x => 'H ' + x))
    const resto = new TextDecoder().decode(bytes.slice(o)).split('\n')
    out.push(...resto.slice(0, -1).map(x => 'L ' + x), '', 'fin 1')
  })
  return out.join('\n')
}

async function panel($: any, on: any, archivos: Record<string, string[]>, falla = false) {
  const reloj = mock.clock(on, { now: T0 })
  let open = false
  const llamadas: string[] = []
  on('command.register', () => ({ value: { command: 'gvterm' } }))
  on('store.get', () => ({ value: 'es' }) as any)
  on('env.get', () => ({ value: undefined }) as any)
  on('ui.open', () => { open = true; return { value: { isPlaced: true } } })
  on('ui.panes', () => ({ value: open ? [{ id: 'gvterm' }] : [] }) as any)
  on('ui.close', () => ({ value: undefined }) as any)
  on('ui.invalidate', () => ({ value: undefined }) as any)
  on('ui.toast', () => ({ value: undefined }) as any)
  on('agent.list', () => ({ value: [] }) as any)
  on('process.run', (_: any, e: any) => {
    const c = JSON.stringify(e)
    const sale = (stdout: string, exitCode = 0) => ({ value: { exitCode, stdout, stderr: '' } }) as any
    if (!c.includes('GVC_STATE_HOME')) return sale('', 7)
    llamadas.push(c)
    if (falla) return sale('', 127)
    const argv: string[] = e.args ?? e.argv ?? e.command ?? e.cmd
    return sale(emularOrden(argv[2], argv.slice(4), archivos))
  })
  on('turn.complete', () => ({ text: '' }) as any)
  on('tool.call', () => ({ result: {} }) as any)
  const textos = async (ancho: number, placement: string, filas = 60): Promise<string[]> => {
    const v = await $.ui.mount({ plugin: 'gvterm', component: 'Pane', requestId: 'gvterm', surface: 'terminal',
      props: { title: 'x', isFocused: false, bodyColumns: ancho, placement, scroll: { offset: 0, bodyRows: filas }, view: {} } } as any)
    const l = ((await v.findAll({ type: 'Text' })) as any[]).map(x => x.text as string)
    await v.unmount()
    return l
  }
  const abrir = async (vista: string) => {
    await $.command.run({ command: 'gvterm', args: vista } as any)
    await $.turn.complete({ answer: '' } as any)
    await reloj.advance(100)
    await $.turn.complete({ answer: '' } as any)
  }
  return { textos, abrir, llamadas, reloj }
}

const vivo = (m = 'qwen3.5:9b') => [start(T(11, 50), { pid: PID, boot_id: BOOT, model: m }), sample(T(11, 51), 77, 60, 0)]
const previo = [start(T(9)), end(T(9, 8))]
const FVIVO = `20261219T115000Z-${PID}.jsonl`
const FPREVIO = '20261219T090000Z-9000001.jsonl'

test('en el Panel, primera vuelta: la orden dice `vivo` por el pid del nombre del archivo y la fila sale «en marcha»', async ($, on) => {
  const p = await panel($, on, { [FPREVIO]: previo, [FVIVO]: vivo() })
    await p.abrir('ecosistema')
    expect(p.llamadas.length).toBeGreaterThan(0)
    expect(p.llamadas[0]).toContain('"timeoutMs":3000')
    const eco = await p.textos(160, 'full')
    expect(eco.some(x => x.startsWith('gvc · qwen3.5:9b · máx 77 °C'))).toBe(true)
    expect(eco.some(x => x.trim() === 'en marcha' || x.includes('en marcha'))).toBe(true)
    expect(eco.some(x => x.startsWith('último: qwen3.5:9b'))).toBe(true)
    expect(eco.some(x => /Sin filas de grun/.test(x))).toBe(false)
})

test('la General a pantalla completa: sale la fila del bloque vivo y no la `último`', async ($, on) => {
  const p = await panel($, on, { [FPREVIO]: previo, [FVIVO]: vivo() })
    await p.abrir('general')
    const g = await p.textos(160, 'full')
    expect(g.some(x => x.startsWith('gvc · qwen3.5:9b · máx 77 °C'))).toBe(true)
    expect(g.some(x => x.startsWith('último:'))).toBe(false)
})

test('el Panel compacto en la General: el bloque Ecosistema nombra el bloque vivo; con solo `último`, no hay bloque', async ($, on) => {
  const p = await panel($, on, { [FPREVIO]: previo, [FVIVO]: vivo() })
    await p.abrir('general')
    const g = await p.textos(120, 'panel', 12)
    expect(g.some(x => x.includes('gvc · qwen3.5:9b'))).toBe(true)
    expect(g.some(x => x.startsWith('último:'))).toBe(false)
})

test('la General con solo un `último` y sin filas de grun no crea el bloque Ecosistema', async ($, on) => {
  const p = await panel($, on, { [FPREVIO]: previo })
    await p.abrir('general')
    const g = await p.textos(160, 'full')
    expect(g.some(x => x.startsWith('último:'))).toBe(false)
    expect(g.some(x => x === 'Vigilancia' || x.includes('grun:'))).toBe(false)
})

test('la Vista con un motivo de corte real: con 60 y 80 columnas el modelo se ve siempre', async ($, on) => {
  const motivo = 'k10temp 85.5 C > 85 C, 30 s'
  const p = await panel($, on, { [FVIVO]: [...vivo(), cut(T(11, 52), motivo)] })
    await p.abrir('ecosistema')
    for (const ancho of [60, 80]) {
      const eco = await p.textos(ancho, 'full')
      expect(eco.some(x => x.includes('qwen3.5:9b')), `ancho ${ancho}`).toBe(true)
    }
})

test('una lectura parcial (archivo grande) deja pasar el `start` y el `end` de lo saltado: sale el «último»', async ($, on) => {
  const relleno = Array.from({ length: 5000 }, (_, i) => sample(T(10, 0, i % 60), 50, 50, 0, { pad: 'y'.repeat(900) }))
  const p = await panel($, on, { '20261219T100000Z-9000002.jsonl': [start(T(10)), cut(T(10, 0, 30), 'x'), end(T(10, 1)), ...relleno] })
    await p.abrir('ecosistema')
    const eco = await p.textos(160, 'full')
    expect(eco.some(x => x.startsWith('último: qwen3.5:9b'))).toBe(true)
})

// T86: sin `sh` o sin `/proc` la orden falla siempre: tras unos fallos se espacia. Va la última: el estado del sondeo es del
// módulo y esta prueba lo deja en el plazo largo.
test('T86, T87: una orden que falla siempre se prueba 5 veces seguidas y luego cada 10 min, sin apagarse', { timeoutMs: 30_000 }, async ($, on) => {
  const p = await panel($, on, { [FVIVO]: vivo() }, true)
  await p.abrir('ecosistema')
  for (let i = 0; i < 30; i++) {
    await p.reloj.advance(61_000)
    await $.turn.complete({ answer: '' } as any)
  }
  const n = p.llamadas.length // 30 min: 5 seguidas y una cada 10 min
  expect(n).toBeGreaterThan(1)
  expect(n).toBeLessThanOrEqual(8)
  for (let i = 0; i < 12; i++) {
    await p.reloj.advance(61_000)
    await $.turn.complete({ answer: '' } as any)
  }
  expect(p.llamadas.length).toBeGreaterThan(n)
}) // 42 vueltas del motor: con la máquina muy cargada pasan de los 5 s de siempre, por eso los 30 s (`timeoutMs`; otro nombre se ignora sin avisar)
