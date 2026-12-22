import { expect, mock } from 'claude-code/testing'
import { test } from './plazo'
import { leerBuzon, esAvisoBuzon } from './register'

// T62: `gvsd inbox --json --no-refresh` (`gvsd.inbox/1`): las Peticiones y Avisos pendientes del repo de la sesión.

const item = (c: Record<string, unknown> = {}) => ({ short: 'p-abc123', channel: 'request', from: 'galivelop-runtime', title: 'Dame turno', status: 'pending', ...c })
const informe = (items: unknown[] = [item()], cambios: Record<string, unknown> = {}) =>
  JSON.stringify({ kind: 'gvsd.inbox/1', repo: 'Zeldris/galivelop-terminal', at: '2026-12-17T10:00:00Z', items, ...cambios })

test('salida válida: sus ítems, con los campos que se muestran', () => {
  const b = leerBuzon(informe([item(), item({ short: 'a-1', channel: 'notice', title: 'Hecho' })]))
  expect(b?.items.length).toBe(2)
  expect(b?.items[0]).toEqual({ corto: 'p-abc123', canal: 'request', de: 'galivelop-runtime', titulo: 'Dame turno', estado: 'pending' })
  expect(esAvisoBuzon(b!.items[1].canal)).toBe(true)
  expect(esAvisoBuzon(b!.items[0].canal)).toBe(false)
})

test('bandeja vacía: un Buzón sin ítems, no null', () => {
  expect(leerBuzon(informe([]))).toEqual({ items: [] })
})

test('de otro `kind`: no se entiende, null', () => {
  expect(leerBuzon(informe([item()], { kind: 'gvsd.outbox/1' }))).toBeNull()
  expect(leerBuzon(JSON.stringify({ items: [item()] }))).toBeNull()
})

test('JSON roto, vacío o sin lista de ítems: null y no falla', () => {
  expect(leerBuzon('{"kind": "gvsd.inbox/1", "items": [')).toBeNull()
  expect(leerBuzon('')).toBeNull()
  expect(leerBuzon('[]')).toBeNull()
  expect(leerBuzon(informe([item()], { items: 'nada' }))).toBeNull()
})

test('campos con saltos de línea y control: una sola línea, y los largos se cortan', () => {
  const b = leerBuzon(informe([item({ title: 'uno\ndos\r\n\u001b[31mtres\u0000', from: 'a\u2028b', status: 7 }), item({ title: 'x'.repeat(500) }), 'raro', null]))
  expect(b?.items.length).toBe(2)
  expect(b?.items[0].titulo).toBe('uno dos [31mtres')
  expect(b?.items[0].de).toBe('a b')
  expect(b?.items[0].estado).toBe('')
  expect(b?.items[1].titulo.length).toBe(80)
  expect(b?.items[1].titulo.endsWith('…')).toBe(true)
  expect(JSON.stringify(b)).not.toMatch(/\\n|\\r|\\u0000/)
})

const pane = () => ({ plugin: 'gvterm', component: 'Pane', requestId: 'gvterm', surface: 'terminal',
  props: { title: 'x', isFocused: false, bodyColumns: 160, placement: 'full', scroll: { offset: 0, bodyRows: 60 }, view: { selected: 'ecosistema' } } }) as any

function montar($: any, on: any, gvsd: { exitCode?: number; stdout?: string } | 'throw') {
  const reloj = mock.clock(on, { now: 1_000_000 })
  const llamadas: string[] = []
  let invalidaciones = 0
  let open = false
  on('command.register', () => ({ value: { command: 'gvterm' } }))
  on('store.get', () => ({ value: 'es' }) as any)
  on('env.get', () => ({ value: undefined }) as any)
  on('ui.open', () => { open = true; return { value: { isPlaced: true } } })
  on('ui.panes', () => ({ value: open ? [{ id: 'gvterm' }] : [] }) as any)
  on('ui.close', () => ({ value: undefined }) as any)
  on('ui.invalidate', () => { invalidaciones++; return { value: undefined } as any })
  on('ui.toast', () => ({ value: undefined }) as any)
  on('agent.list', () => ({ value: [] }) as any)
  on('process.run', async (_: any, e: any) => {
    const c = JSON.stringify(e)
    if (!c.includes('"gvsd"')) return { value: { exitCode: c.includes('"curl"') ? 7 : 0, stdout: '', stderr: '' } } as any
    llamadas.push(c)
    if (gvsd === 'throw') throw new Error('sin gvsd')
    return { value: { exitCode: gvsd.exitCode ?? 0, stdout: gvsd.stdout ?? '', stderr: '' } } as any
  })
  on('turn.complete', () => ({ text: '' }) as any)
  on('tool.call', () => ({ result: {} }) as any)
  const textos = async (): Promise<string[]> => {
    const v = await $.ui.mount(pane())
    const l = ((await v.findAll({ type: 'Text' })) as any[]).map(x => x.text as string)
    await v.unmount()
    return l
  }
  return { llamadas, textos, reloj, invalidaciones: () => invalidaciones, turno: () => $.turn.complete({ answer: '' } as any), abrir: () => $.command.run({ command: 'gvterm', args: 'ecosistema' } as any) }
}

test('el Mod lee el Buzón solo para leer: --no-refresh y nunca --ack; sus Peticiones salen en la Vista Ecosistema', async ($, on) => {
  const m = montar($, on, { stdout: informe([item({ title: 'Dame\nturno' })]) })
  await m.abrir(); await m.turno()
  expect(m.llamadas.length).toBeGreaterThan(0)
  expect(m.llamadas[0]).toContain('"--no-refresh"')
  expect(m.llamadas.join()).not.toContain('--ack')
  const l = (await m.textos()).join('|')
  expect(l).toContain('Petición')
  expect(l).toContain('Dame turno')
})

test('una Petición nueva redibuja el Panel en la misma vuelta, sin esperar al cambio de minuto', async ($, on) => {
  const g = { stdout: informe([]) }
  const m = montar($, on, g)
  await m.abrir(); await m.turno()
  g.stdout = informe([item({ title: 'Nueva' })])
  const antes = m.invalidaciones()
  await m.reloj.advance(10_000); await m.turno()
  expect(m.invalidaciones()).toBeGreaterThan(antes)
  expect((await m.textos()).join('|')).toContain('Nueva')
})

test('Buzón vacío: una línea corta; sin gvsd, nada nuevo y sin fallar', async ($, on) => {
  const m = montar($, on, { stdout: informe([]) })
  await m.abrir(); await m.turno()
  expect(await m.textos()).toContain('Buzón de gvsd: nada pendiente.')
})

test('sin gvsd (la llamada falla) o con salida que no se entiende: el texto de siempre, sin Buzón', async ($, on) => {
  const m = montar($, on, 'throw')
  await m.abrir(); await m.turno()
  const l = (await m.textos()).join('|')
  expect(l).toContain('Sin filas de grun')
  expect(l).not.toContain('Buzón de gvsd')
})
