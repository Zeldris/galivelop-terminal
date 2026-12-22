import { expect, mock } from 'claude-code/testing'
import { test } from './plazo'
import { acumularResumen, alCambiarConversacion, diaLocal, guardarResumenCon, leerResumen, muestraDe, nuevoEstadoResumen, resumenesABorrar, rutaResumen,
  type DepsCambio, type DepsResumen, type EntradaResumen, type Muestra, type Resumen } from './register'

// T69: el Resumen de sesión. El día se inyecta (nada depende de la zona de la máquina) y el disco es falso.

const UTC = (t: number) => diaLocal(t, 0)
const T = Date.UTC(2026, 11, 21, 12)

const muestra = (o: { cpu?: number | null; gpu?: number | null; ram?: number; libre?: number; bat?: number; swapTotal?: number } = {}): Muestra => muestraDe({
  t: T, ctx: 1, procesos: [], temp: { cpu: o.cpu === undefined ? 50 : o.cpu, gpu: o.gpu ?? null },
  maquina: { ram: { usada: o.ram ?? 4e9, total: 16e9 }, swap: { usada: 0, total: o.swapTotal ?? 0 }, home: { libre: o.libre ?? 5e10, pct: 80 }, tmp: null,
    bateria: o.bat === undefined ? null : { pct: o.bat, carga: false }, red: { sin: true }, gpu: null } as any,
})
const en = (o: Partial<EntradaResumen> = {}): EntradaResumen =>
  ({ id: 's1', ahora: T, muestra: muestra(), coste: null, ctx: null, compactaciones: 0, maquina: null, ...o })

test('la ruta del resumen: el mismo id que las muestras, en resumenes y .json', () => {
  expect(rutaResumen('/usr/u', '/estado', '/p/abc.jsonl')).toBe('/estado/gvterm/resumenes/abc.json')
  expect(rutaResumen('/usr/u', 'rel', '/p/abc.jsonl')).toBe('/usr/u/.local/state/gvterm/resumenes/abc.json')
  expect(rutaResumen('/usr/u', '/estado', null)).toBeNull()
})

test('picos, mínimos y minutos a 85 °C; lo que no se sabe no se escribe', () => {
  let r = acumularResumen(null, en({ muestra: muestra({ cpu: 85, ram: 5e9, libre: 9, bat: 70 }), ctx: 100 }), UTC)
  r = acumularResumen(r, en({ ahora: T + 30_000, muestra: muestra({ cpu: 93.5, gpu: 78, ram: 3e9, libre: 20, bat: 64 }), ctx: 50 }), UTC)
  r = acumularResumen(r, en({ ahora: T + 60_000, muestra: muestra({ cpu: 84.9, libre: 30 }) }), UTC)
  expect(r).toEqual({ v: 1, id: 's1', inicio: T, fin: T + 60_000, muestras: 3, compactaciones: 0,
    ram: { pico: 5e9, total: 16e9 }, temp: { cpu: { max: 93.5, min85: 1 }, gpu: { max: 78 } },
    disco: { home: { minLibre: 9 } }, bateria: { min: 64 }, contexto: { pico: 100 } })
  expect(JSON.stringify(r)).not.toMatch(/null|swap|vram|tmp|gasto|costeVisto|maquina/)
})

test('el gasto cruza la medianoche: cada incremento va al día local de su muestra', () => {
  const noche = Date.UTC(2026, 11, 21, 23, 59, 45)
  let r = acumularResumen(null, en({ ahora: noche, coste: 8 }), UTC)
  r = acumularResumen(r, en({ ahora: noche + 30_000, coste: 9.5 }), UTC)
  expect(r.gasto).toEqual({ '2026-12-21': 8, '2026-12-22': 1.5 })
  expect(r.costeVisto).toBe(9.5)
})

test('el día es el local: con desfase de -60 o +60 minutos cambia de día', () => {
  expect(diaLocal(Date.UTC(2026, 11, 21, 23, 30), -60)).toBe('2026-12-22')
  expect(diaLocal(Date.UTC(2026, 11, 21, 0, 30), 60)).toBe('2026-12-20')
})

