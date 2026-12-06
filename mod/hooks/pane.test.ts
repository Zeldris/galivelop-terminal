import { expect, test, mock } from 'claude-code/testing'

const pane = (cols: number) => ({ plugin: 'gvterm', component: 'Pane', requestId: 'gvterm', surface: 'terminal',
  props: { title: 'x', isFocused: false, bodyColumns: cols, placement: 'inline', scroll: { offset: 0, bodyRows: 30 }, view: {} } }) as any

test('table: rows asked, states, effort, cost, narrow width, task mark and toasts', async ($, on) => {
  const asked: number[] = []
  const toasts: string[] = []
  let open = false
  let st = 'running'
  mock.clock(on)
  const agent = (id: string) => ({ id, description: 'tarea ' + id, label: id, type: 'gw-worker', status: id === 'b' ? st : 'running',
    model: 'claude-sonnet-5-5', effort: 'medium', tokenCount: 1000, startTime: 0, cost: { usd: 0.42 } })
  on('command.register', () => ({ value: { command: 'gvterm' } }))
  on('ui.open', (_, e: any) => { asked.push(e.rows); open = true; return { value: { isPlaced: true } } })
  on('ui.panes', () => ({ value: open ? [{ id: 'gvterm' }] : [] }) as any)
  on('ui.close', () => ({ value: undefined }) as any)
  on('ui.invalidate', () => ({ value: undefined }) as any)
  on('ui.toast', (_, e: any) => { toasts.push(JSON.stringify(e)); return { value: undefined } as any })
  on('agent.list', () => ({ value: [agent('a'), agent('b')] }) as any)
  on('process.run', (_, e: any) => {
    const c = JSON.stringify(e)
    const out = c.includes('gw/current-task') && c.includes('rev-parse') ? '.git/gw/current-task'
      : c.includes('"cat"') ? 'E126\n' : c.includes('--show-current') ? 'trabajo' : ''
    return { value: { exitCode: 0, stdout: out, stderr: '' } } as any
  })
  on('turn.complete', () => ({ text: '' }) as any)
  const turn = () => $.turn.complete({ answer: '' } as any)
  const has = async (cols: number, re: RegExp) => {
    const v = await $.ui.mount(pane(cols))
    const found = await v.find({ type: 'Text', text: re })
    await v.unmount()
    return !!found
  }
  await $.command.run({ command: 'gvterm', args: '' } as any)
  await turn()
  for (const re of [/tarea b/, /Sonnet 5\.5 · med/, /\$0\.42/, /● (trabaja|working)/, /E126/]) expect(await has(160, re)).toBe(true)
  await turn()
  expect(asked.at(-1)).toBe(10) // four columns of 6, separator, header, two agents
  expect(await has(80, /tarea b/)).toBe(true)
  expect(await has(80, /^●$/)).toBe(true) // narrow: only the icon
  for (const [status, re] of [['waiting', /◌ (espera|waiting)/], ['completed', /✓ (terminado|done)/], ['failed', /✗ (falló|failed)/]] as const) {
    st = status
    await turn()
    expect(await has(160, re)).toBe(true)
  }
  expect(toasts.length).toBe(1)
  expect(toasts[0]).toContain('tarea b')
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
    props: { title: 'x', isFocused: false, bodyColumns: 160, placement: 'inline', scroll: { offset: 0, bodyRows: 30 }, view: {} } } as any)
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
  expect(await v.find({ type: 'Text', text: /^MÁQUINA$/ })).toBeTruthy()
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
