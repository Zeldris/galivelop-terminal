import { expect, mock } from 'claude-code/testing'
import { test } from './plazo'
import { espera, type DatosEspera } from './register'

// T11: la Espera de la Línea de estado y del mini. Función pura `espera(datos, ahora)` y su paso por la Línea de estado.

const AHORA = Date.parse('2026-06-10T12:00:00')
const base: DatosEspera = { limites: [], marcaLimite: false, trabajando: false, segundoPlano: 0 }
const hhmm = (iso: string) => {
  const f = new Date(iso)
  return `${String(f.getHours()).padStart(2, '0')}:${String(f.getMinutes()).padStart(2, '0')}`
}
const AMBAR = '#e0a526'
const CELESTE = '#1aa6df'
const VERDE = '#3fb27f'

test('cada waitingFor pide algo a la persona, en ámbar con ◌', () => {
  const casos: [string, string][] = [
    ['input needed', '◌ espera: pregunta'], ['dialog open', '◌ espera: diálogo'], ['goal proposal', '◌ espera: objetivo'],
    ['sandbox request', '◌ espera: sandbox'], ['worker request', '◌ espera: compañero'],
  ]
  for (const [waitingFor, texto] of casos) {
    expect(espera({ ...base, status: 'waiting', waitingFor }, AHORA)).toEqual({ texto, color: AMBAR })
  }
})

test('un permiso lleva la herramienta si se sabe', () => {
  expect(espera({ ...base, status: 'waiting', waitingFor: 'permission prompt', herramienta: 'Bash' }, AHORA).texto)
    .toBe('◌ espera: permiso Bash')
  expect(espera({ ...base, status: 'waiting', waitingFor: 'permission prompt' }, AHORA).texto).toBe('◌ espera: permiso')
})

test('límite al 100 % con resetsAt futuro: nombre y hora local', () => {
  const resetsAt = new Date(AHORA + 2 * 3600_000).toISOString()
  const r = espera({ ...base, limites: [{ kind: 'five_hour', percentUsed: 100, resetsAt }] }, AHORA)
  expect(r).toEqual({ texto: `◌ espera: límite 5 h · ${hhmm(resetsAt)}`, color: AMBAR })
})

test('límite con resetsAt pasado no cuenta; sin resetsAt sale sin hora', () => {
  const pasado = new Date(AHORA - 60_000).toISOString()
  expect(espera({ ...base, limites: [{ kind: 'five_hour', percentUsed: 100, resetsAt: pasado }] }, AHORA).texto).toBe('✓ lista')
  expect(espera({ ...base, limites: [{ kind: 'seven_day', percentUsed: 104 }] }, AHORA).texto).toBe('◌ espera: límite semana')
  expect(espera({ ...base, limites: [{ kind: 'five_hour', percentUsed: 99.9 }] }, AHORA).texto).toBe('✓ lista')
})

test('límite a más de un día: día de la semana delante de la hora; sale el más alto', () => {
  const resetsAt = new Date(AHORA + 3 * 86_400_000).toISOString()
  const dia = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'][new Date(resetsAt).getDay()]
  const r = espera({ ...base, limites: [
    { kind: 'five_hour', percentUsed: 100, resetsAt: new Date(AHORA + 3600_000).toISOString() },
    { kind: 'seven_day', percentUsed: 120, resetsAt },
  ] }, AHORA)
  expect(r.texto).toBe(`◌ espera: límite semana · ${dia} ${hhmm(resetsAt)}`)
})

test('solo la marca de StopFailure: límite sin nombre ni hora', () => {
  expect(espera({ ...base, marcaLimite: true }, AHORA)).toEqual({ texto: '◌ espera: límite', color: AMBAR })
})

test('segundo plano: trabajando con y sin +N; turno acabado con N > 0', () => {
  expect(espera({ ...base, trabajando: true }, AHORA)).toEqual({ texto: '● trabajando', color: CELESTE })
  expect(espera({ ...base, trabajando: true, segundoPlano: 3 }, AHORA).texto).toBe('● trabajando +3')
  expect(espera({ ...base, segundoPlano: 3 }, AHORA)).toEqual({ texto: '● espera: 2.º plano (3)', color: CELESTE })
})

test('lista, en verde, sin nada más', () => {
  expect(espera(base, AHORA)).toEqual({ texto: '✓ lista', color: VERDE })
  expect(espera({ ...base, status: 'idle' }, AHORA).texto).toBe('✓ lista')
})

test('prioridad: persona > límite > trabajando > 2.º plano > lista', () => {
  const todo: DatosEspera = { status: 'waiting', waitingFor: 'dialog open', marcaLimite: true, trabajando: true, segundoPlano: 2,
    limites: [{ kind: 'five_hour', percentUsed: 100 }] }
  expect(espera(todo, AHORA).texto).toBe('◌ espera: diálogo')
  expect(espera({ ...todo, status: 'busy' }, AHORA).texto).toBe('◌ espera: límite 5 h')
  expect(espera({ ...todo, status: 'busy', limites: [], marcaLimite: false }, AHORA).texto).toBe('● trabajando +2')
  expect(espera({ ...todo, status: 'busy', limites: [], marcaLimite: false, trabajando: false }, AHORA).texto).toBe('● espera: 2.º plano (2)')
})