test('un coste que baja es un reinicio y se suma entero; sin coste no se toca lo visto', () => {
  let r = acumularResumen(null, en({ coste: 5 }), UTC)
  r = acumularResumen(r, en({ coste: null }), UTC)
  r = acumularResumen(r, en({ coste: NaN }), UTC)
  expect(r.costeVisto).toBe(5)
  r = acumularResumen(r, en({ coste: 2 }), UTC)
  expect(r.gasto).toEqual({ '2026-12-21': 7 })
  expect(r.costeVisto).toBe(2)
})

test('al cerrar no cuenta como muestra', () => {
  const r = acumularResumen(acumularResumen(null, en(), UTC), en({ ahora: T + 5000, muestra: null, coste: 1 }), UTC)
  expect([r.muestras, r.fin, r.gasto?.['2026-12-21']]).toEqual([1, T + 5000, 1])
})

test('lo previo: roto se empieza de nuevo; otra versión no se toca', () => {
  expect(leerResumen('{roto')).toBeNull()
  expect(leerResumen('null')).toBeNull()
  expect(leerResumen('{"id":"x"}')).toBeNull()
  expect(leerResumen('{"v":2}')).toBe('ajeno')
  expect((leerResumen('{"v":1,"id":"x"}') as Resumen).id).toBe('x')
})

const DIA = 86_400_000
const fich = (name: string, dias: number, kind = 'file') => ({ name, kind, size: 1, mtimeMs: T - dias * DIA })

test('poda: solo .json de más de 365 días y nunca el propio', () => {
  expect(resumenesABorrar([fich('a.json', 366), fich('b.json', 365), fich('s1.json', 900), fich('n.txt', 900), fich('d.json', 900, 'dir')], 's1.json', T)).toEqual(['a.json'])
})

const DIR = '/estado/gvterm/resumenes'
function mundo(archivos: Record<string, string> = {}) {
  const arch = new Map(Object.entries({ '/sys/class/dmi/id/product_name': 'Jupiter \n', ...archivos }))
  const reg = { escrituras: [] as string[], borrados: [] as string[] }
  const w = { t: T, transcript: '/p/s1.jsonl' as string | null, coste: 1 as number | undefined, falla: '' as '' | 'read' | 'write', cambiaEnUso: null as string | null,
    lista: [] as ReturnType<typeof fich>[], puerta: null as Promise<void> | null }
  const d: DepsResumen = {
    ahora: async () => w.t,
    transcriptPath: async () => w.transcript,
    env: async n => n === 'XDG_STATE_HOME' ? '/estado' : null,
    uso: async () => { if (w.cambiaEnUso) w.transcript = w.cambiaEnUso; return { coste: w.coste, ctx: 10 } },
    compactaciones: () => 0,
    fs: {
      exists: async p => arch.has(p),
      read: async p => { if (w.falla === 'read' && p.endsWith('.json')) throw new Error('EACCES'); return arch.get(p)! },
      write: async (p, t) => { if (w.puerta) await w.puerta; if (w.falla === 'write') throw new Error('ENOSPC'); reg.escrituras.push(p); arch.set(p, t) },
      rename: async (a, b) => { if (!arch.has(a)) throw new Error('ENOENT'); arch.set(b, arch.get(a)!); arch.delete(a) },
      list: async () => w.lista,
      remove: async p => { reg.borrados.push(p) },
    },
  }
  const ver = (id: string): Resumen => JSON.parse(arch.get(`${DIR}/${id}.json`)!)
  return { d, arch, reg, w, ver, st: nuevoEstadoResumen() }
}
const gastado = (r: Resumen) => Object.values(r.gasto ?? {}).reduce((a, b) => a + b, 0)

test('guardar: escribe aparte y renombra, con la máquina del DMI sin espacios', async () => {
  const x = mundo()
  await guardarResumenCon(x.d, x.st, muestra())
  expect(x.reg.escrituras).toEqual([`${DIR}/s1.json.tmp`])
  expect(x.arch.has(`${DIR}/s1.json.tmp`)).toBe(false)
  expect([x.ver('s1').maquina, x.ver('s1').id]).toEqual(['Jupiter', 's1'])
})

