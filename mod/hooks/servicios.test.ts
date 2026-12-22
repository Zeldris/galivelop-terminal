import { expect } from 'claude-code/testing'
import { test } from './plazo'
import { leerServicioGimg, filaServicio } from './register'

// T64: `gimg --json serve --status`: si el servicio corre, en qué puerto y desde cuándo.

const MARCHA = JSON.stringify({ running: true, pid: 4242, port: 8737, url: 'http://127.0.0.1:8737', version: '1.2.0', build: 'x', startedAt: '2026-12-19T10:00:00Z' })

test('en marcha: puerto y desde cuándo', () => {
  expect(leerServicioGimg(MARCHA, 0)).toEqual({ enMarcha: true, puerto: '8737', desde: Date.parse('2026-12-19T10:00:00Z') })
})

test('parado: también con código 1', () => {
  expect(leerServicioGimg('{"running": false}', 1)).toEqual({ enMarcha: false, puerto: '', desde: null })
})

test('JSON roto, vacío o sin `running` booleano: null', () => {
  expect(leerServicioGimg('{"running":', 0)).toBeNull()
  expect(leerServicioGimg('', 127)).toBeNull()
  expect(leerServicioGimg('{"pid": 1}', 0)).toBeNull()
  expect(leerServicioGimg('{"running": "yes"}', 0)).toBeNull()
  expect(leerServicioGimg('[]', 0)).toBeNull()
})

test('campos de más se ignoran; el puerto sale de `url` si falta `port`', () => {
  const r = leerServicioGimg(JSON.stringify({ running: true, url: 'http://localhost:9000/x', schema: 2, engine: 'sd', model: 'm', job: { id: 1 } }), 0)
  expect(r?.enMarcha).toBe(true)
  expect(r?.puerto).toBe('9000')
})

test('`startedAt` raro: sin tiempo, sin fallar; y el puerto con basura se limpia', () => {
  expect(leerServicioGimg(JSON.stringify({ running: true, port: 1, startedAt: 'ayer' }), 0)?.desde).toBeNull()
  expect(leerServicioGimg(JSON.stringify({ running: true, port: 'a\nb\u001b[31m', startedAt: {} }), 0)).toEqual({ enMarcha: true, puerto: '', desde: null })
})

test('fila: en la Ecosistema, en marcha y parado; en la General, solo si corre; sin gvig, ninguna', () => {
  const ahora = Date.parse('2026-12-19T12:00:00Z')
  const m = leerServicioGimg(MARCHA, 0)!
  const f = filaServicio(m, ahora, 'ecosistema')!
  expect([f.desc, f.modelo, f.tiempo]).toEqual(['gvig', ':8737', '2h00'])
  expect(filaServicio({ ...m, orden: 'gimg' }, ahora, 'ecosistema')!.desc).toBe('gimg')
  expect(filaServicio(m, ahora, 'general')).not.toBeNull()
  const p = leerServicioGimg('{"running": false}', 1)!
  expect(filaServicio(p, ahora, 'ecosistema')?.tiempo).toBe('')
  expect(filaServicio(p, ahora, 'general')).toBeNull()
  expect(filaServicio(null, ahora, 'ecosistema')).toBeNull()
})

test('sin filas en Ecosistema: la fila de servicio las cuenta (el texto de vacío no sale)', () => {
  expect(filaServicio(leerServicioGimg('{"running": false}', 1), 0, 'ecosistema')).not.toBeNull()
})