// Integración: la Línea de estado.
function montar($: any, on: any) {
  mock.clock(on)
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  on('command.register', () => ({ value: { command: 'gvterm' } }))
  on('store.get', () => ({ value: 'es' }) as any)
  on('ui.invalidate', () => ({ value: undefined }) as any)
  on('ui.panes', () => ({ value: [] }) as any)
  on('agent.list', () => ({ value: [{ id: 'a', description: 'tarea', label: 'a', type: 'x', status: 'running', taskStatus: 'running',
    model: 'claude-sonnet-5-5', tokenCount: 1, startTime: 0 }] }) as any)
  on('process.run', (_: any, e: any) => ({ value: { exitCode: 0, stdout: JSON.stringify(e).includes('--show-toplevel') ? '/repo' : '', stderr: '' } }) as any)
  on('session.state', (_: any, e: any) => ({ status: e.status }) as any)
  on('classic.PermissionRequest', () => ({}) as any)
  on('classic.StopFailure', () => ({}) as any)
  on('turn.start', (_: any, e: any) => ({ text: e.text, turnId: e.turnId }) as any)
  on('turn.complete', () => ({ text: '' }) as any)
}
const linea = async ($: any, isWorking: boolean) => {
  const v = await $.ui.mount({ plugin: 'gvterm', component: 'StatusLine', surface: 'terminal', props: { isWorking } } as any)
  const textos = ((await v.findAll({ type: 'Text' })) as any[]).map(x => String(x.text ?? x.props.children))
  await v.unmount()
  return textos
}

test('Línea de estado: permiso de Bash tras session.state waiting; vuelve a «lista» al dejar de esperar', async ($, on) => {
  montar($, on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.turn.complete({ answer: '' } as any)
  await $.classic.PermissionRequest({ tool_name: 'Bash', tool_input: {} } as any)
  await $.session.state({ status: 'waiting', waitingFor: 'permission prompt' })
  const v = await $.ui.mount({ plugin: 'gvterm', component: 'StatusLine', surface: 'terminal', props: { isWorking: true } } as any)
  const e = (await v.find({ type: 'Text', text: /^◌ espera: permiso Bash$/ })) as any
  expect(e?.props.color).toBe(AMBAR)
  await v.unmount()
  await $.session.state({ status: 'busy' })
  const tras = await linea($, true)
  expect(tras).toContain('● trabajando +1')
  expect(tras).not.toContain('◌ espera: permiso Bash')
})

test('Línea de estado: un permiso de subagente no pisa la herramienta del principal', async ($, on) => {
  montar($, on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.classic.PermissionRequest({ tool_name: 'Bash', tool_input: {} } as any)
  await $.session.state({ status: 'waiting', waitingFor: 'permission prompt' })
  await $.classic.PermissionRequest({ tool_name: 'Edit', tool_input: {}, agent_id: 'x' } as any)
  expect(await linea($, true)).toContain('◌ espera: permiso Bash')
  // también si el de subagente llega antes de que la sesión pase a waiting
  await $.session.state({ status: 'busy' })
  await $.classic.PermissionRequest({ tool_name: 'Bash', tool_input: {} } as any)
  await $.classic.PermissionRequest({ tool_name: 'Edit', tool_input: {}, agent_id: 'x' } as any)
  await $.session.state({ status: 'waiting', waitingFor: 'permission prompt' })
  expect(await linea($, true)).toContain('◌ espera: permiso Bash')
})

test('Línea de estado: la herramienta se olvida al dejar de esperar', async ($, on) => {
  montar($, on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.classic.PermissionRequest({ tool_name: 'Bash', tool_input: {} } as any)
  await $.session.state({ status: 'waiting', waitingFor: 'permission prompt' })
  await $.session.state({ status: 'busy' })
  await $.session.state({ status: 'waiting', waitingFor: 'permission prompt' })
  const t = await linea($, true)
  expect(t).toContain('◌ espera: permiso')
  expect(t).not.toContain('◌ espera: permiso Bash')
})

test('Línea de estado: el 2.º plano ya no sale como «+N subagentes» junto al modelo', async ($, on) => {
  montar($, on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.turn.complete({ answer: '' } as any)
  const acabado = await linea($, false)
  expect(acabado).toContain('● espera: 2.º plano (1)')
  expect(acabado.join('')).not.toMatch(/subagente/)
  const enMarcha = await linea($, true)
  expect(enMarcha).toContain('● trabajando +1')
  expect(enMarcha.join('')).not.toMatch(/subagente/)
})

test('Línea de estado: StopFailure rate_limit marca el límite hasta que empieza un turno del bucle principal', async ($, on) => {
  montar($, on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.turn.complete({ answer: '' } as any)
  await $.classic.StopFailure({ error: 'rate_limit' } as any)
  expect(await linea($, false)).toContain('◌ espera: límite')
  // busy (p. ej. de un subagente) no la quita
  await $.session.state({ status: 'busy' })
  expect(await linea($, true)).toContain('◌ espera: límite')
  // el turno de un subagente tampoco
  await $.turn.start({ text: '', turnId: 't1', agentId: 'sub' } as any)
  expect(await linea($, true)).toContain('◌ espera: límite')
  // el del bucle principal sí, aunque la sesión ya estuviera busy
  await $.turn.start({ text: 'hola', turnId: 't2' } as any)
  expect(await linea($, true)).toContain('● trabajando +1')
})

test('Línea de estado: session.start reinicia la marca de límite', async ($, on) => {
  montar($, on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.classic.StopFailure({ error: 'rate_limit' } as any)
  expect(await linea($, false)).toContain('◌ espera: límite')
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  expect(await linea($, false)).toContain('● espera: 2.º plano (1)')
})