test('guardar: tras --resume o recarga sigue el mismo archivo, con sus picos y su gasto', async () => {
  const x = mundo()
  x.w.coste = 3
  await guardarResumenCon(x.d, x.st, muestra({ ram: 9e9 }))
  x.w.coste = 4
  await guardarResumenCon(x.d, nuevoEstadoResumen(), muestra({ ram: 1e9 }))
  expect([x.ver('s1').muestras, x.ver('s1').ram?.pico, gastado(x.ver('s1'))]).toEqual([2, 9e9, 4])
})

test('guardar: tras /clear el resumen nuevo no arrastra los picos ni el gasto del anterior', async () => {
  const x = mundo()
  x.w.coste = 6
  await guardarResumenCon(x.d, x.st, muestra({ ram: 9e9 }))
  await guardarResumenCon(x.d, x.st, null) // session.end
  x.w.transcript = '/p/s2.jsonl'
  x.w.coste = 0.5
  await guardarResumenCon(x.d, x.st, muestra({ ram: 2e9 }))
  expect([gastado(x.ver('s1')), gastado(x.ver('s2')), x.ver('s2').ram?.pico, x.ver('s2').muestras]).toEqual([6, 0.5, 2e9, 1])
})

test('guardar: si la sesión cambia mientras se lee el coste, no se apunta en ninguna', async () => {
  const x = mundo()
  x.w.cambiaEnUso = '/p/s2.jsonl'
  await guardarResumenCon(x.d, x.st, muestra())
  expect(x.reg.escrituras).toEqual([])
})

test('guardar: no pisa una versión futura ni un archivo que no se puede leer; uno roto sí', async () => {
  const x = mundo({ [`${DIR}/s1.json`]: '{"v":2,"x":1}' })
  await guardarResumenCon(x.d, x.st, muestra())
  expect(x.arch.get(`${DIR}/s1.json`)).toBe('{"v":2,"x":1}')
  x.arch.set(`${DIR}/s1.json`, '{roto')
  x.w.falla = 'read'
  await guardarResumenCon(x.d, x.st, muestra())
  expect(x.arch.get(`${DIR}/s1.json`)).toBe('{roto')
  x.w.falla = ''
  await guardarResumenCon(x.d, x.st, muestra())
  expect(x.ver('s1').muestras).toBe(1)
})

test('guardar: un cierre que llega con otra escritura en curso espera su turno y queda el último', async () => {
  const x = mundo()
  let abrir!: () => void
  x.w.puerta = new Promise<void>(r => { abrir = r })
  const a = guardarResumenCon(x.d, x.st, muestra())
  const b = guardarResumenCon(x.d, x.st, null)
  x.w.coste = 2
  abrir()
  await Promise.all([a, b])
  expect(x.reg.escrituras).toHaveLength(2)
  expect([x.ver('s1').muestras, gastado(x.ver('s1'))]).toEqual([1, 2])
})

test('guardar: un write que falla no pierde nada; la siguiente escritura lo lleva entero', async () => {
  const x = mundo()
  x.w.falla = 'write'
  await guardarResumenCon(x.d, x.st, muestra({ ram: 9e9 }))
  expect(x.arch.has(`${DIR}/s1.json`)).toBe(false)
  x.w.falla = ''
  await guardarResumenCon(x.d, x.st, muestra({ ram: 1e9 }))
  expect([x.ver('s1').muestras, x.ver('s1').ram?.pico]).toEqual([2, 9e9])
})

test('guardar: sin transcript no se escribe; al cerrar sin muestra ni gasto, tampoco', async () => {
  const x = mundo()
  x.w.transcript = null
  await guardarResumenCon(x.d, x.st, muestra())
  x.w.transcript = '/p/s1.jsonl'
  x.w.coste = undefined
  await guardarResumenCon(x.d, x.st, null)
  expect(x.reg.escrituras).toEqual([])
})

test('guardar: poda una vez, al arrancar, sin borrar el propio', async () => {
  const x = mundo()
  x.w.lista = [fich('vieja.json', 400), fich('s1.json', 400)]
  await guardarResumenCon(x.d, x.st, muestra())
  await guardarResumenCon(x.d, x.st, muestra())
  expect(x.reg.borrados).toEqual([`${DIR}/vieja.json`])
})

