import { expect, test, mock } from 'claude-code/testing'

const pane = { plugin: 'gvterm', component: 'Pane', requestId: 'gvterm', surface: 'terminal',
  props: { title: 'x', isFocused: false, bodyColumns: 160, placement: 'inline', scroll: { offset: 0, bodyRows: 30 }, view: {} } } as any
const statusLine = { plugin: 'gvterm', component: 'StatusLine', surface: 'terminal', props: { isWorking: false } } as any
const tool = (name: string, isErrored: boolean) => ({ plugin: 'gvterm', component: 'ToolUse', surface: 'terminal',
  props: { tool: name, input: {}, isRunning: false, isErrored, isInterrupted: false } }) as any

// A session with a repo, one running subagent and unpushed commits; `theme` is what /config holds.
function session(on: any, theme: unknown) {
  mock.clock(on)
  on('command.register', () => ({ value: { command: 'gvterm' } }))
  on('store.get', () => ({ value: 'es' }))
  on('config.list', () => ({ value: theme === undefined ? [] : [{ key: 'theme', value: theme }] }))
  on('config.set', (_: any, e: any) => e.value === 'forbidden' ? { deny: 'no' } : { value: e.value })
  on('ui.invalidate', () => ({ value: undefined }))
  on('ui.panes', () => ({ value: [] }))
  on('agent.list', () => ({ value: [{ id: 'a', description: 'tarea a', label: 'a', type: 'gw-worker', status: 'running',
    model: 'claude-sonnet-5-5', tokenCount: 1000, startTime: 0 }] }))
  on('process.run', (_: any, e: any) => {
    const c = JSON.stringify(e)
    const out = c.includes('rev-list') ? '2' : c.includes('--show-toplevel') ? '/repo' : c.includes('--show-current') ? 'trabajo' : ''
    return { value: { exitCode: 0, stdout: out, stderr: '' } }
  })
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  on('turn.complete', () => ({ text: '' }))
}

async function start($: any) {
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.turn.complete({ answer: '' })
}

// The colour of the first Text that matches, in the pane or the status line.
async function colour($: any, where: any, text: RegExp) {
  const v = await $.ui.mount(where)
  const found = await v.find({ type: 'Text', text }) as any
  await v.unmount()
  return found?.props.color
}

const DARK = { verde: '#3fb27f', celeste: '#1aa6df', ambar: '#e0a526', acento: '#8f82ee', tinta: '#e6eef3', alga: '#8fb09e' }
const LIGHT = { verde: '#2e7d57', celeste: '#0072a8', ambar: '#8a5a00', acento: '#5341c9', tinta: '#13212b', alga: '#5d7a6a' }

async function expectPalette($: any, p: typeof DARK) {
  expect(await colour($, pane, /^SESIÓN$/)).toBe(p.acento)
  expect(await colour($, pane, /^Sonnet 5\.5$/)).toBe(p.acento)
  expect(await colour($, pane, /^Proyecto$/)).toBe(p.alga)
  expect(await colour($, pane, /^repo$/)).toBe(p.tinta)
  expect(await colour($, pane, /^● 1 en marcha$/)).toBe(p.celeste)
  expect(await colour($, pane, /◌ ↑2 sin subir/)).toBe(p.ambar)
  expect(await colour($, statusLine, /^✓ lista$/)).toBe(p.verde)
  expect(await colour($, statusLine, /● \+1 subagente/)).toBe(p.celeste)
  expect(await colour($, statusLine, /◆ repo/)).toBe(p.acento)
}

test('palette dark: any theme not starting with light, also auto', async ($, on) => {
  session(on, 'auto')
  await start($)
  await expectPalette($, DARK)
})

test('palette light: a theme row starting with light', async ($, on) => {
  session(on, 'light-daltonized')
  await start($)
  await expectPalette($, LIGHT)
})

test('palette change: config.set of the theme is re-read, a denied one is not', async ($, on) => {
  session(on, 'dark')
  await start($)
  await expectPalette($, DARK)
  await $.config.set({ key: 'theme', value: 'light' })
  await expectPalette($, LIGHT)
  await $.config.set({ key: 'theme', value: 'forbidden' })
  await expectPalette($, LIGHT)
  await $.config.set({ key: 'theme', value: 'dark-ansi' })
  await expectPalette($, DARK)
})

test('tool labels: all alga and bold, an errored one magenta with a cross, same width', async ($, on) => {
  session(on, undefined)
  on('ui.render', { component: 'ToolUse' }, ($: any, e: any) => {
    const { Text } = $.ui.resolve(e)
    return Text({ children: 'row' })
  })
  await start($)
  const label = async (name: string, isErrored: boolean) => {
    const v = await $.ui.mount(tool(name, isErrored))
    const found = await v.find({ type: 'Text', text: /^(LEE|SHELL|AGENTE)/ }) as any
    await v.unmount()
    return { text: String(found?.text ?? found?.props.children), color: found?.props.color, bold: found?.props.bold }
  }
  const read = await label('Read', false)
  const shell = await label('Bash', false)
  const bad = await label('Agent', true)
  for (const x of [read, shell]) expect([x.color, x.bold]).toEqual([DARK.alga, true])
  expect([bad.color, bad.bold]).toEqual(['#e0559a', true])
  expect(bad.text).toBe('AGENTE ✗ ')
  expect(read.text).toBe('LEE      ')
  expect(shell.text).toBe('SHELL    ')
})
