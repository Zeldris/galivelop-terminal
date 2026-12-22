import { expect, mock } from 'claude-code/testing'
import { test } from './plazo'

const pane = (cols: number) => ({ plugin: 'gvterm', component: 'Pane', requestId: 'gvterm', surface: 'terminal',
  props: { title: 'x', isFocused: false, bodyColumns: cols, placement: 'full', scroll: { offset: 0, bodyRows: 60 }, view: {} } }) as any

// Montaje de las dos pruebas de la tabla. `ve` monta el Panel una vez por ancho y busca en él todos los textos:
// montar es lo caro, y juntas en una sola prueba pasaban de 5000 ms con la máquina cargada.
function tabla($: any, on: any) {
  const asked: number[] = []
  const toasts: string[] = []
  const estado = { b: 'running' }
  let open = false
  mock.clock(on)
  const agent = (id: string) => ({ id, description: 'tarea ' + id, label: id, type: 'gw-worker', status: id === 'b' ? estado.b : 'running',
    model: 'claude-sonnet-5-5', effort: 'medium', tokenCount: 1000, startTime: 0, cost: { usd: 0.42 } })
  on('command.register', () => ({ value: { command: 'gvterm' } }))
  on('ui.open', (_: any, e: any) => { asked.push(e.rows); open = true; return { value: { isPlaced: true } } })
  on('ui.panes', () => ({ value: open ? [{ id: 'gvterm' }] : [] }) as any)
  on('ui.close', () => ({ value: undefined }) as any)
  on('ui.invalidate', () => ({ value: undefined }) as any)
  on('ui.toast', (_: any, e: any) => { toasts.push(JSON.stringify(e)); return { value: undefined } as any })
  on('agent.list', () => ({ value: [agent('a'), agent('b')] }) as any)
  on('process.run', (_: any, e: any) => {
    const c = JSON.stringify(e)
    const out = c.includes('gw/current-task') && c.includes('rev-parse') ? '.git/gw/current-task'
      : c.includes('"cat"') ? 'E126\n' : c.includes('--show-current') ? 'trabajo' : ''
    return { value: { exitCode: 0, stdout: out, stderr: '' } } as any
  })
  on('turn.complete', () => ({ text: '' }) as any)
  const turn = () => $.turn.complete({ answer: '' } as any)
  const ve = async (cols: number, ...res: RegExp[]) => {
    const v = await $.ui.mount(pane(cols))
    for (const re of res) expect(!!(await v.find({ type: 'Text', text: re })), String(re)).toBe(true)
    await v.unmount()
  }
  const abrir = async () => { await $.command.run({ command: 'gvterm', args: '' } as any); await turn() }
  return { asked, toasts, estado, turn, ve, abrir }
}

test('table: rows asked, effort, cost, narrow width and task mark', async ($, on) => {
  const m = tabla($, on)
  await m.abrir()
  await m.ve(160, /tarea b/, /Sonnet 5\.5 · med/, /\$0\.42/, /● (trabaja|working)/, /E126/)
  await m.turn()
  expect(m.asked.at(-1)).toBe(11) // Vista buttons, four columns of 6, separator, header, two agents
  await m.ve(80, /tarea b/, /^●$/) // narrow: only the icon
})

test('table: states and toasts', async ($, on) => {
  const m = tabla($, on)
  await m.abrir()
  for (const [status, re] of [['waiting', /◌ (espera|waiting)/], ['completed', /✓ (terminado|done)/], ['failed', /✗ (falló|failed)/]] as const) {
    m.estado.b = status
    await m.turn()
    await m.ve(160, re)
  }
  expect(m.toasts.length).toBe(1)
  expect(m.toasts[0]).toContain('tarea b')
})

