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
  expect(viva[0].desc).toBe('gvc · qwen3.5:9b · máx 80 °C · swap 1.0 GiB · pausa 5:00 al tope')
  expect(viva[0].tiempo).toBe('2h00')
  const bien = filasVigilancia(vig([start(T(10)), sample(T(10, 0, 5), 86, 40, 0), end(T(10, 8))]), ahora, 'ecosistema')
  expect(bien[0]).toMatchObject({ desc: 'último: qwen3.5:9b · 8 min · máx 86 °C · swap 0 KiB', tiempo: 'hace 1h52', estado: { texto: 'acabó bien' } })
  const cortado = filasVigilancia(vig([start(T(10)), cut(T(10, 5), 'swap 4 GiB'), end(T(10, 5, 1), { tripped: true })]), ahora, 'ecosistema')
  expect(cortado[0]).toMatchObject({ estado: { texto: 'cortado' }, cola: ' · cortado: swap 4 GiB' })
  expect(filasVigilancia(vig([start(T(10)), end(T(10, 8))]), ms('2026-12-20T10:08:00Z'), 'ecosistema')).toEqual([])
  expect(filasVigilancia(vig([start(T(10)), end(T(10, 8))]), ms('2026-12-20T10:07:59Z'), 'ecosistema').length).toBe(1)
})

test('poco ancho: lo que no cabe va en `cola` (motivo del corte), no en la descripción', () => {
  const f = filasVigilancia(vig([start(T(10)), cut(T(10, 5), 'x'.repeat(200))]), ms(T(10, 6)), 'ecosistema')
  expect(f.length).toBe(1)
  expect(f[0].desc.length).toBeLessThan(40)
  expect(f[0].cola!.length).toBeLessThan(80)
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
  const salida = ['boot B1', 'vivo 7', 'vivo xx', 'file a.jsonl 100 0', ...a.trimEnd().split('\n').map(x => 'L ' + x), '', 'fin 1',
    'file b.jsonl 300 0', ...b.split('\n').map(x => 'L ' + x), '', 'fin 0', ''].join('\n')
  const v = leerSalidaVigilancia(salida)
  expect([v.boot, v.vivos, v.archivos.map(x => x.nombre)]).toEqual(['B1', [7], ['a.jsonl', 'b.jsonl']])
  expect(v.archivos[0].offset).toBe(new TextEncoder().encode(a).length)
  expect(v.archivos[1].est.bloques[0].tempMax).toBeNull() // la muestra va sin salto final: queda para la siguiente vuelta
  expect(v.archivos[1].offset).toBe(new TextEncoder().encode(start(T(11), { pid: 7 }) + '\n').length)
  expect(leerSalidaVigilancia('').archivos).toEqual([])
})

// Con el Panel: la fila sale en la Vista Ecosistema y el texto de vacío no.
const T0 = ms(T(12))
test('en el Panel: la Ecosistema enseña el bloque vivo y el último; la General, solo el vivo', async ($, on) => {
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
    const a = [start(T(9)), end(T(9, 8))], b = [start(T(11, 50), { pid: 7 }), sample(T(11, 51), 77, 60, 0)]
    return sale(['boot B1', 'vivo 7', 'file a.jsonl 1 0', ...a.map(x => 'L ' + x), '', 'fin 1', 'file b.jsonl 1 0', ...b.map(x => 'L ' + x), '', 'fin 1'].join('\n'))
  })
  on('turn.complete', () => ({ text: '' }) as any)
  on('tool.call', () => ({ result: {} }) as any)
  const textos = async (): Promise<string[]> => {
    const v = await $.ui.mount({ plugin: 'gvterm', component: 'Pane', requestId: 'gvterm', surface: 'terminal',
      props: { title: 'x', isFocused: false, bodyColumns: 160, placement: 'full', scroll: { offset: 0, bodyRows: 60 }, view: {} } } as any)
    const l = ((await v.findAll({ type: 'Text' })) as any[]).map(x => x.text as string)
    await v.unmount()
    return l
  }
  await $.command.run({ command: 'gvterm', args: '' } as any)
  await $.turn.complete({ answer: '' } as any)
  await reloj.advance(100)
  await $.turn.complete({ answer: '' } as any)
  expect(llamadas.length).toBeGreaterThan(0)
  expect(llamadas[0]).toContain('"timeoutMs":3000')
  await $.command.run({ command: 'gvterm', args: 'ecosistema' } as any)
  const eco = await textos()
  expect(eco.some(x => x.startsWith('gvc · qwen3.5:9b · máx 77 °C'))).toBe(true)
  expect(eco.some(x => x.startsWith('último: qwen3.5:9b'))).toBe(true)
  expect(eco.some(x => /Sin filas de grun/.test(x))).toBe(false)
})