// ── La conversación se cambia dentro del mismo proceso ──────────────────────────────────

test('al acabar por /resume las compactaciones vuelven a 0: la siguiente sesión no hereda las de la anterior', async ($: any, on: any) => {
  mock.clock(on, { now: T })
  mock.env(on, { XDG_STATE_HOME: '/estado' })
  const arch = new Map<string, string>()
  let id = 'a'
  on('session.info', () => ({ value: { transcriptPath: `/p/${id}.jsonl` } }))
  on('session.usage', () => ({ value: { context: { tokens: 10 }, cost: { usd: 5 }, rateLimits: [] } }))
  on('fs.exists', (_: any, e: any) => ({ value: arch.has(e.path) }))
  on('fs.read', (_: any, e: any) => { if (!arch.has(e.path)) throw new Error('ENOENT'); return { value: arch.get(e.path) } })
  on('fs.write', (_: any, e: any) => { arch.set(e.path, e.text); return { value: undefined } })
  on('fs.rename', (_: any, e: any) => { arch.set(e.to, arch.get(e.from)!); arch.delete(e.from); return { value: undefined } })
  on('fs.list', () => ({ value: [] }))
  on('ui.invalidate', () => ({ value: undefined }))
  on('session.compact', (_: any, e: any) => ({ messages: e.messages }))
  on('session.end', () => ({ sessionId: id }))
  const ver = (n: string): Resumen => JSON.parse(arch.get(`${DIR}/${n}.json`)!)
  await $.session.compact({ trigger: 'manual', messages: [{ role: 'user', text: 'x', toolUses: [] }] })
  await $.session.compact({ trigger: 'manual', messages: [{ role: 'user', text: 'x', toolUses: [] }] })
  await $.session.end({ reason: 'resume' })
  id = 'b'
  await $.session.end({ reason: 'other' })
  expect([ver('a').compactaciones, ver('b').compactaciones]).toEqual([2, 0])
})

// `/resume`, `/clear`, `/branch` y rewind, con el disco falso de arriba (el motor de pruebas no deja contestar `session.load`).
function cambio(x: ReturnType<typeof mundo>, o: { tras?: number; skip?: string } = {}) {
  const reg = { recuentos: 0 }
  const d: DepsCambio = {
    guardar: () => guardarResumenCon(x.d, x.st, null),
    coste: async () => x.w.coste ?? null,
    recontar: async () => { reg.recuentos++ },
    st: x.st,
  }
  const hacer = (e: { id?: string; messages?: unknown[] }) => alCambiarConversacion(d, e, async () => {
    if (o.skip) return { skip: o.skip }
    x.w.transcript = '/p/s2.jsonl'
    if (o.tras !== undefined) x.w.coste = o.tras
    return {} as { skip?: string }
  })
  return { hacer, reg }
}
const RAMA = { messages: [{}] }

test('una rama que conserva el coste no vuelve a sumar lo apuntado en el original', async () => {
  const x = mundo()
  x.w.coste = 5
  await cambio(x).hacer(RAMA)
  x.w.coste = 6
  await guardarResumenCon(x.d, x.st, muestra())
  expect([gastado(x.ver('s1')), gastado(x.ver('s2'))]).toEqual([5, 1])
})

test('una rama con el coste reiniciado no pierde gasto, aunque ya pase del que llevaba el original', async () => {
  const x = mundo()
  x.w.coste = 5
  await cambio(x, { tras: 0 }).hacer(RAMA)
  x.w.coste = 7
  await guardarResumenCon(x.d, x.st, muestra())
  expect([gastado(x.ver('s1')), gastado(x.ver('s2'))]).toEqual([5, 7])
})

test('tras cada cambio se recuenta; /clear después de una rama no hereda su base; uno vetado no toca nada', async () => {
  const x = mundo()
  x.w.coste = 5
  const c = cambio(x)
  await c.hacer(RAMA)
  await c.hacer({ messages: [] })
  expect([x.st.base, c.reg.recuentos]).toEqual([null, 2])
  const v = cambio(x, { skip: 'no' })
  await v.hacer(RAMA)
  expect([x.st.base, v.reg.recuentos]).toEqual([null, 0])
})
