import { expect } from 'claude-code/testing'
import { test } from './plazo'
import { leerCola, rutasData } from './register'

// T63: la cola de `grun` (`<data>/queue.json`, `grun.queue.0`) en la Tabla de trabajo en segundo plano.

const COLA = JSON.stringify({ nextId: 3, entries: [
  { id: 1, position: 1, state: 'running', pid: 4242, startedAt: '2026-11-27T10:00:05Z', progress: { step: 3, steps: 20, etaS: 41.5 }, project: 'p' },
  { id: 2, position: 2, state: 'queued', pid: null, batch: { id: 2, index: 0, size: 1 } },
  { id: 3, state: 'done' }, { id: 4, state: 'failed', error: 'x' }, { id: 5, state: 'cancelled' }, { id: 6, state: 'rara' }, 7,
] })

test('leerCola: en curso con progreso y en espera; done, failed y cancelled no salen', () => {
  expect(leerCola(COLA)).toEqual([
    { id: '1', espera: false, desc: 'p', paso: '3/20', eta: 41.5 },
    { id: '2', espera: true, desc: '#2', paso: '', eta: null },
  ])
})

test('leerCola: JSON roto o de otra forma da null', () => {
  expect(leerCola('{"entries":[')).toBeNull()
  expect(leerCola('{"nextId":1}')).toBeNull()
  expect(leerCola('[]')).toBeNull()
})

test('leerCola: los saltos de línea y caracteres de control de un campo se quitan', () => {
  const r = leerCola(JSON.stringify({ entries: [{ id: 1, state: 'queued', project: 'a\nb\u001b[31mc' }] }))!
  expect(r[0].desc).not.toMatch(/[\u0000-\u001f]/)
  expect(r[0].desc.startsWith('a b')).toBe(true)
})

test('leerCola: tope de 20 filas', () => {
  const entries = Array.from({ length: 50 }, (_, i) => ({ id: i + 1, state: 'queued' }))
  expect(leerCola(JSON.stringify({ entries }))!.length).toBe(20)
})

test('rutasData: solo absolutas, sin repetir y como mucho 4', () => {
  const apps = [{ data: '/a' }, { data: '/a' }, { data: 'rel' }, {}, { data: '/b' }, { data: '/c' }, { data: '/d' }, { data: '/e' }]
  expect(rutasData(JSON.stringify({ apps }))).toEqual(['/a', '/b', '/c', '/d'])
  expect(rutasData('roto')).toEqual([])
})