test('CI: a failed run of the newest commit shows a magenta cross', async ($, on) => {
  mock.clock(on)
  on('command.register', () => ({ value: { command: 'gvterm' } }))
  on('store.get', () => ({ value: 'es' }) as any)
  on('ui.invalidate', () => ({ value: undefined }) as any)
  on('ui.panes', () => ({ value: [] }) as any)
  on('agent.list', () => ({ value: [] }) as any)
  on('process.run', (_, e: any) => {
    const c = JSON.stringify(e)
    const out = c.includes('"gh"') ? '[{"status":"completed","conclusion":"failure","headSha":"abc"},{"status":"completed","conclusion":"success","headSha":"old"}]'
      : c.includes('--show-current') ? 'trabajo' : c.includes('"HEAD"') ? 'abc' : ''
    return { value: { exitCode: 0, stdout: out, stderr: '' } } as any
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.complete', () => ({ text: '' }) as any)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.turn.complete({ answer: '' } as any)
  const v = await $.ui.mount({ plugin: 'gvterm', component: 'Pane', requestId: 'gvterm', surface: 'terminal',
    props: { title: 'x', isFocused: false, bodyColumns: 160, placement: 'full', scroll: { offset: 0, bodyRows: 60 }, view: {} } } as any)
  expect(await v.find({ type: 'Text', text: /CI ✗/ })).toBeTruthy()
  await v.unmount()
})

test('temperature: coretemp counts as CPU and radeon as GPU', async ($, on) => {
  mock.clock(on)
  on('command.register', () => ({ value: { command: 'gvterm' } }))
  on('store.get', () => ({ value: 'es' }) as any)
  on('ui.invalidate', () => ({ value: undefined }) as any)
  on('ui.panes', () => ({ value: [] }) as any)
  on('agent.list', () => ({ value: [] }) as any)
  on('process.run', (_, e: any) => {
    const out = JSON.stringify(e).includes('hwmon') ? 'coretemp 71000\nradeon 64000\n' : ''
    return { value: { exitCode: 0, stdout: out, stderr: '' } } as any
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.complete', () => ({ text: '' }) as any)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.turn.complete({ answer: '' } as any)
  const v = await $.ui.mount(pane(160))
  expect(await v.find({ type: 'Text', text: /^71 °C$/ })).toBeTruthy()
  expect(await v.find({ type: 'Text', text: /^64 °C$/ })).toBeTruthy()
  await v.unmount()
})

test('T2 round 1: wording, unpushed in amber and task ids only', async ($, on) => {
  mock.clock(on)
  let marca = 'no es un id\n'
  on('command.register', () => ({ value: { command: 'gvterm' } }))
  on('store.get', () => ({ value: 'es' }) as any)
  on('ui.invalidate', () => ({ value: undefined }) as any)
  on('ui.panes', () => ({ value: [] }) as any)
  on('agent.list', () => ({ value: [] }) as any)
  on('process.run', (_, e: any) => {
    const c = JSON.stringify(e)
    const out = c.includes('gw/current-task') && c.includes('rev-parse') ? '.git/gw/current-task'
      : c.includes('"cat"') ? marca : c.includes('"log"') ? 'docs(readme): x' : c.includes('rev-list') ? '2'
      : c.includes('--show-toplevel') ? '/repo' : c.includes('--show-current') ? 'trabajo' : ''
    return { value: { exitCode: 0, stdout: out, stderr: '' } } as any
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.complete', () => ({ text: '' }) as any)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.turn.complete({ answer: '' } as any)
  const v = await $.ui.mount(pane(160))
  expect(await v.find({ type: 'Text', text: /^SESIÓN$/ })).toBeTruthy()
  expect(await v.find({ type: 'Text', text: /^Coste$/ })).toBeTruthy()
  expect((await v.find({ type: 'Text', text: /↑2 sin subir/ }) as any)?.props.color).toBe('#e0a526')
  expect(await v.find({ type: 'Text', text: /no es un id|^readme$/ })).toBeFalsy()
  await v.unmount()
  const linea = await $.ui.mount({ plugin: 'gvterm', component: 'StatusLine', surface: 'terminal', props: { isWorking: false } } as any)
  expect(await linea.find({ type: 'Text', text: /^✓ lista$/ })).toBeTruthy()
  expect((await linea.find({ type: 'Text', text: /↑2 sin subir/ }) as any)?.props.color).toBe('#e0a526')
  await linea.unmount()
  // H3: a 30 columnas se van /gvterm y «sin subir», y quedan la espera y la rama.
  const estrecha = await $.ui.mount({ plugin: 'gvterm', component: 'StatusLine', surface: 'terminal', props: { isWorking: false, bodyColumns: 30 } } as any)
  expect(await estrecha.find({ type: 'Text', text: /^✓ lista$/ })).toBeTruthy()
  expect(await estrecha.find({ type: 'Text', text: /^⎇ trabajo$/ })).toBeTruthy()
  expect(await estrecha.find({ type: 'Text', text: /\/gvterm|sin subir/ })).toBeFalsy()
  await estrecha.unmount()
  marca = 'T8\n'
  await $.turn.complete({ answer: '' } as any)
  const w = await $.ui.mount(pane(160))
  expect(await w.find({ type: 'Text', text: /^T8$/ })).toBeTruthy()
  await w.unmount()
})

test('project: in a linked worktree it is the main repo, not the task folder', async ($, on) => {
  mock.clock(on)
  on('command.register', () => ({ value: { command: 'gvterm' } }))
  on('store.get', () => ({ value: 'es' }) as any)
  on('ui.invalidate', () => ({ value: undefined }) as any)
  on('ui.panes', () => ({ value: [] }) as any)
  on('agent.list', () => ({ value: [] }) as any)
  on('process.run', (_, e: any) => {
    const c = JSON.stringify(e)
    const out = c.includes('--git-common-dir') ? '/x/mi-repo/.git\n'
      : c.includes('--show-toplevel') ? '/x/mi-repo/.claude/worktrees/T18\n'
      : c.includes('--show-current') ? 'agent/T18-arreglo' : ''
    return { value: { exitCode: 0, stdout: out, stderr: '' } } as any
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.complete', () => ({ text: '' }) as any)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.turn.complete({ answer: '' } as any)
  const v = await $.ui.mount(pane(160))
  expect(await v.find({ type: 'Text', text: /^mi-repo$/ })).toBeTruthy()
  expect(await v.find({ type: 'Text', text: /^T18$/ })).toBeTruthy()
  await v.unmount()
})

test('T32 a: con dos sensores del mismo tipo se muestra el más caliente', async ($, on) => {
  mock.clock(on)
  on('command.register', () => ({ value: { command: 'gvterm' } }))
  on('store.get', () => ({ value: 'es' }) as any)
  on('ui.invalidate', () => ({ value: undefined }) as any)
  on('ui.panes', () => ({ value: [] }) as any)
  on('agent.list', () => ({ value: [] }) as any)
  on('process.run', (_, e: any) => {
    const out = JSON.stringify(e).includes('hwmon') ? 'coretemp 81000\ncoretemp 52000\namdgpu 77000\namdgpu 40000\n' : ''
    return { value: { exitCode: 0, stdout: out, stderr: '' } } as any
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.complete', () => ({ text: '' }) as any)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.turn.complete({ answer: '' } as any)
  const v = await $.ui.mount(pane(160))
  expect(await v.find({ type: 'Text', text: /^81 °C$/ })).toBeTruthy()
  expect(await v.find({ type: 'Text', text: /^77 °C$/ })).toBeTruthy()
  await v.unmount()
})

// La tarea en curso sale de la rama, de la marca o del ámbito del último commit.
async function tareaMostrada($: any, on: any, rama: string, asunto: string, esperada: RegExp) {
  mock.clock(on)
  on('command.register', () => ({ value: { command: 'gvterm' } }))
  on('store.get', () => ({ value: 'es' }) as any)
  on('ui.invalidate', () => ({ value: undefined }) as any)
  on('ui.panes', () => ({ value: [] }) as any)
  on('agent.list', () => ({ value: [] }) as any)
  on('process.run', (_, e: any) => {
    const c = JSON.stringify(e)
    const out = c.includes('--show-current') ? rama : c.includes('--format=%s') ? asunto : ''
    return { value: { exitCode: 0, stdout: out, stderr: '' } } as any
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.complete', () => ({ text: '' }) as any)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.turn.complete({ answer: '' } as any)
  const v = await $.ui.mount(pane(160))
  expect(await v.find({ type: 'Text', text: esperada })).toBeTruthy()
  await v.unmount()
}

test('T32 d: varios ids en el ámbito del último commit, el primero', async ($, on) => {
  await tareaMostrada($, on, 'trabajo', 'docs(T4,T6,T7,T15): cierra la versión', /^T4$/)
})

test('T32 c: la rama agent/<id>-… pasa por la misma forma de id (N24.d2)', async ($, on) => {
  await tareaMostrada($, on, 'agent/N24.d2-algo', 'docs(T9): x', /^N24\.d2$/)
})

test('T32 h: un /clear devuelve las compactaciones de FLUJO a 0', async ($, on) => {
  mock.clock(on)
  on('command.register', () => ({ value: { command: 'gvterm' } }))
  on('store.get', () => ({ value: 'es' }) as any)
  on('ui.invalidate', () => ({ value: undefined }) as any)
  on('ui.panes', () => ({ value: [] }) as any)
  on('agent.list', () => ({ value: [] }) as any)
  on('fs.read', (_, e: any) => {
    const p = String(e.path ?? '')
    return { value: p.endsWith('gw.json') ? '{}' : p.endsWith('handoff.md') ? 'Presupuesto de compactaciones: 9\n' : '' } as any
  })
  on('process.run', (_, e: any) => {
    const c = JSON.stringify(e)
    const out = c.includes('--show-toplevel') ? '/x/repo' : ''
    return { value: { exitCode: 0, stdout: out, stderr: '' } } as any
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.compact', () => ({ messages: [{ role: 'user', text: 'x', toolUses: [] }] }) as any)
  on('session.end', () => ({ sessionId: 's' }) as any)
  on('turn.complete', () => ({ text: '' }) as any)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.session.compact({ trigger: 'manual', messages: [{ role: 'user', text: 'x', toolUses: [] }] } as any)
  await $.turn.complete({ answer: '' } as any)
  let v = await $.ui.mount(pane(160))
  expect(await v.find({ type: 'Text', text: /1\/9/ })).toBeTruthy()
  await v.unmount()
  await $.session.end({ reason: 'clear' } as any)
  await $.turn.complete({ answer: '' } as any)
  v = await $.ui.mount(pane(160))
  expect(await v.find({ type: 'Text', text: /0\/9/ })).toBeTruthy()
  await v.unmount()
})
