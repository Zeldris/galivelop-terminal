import { expect, test } from 'claude-code/testing'
import { archivosABorrar, lineaMuestra, lineasDeArchivo, muestraDe, muestrasDeLineas, recortarLineas, rutaMuestras } from './register'

// T67: el historial de muestras en disco. Todo lo decidible es puro; aquí se prueba sin disco.

const MAQ = { ram: { usada: 4e9, total: 16e9 }, swap: null, home: { libre: 5e10, pct: 80 }, tmp: null, bateria: { pct: 55, carga: true },
  red: { sin: false as const, bajada: 1000, subida: 20 }, gpu: { uso: 30, vramUsada: 1e9, vramTotal: 4e9 } }
const proc = (nombre: string, ram: number, cpu: number | null = 1) => ({ pid: 1, nombre, ram, cpu, tiempo: 0, servicio: false })

test('la muestra lleva v: 1, null para lo que no se sabe y los 5 procesos de más RAM', () => {
  const m = muestraDe({ t: 5, maquina: MAQ, temp: { cpu: 61, gpu: null }, ctx: 86_000,
    procesos: [proc('a', 1), proc('b', 7), proc('c', 3), proc('d', 9), proc('e', 5), proc('f', 8), proc('g', 2)] })
  expect(m.v).toBe(1)
  expect(m.swap).toBeNull()
  expect(m.tmp).toBeNull()
  expect(m.temp).toEqual({ cpu: 61, gpu: null })
  expect(m.procs.map(p => p.nombre)).toEqual(['d', 'f', 'b', 'e', 'c'])
  expect(m.ctx).toBe(86_000)
  expect(JSON.parse(lineaMuestra(m))).toEqual(m)
  expect(lineaMuestra(m)).not.toContain('\n')
})

test('valores desconocidos (NaN, infinito, ausentes, sin red) salen null y no rompen la línea', () => {
  const m = muestraDe({ t: 1, maquina: { ...MAQ, ram: { usada: NaN, total: 16e9 }, red: { sin: true }, bateria: null, gpu: { uso: null, vramUsada: null, vramTotal: 1 } },
    temp: { cpu: Infinity, gpu: null }, ctx: undefined, procesos: [proc('x', 1, null)] })
  expect(m.ram).toEqual({ usada: null, total: 16e9 })
  expect(m.red).toBeNull()
  expect(m.bat).toBeNull()
  expect(m.temp.cpu).toBeNull()
  expect(m.ctx).toBeNull()
  expect(m.gpu).toEqual({ vramUsada: null, vramTotal: 1, uso: null })
  expect(m.procs[0]!.cpu).toBeNull()
  expect(lineaMuestra(m)).not.toMatch(/NaN|Infinity|undefined/)
})

test('la ruta: XDG absoluta manda; relativa o vacía cae a HOME; sin transcript, nada', () => {
  const t = '/usr/u/.claude/projects/p/abc-123.jsonl'
  expect(rutaMuestras('/usr/u', '/estado', t)).toBe('/estado/gvterm/muestras/abc-123.jsonl')
  expect(rutaMuestras('/usr/u', '', t)).toBe('/usr/u/.local/state/gvterm/muestras/abc-123.jsonl')
  expect(rutaMuestras('/usr/u', 'relativa/x', t)).toBe('/usr/u/.local/state/gvterm/muestras/abc-123.jsonl')
  expect(rutaMuestras('/usr/u', null, t)).toBe('/usr/u/.local/state/gvterm/muestras/abc-123.jsonl')
  expect(rutaMuestras('/usr/u', '/estado', '')).toBeNull()
  expect(rutaMuestras('/usr/u', '/estado', undefined)).toBeNull()
  expect(rutaMuestras(null, '', t)).toBeNull()
  expect(rutaMuestras('rel', 'rel', t)).toBeNull()
  expect(rutaMuestras('/h', null, '/x/.jsonl')).toBeNull()
})

test('una última línea cortada se descarta y las enteras se conservan', () => {
  expect(lineasDeArchivo('{"v":1,"t":1}\n{"v":1,"t":2}\n{"v":1,"t')).toEqual(['{"v":1,"t":1}', '{"v":1,"t":2}'])
  expect(lineasDeArchivo('{"v":1,"t":1}\n{"v":1,"t":2}\n')).toHaveLength(2)
  expect(lineasDeArchivo('{"v":1,"t":1}\nbasura\n{roto\n')).toEqual(['{"v":1,"t":1}'])
  expect(lineasDeArchivo('')).toEqual([])
})

test('una versión que no es la 1 se queda en el archivo pero no se lee como muestra', () => {
  const l = ['{"v":1,"t":1}', '{"v":2,"t":2}', '{"v":1}']
  expect(muestrasDeLineas(l).map(m => m.t)).toEqual([1])
})

test('el recorte: bajo el tope, igual; sobre el tope, la mitad más reciente de líneas enteras', () => {
  const l = Array.from({ length: 10 }, (_, i) => `{"t":${i}}`)
  expect(recortarLineas(l, 1000)).toEqual(l)
  expect(recortarLineas(l, 50)).toEqual(l.slice(5))
  expect(recortarLineas(Array.from({ length: 7 }, (_, i) => `{"t":${i}}`), 20)).toHaveLength(4)
  expect(recortarLineas([], 0)).toEqual([])
})

const MI = 1024 * 1024
const f = (name: string, size: number, mtimeMs: number, kind = 'file') => ({ name, kind, size, mtimeMs })

test('qué borrar: los más viejos primero, nunca el propio, hasta bajar del tope', () => {
  const e = [f('a.jsonl', 20 * MI, 100), f('propio.jsonl', 2 * MI, 1), f('b.jsonl', 20 * MI, 50), f('c.jsonl', 20 * MI, 200)]
  expect(archivosABorrar(e, 'propio.jsonl', 50 * MI)).toEqual(['b.jsonl'])
  expect(archivosABorrar(e, 'propio.jsonl', 25 * MI)).toEqual(['b.jsonl', 'a.jsonl'])
  expect(archivosABorrar(e, 'propio.jsonl', 100 * MI)).toEqual([])
})

test('qué borrar: carpeta con solo el archivo propio por encima del tope, no se borra nada', () => {
  expect(archivosABorrar([f('propio.jsonl', 60 * MI, 1)], 'propio.jsonl', 50 * MI)).toEqual([])
  expect(archivosABorrar([f('propio.jsonl', 60 * MI, 1), f('o.jsonl', MI, 0)], 'propio.jsonl', 50 * MI)).toEqual([])
})

test('qué borrar: solo archivos .jsonl; carpetas y otros nombres no se tocan', () => {
  const e = [f('d', 0, 0, 'dir'), f('notas.txt', 60 * MI, 0), f('x.jsonl', 30 * MI, 5), f('propio.jsonl', 30 * MI, 9)]
  expect(archivosABorrar(e, 'propio.jsonl', 50 * MI)).toEqual(['x.jsonl'])
})
