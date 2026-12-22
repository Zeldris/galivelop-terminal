import { expect, mock } from 'claude-code/testing'
import { test } from './plazo'
import { encajeCron, cuandoSalta, desfaseCron, type ZonaCron } from './register'

// T10: la Tabla de trabajo en segundo plano (shell, monitor, workflow, tarea programada y
// avisos de fin) además de los subagentes. Las pruebas miran el texto que sale en el Panel.

const T0 = 1_000_000
const MIN = 60_000
const PASOS = ['claude plugin validate .', 'claude plugin test mod', 'bash installer/cargo.sh fmt --all --check', 'bash installer/cargo.sh clippy -q --workspace --all-targets -- -D warnings']

const pane = (cols = 160) => ({ plugin: 'gvterm', component: 'Pane', requestId: 'gvterm', surface: 'terminal',
  props: { title: 'x', isFocused: false, bodyColumns: cols, placement: 'full', scroll: { offset: 0, bodyRows: 60 }, view: {} } }) as any

const aviso = (id: string, status: string, summary: string) =>
  `<task-notification>\n<task-id>${id}</task-id>\n<tool-use-id>toolu_1</tool-use-id>\n<output-file>/tmp/x.output</output-file>\n`
  + `<status>${status}</status>\n<summary>${summary}</summary>\n</task-notification>`

// Prepara el motor de pruebas: `salidas` dice qué devuelve cada herramienta.
function montar($: any, on: any, salidas: Record<string, any> = {}, agentes: any[] = []) {
  const reloj = mock.clock(on, { now: T0 })
  const asked: number[] = []
  const toasts: any[] = []
  let open = false
  on('command.register', () => ({ value: { command: 'gvterm' } }))
  on('store.get', () => ({ value: lectura.idioma }) as any)
  on('ui.open', (_: any, e: any) => { asked.push(e.rows); open = true; return { value: { isPlaced: true } } })
  on('ui.panes', () => ({ value: open ? [{ id: 'gvterm' }] : [] }) as any)
  on('ui.close', () => ({ value: undefined }) as any)
  on('ui.invalidate', () => { llamadas.invalidar++; return { value: undefined } as any })
  on('ui.toast', (_: any, e: any) => { toasts.push(e); return { value: undefined } as any })
  const llamadas = { agentes: 0, procesos: 0, invalidar: 0 }
  const lectura = { salida: '', check: '', du: '', duFalla: false, duLlamadas: 0, raices: {} as Record<string, string>, raizLlamadas: 0, raizCodigo: null as number | 'lanza' | null, checkEspera: null as Promise<void> | null, base: '', diffLanza: false, duEspera: null as Promise<void> | null, gwTexto: null as string | null, gw: false, idioma: 'es' }
  const lista = { falla: false }
  on('agent.list', () => {
    llamadas.agentes++
    if (lista.falla) throw new Error('sin lista')
    return { value: agentes } as any
  })
  on('process.run', (_: any, e: any) => {
    const mio = e.argv[0] === 'sh' && String(e.argv[2]).includes('/proc/uptime') // la lectura de procesos
    if (e.argv[0] === 'sh' && String(e.argv[2]).includes('check.lock') && lectura.checkEspera) return lectura.checkEspera.then(() => ({ value: { exitCode: 0, stdout: lectura.check, stderr: '' } }) as any)
    if (e.argv[0] === 'sh' && String(e.argv[2]).includes('check.lock')) return { value: { exitCode: 0, stdout: lectura.check, stderr: '' } } as any
    if (e.argv[0] === 'sh' && String(e.argv[2]).includes('du -sk')) {
      lectura.duLlamadas++
      const salida = lectura.du // lo que decía al lanzarse
      if (lectura.duEspera) return lectura.duEspera.then(() => ({ value: { exitCode: 0, stdout: salida, stderr: '' } }) as any)
      return { value: { exitCode: lectura.duFalla ? 1 : 0, stdout: lectura.duFalla ? '' : lectura.du, stderr: '' } } as any
    }
    if (e.argv[0] === 'git' && e.argv[1] === '-C') { // la raíz de git del cwd de un hijo del check
      lectura.raizLlamadas++
      if (lectura.raizCodigo === 'lanza') { lectura.raizCodigo = null; throw new Error('tope vencido') }
      if (lectura.raizCodigo !== null) { const c = lectura.raizCodigo; lectura.raizCodigo = null; return { value: { exitCode: c, stdout: '', stderr: '' } } as any }
      const raiz = lectura.raices[e.argv[2]] ?? '/r'
      return { value: { exitCode: raiz ? 0 : 128, stdout: raiz ? raiz + '\n' : '', stderr: '' } } as any
    }
    if (lectura.base && e.argv[0] === 'git' && e.argv[1] === 'log' && String(e.argv[3]).includes('%H')) return { value: { exitCode: 0, stdout: lectura.base + '\n', stderr: '' } } as any
    if (lectura.diffLanza && e.argv[0] === 'git' && e.argv[1] === 'diff') throw new Error('numstat pasado de tiempo')
    if (e.argv[0] === 'git' && e.argv[1] === 'rev-parse' && e.argv[2] === '--show-toplevel') return { value: { exitCode: 0, stdout: '/r\n', stderr: '' } } as any
    if (mio) llamadas.procesos++
    return { value: { exitCode: 0, stdout: mio ? lectura.salida : '', stderr: '' } } as any
  })
  on('fs.read', (_: any, e: any) => {
    if (lectura.gwTexto !== null && e.path === '/r/.claude/gw.json') return { value: lectura.gwTexto } as any
    if (lectura.gw && e.path === '/r/.claude/gw.json') return { value: JSON.stringify({ check: PASOS }) } as any
    throw new Error('sin archivo')
  })
  on('turn.complete', () => ({ text: '' }) as any)
  on('tool.call', (_: any, e: any) => ({ result: salidas[e.tool] ?? {} }) as any)
  on('prompt.submit', (_: any, e: any) => ({ text: e.text }) as any)
  on('session.receive', () => ({ consumed: 'no' }) as any)
  const turno = (extra: any = {}) => $.turn.complete({ answer: '', ...extra } as any)
  const texto = async (cols: number, re: RegExp) => {
    const v = await $.ui.mount(pane(cols))
    const found: any = await v.find({ type: 'Text', text: re })
    await v.unmount()
    return found
  }
  const abrir = () => $.command.run({ command: 'gvterm', args: '' } as any)
  const fin = (text: string) => $.prompt.submit({ text, origin: { kind: 'task-notification' } } as any)
  return { reloj, asked, toasts, llamadas, lectura, lista, turno, texto, abrir, fin }
}

test('un shell en segundo plano sale con su descripción, tipo, estado y celdas vacías', async ($, on) => {
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1' } })
  await $.tool.call({ tool: 'Bash', command: 'sleep 99', description: 'Espera larga', run_in_background: true } as any)
  await m.turno()
  expect(await m.texto(160, /^Espera larga$/)).toBeTruthy()
  expect(await m.texto(160, /^shell$/)).toBeTruthy()
  expect((await m.texto(160, /^● trabaja$/))?.props.color).toBe('#1aa6df')
  expect(await m.texto(160, /^SEGUNDO PLANO$/)).toBeTruthy()
  expect(await m.texto(160, /SUBAGENTES/)).toBeFalsy()
  // Modelo, tokens y coste de lo que no es un subagente: vacíos.
  expect(await m.texto(160, /\$\d|^\d+k$/)).toBeFalsy()
})

test('un shell sin descripción usa el comando', async ($, on) => {
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1' } })
  await $.tool.call({ tool: 'Bash', command: 'npm test' } as any)
  await m.turno()
  expect(await m.texto(160, /^npm test$/)).toBeTruthy()
})

test('un Bash sin backgroundTaskId no da fila', async ($, on) => {
  const salidas: Record<string, any> = { Bash: { stdout: 'hola' } }
  const m = montar($, on, salidas)
  await $.tool.call({ tool: 'Bash', command: 'ls' } as any)
  await m.turno()
  expect(await m.texto(160, /SEGUNDO PLANO/)).toBeFalsy()
  // El mismo motor sí da fila al que lo trae: la de arriba no sale porque no lo traía.
  salidas.Bash = { backgroundTaskId: 'b1' }
  await $.tool.call({ tool: 'Bash', command: 'sleep 9', description: 'Dos' } as any)
  await m.turno()
  expect(await m.texto(160, /^Dos$/)).toBeTruthy()
  expect(await m.texto(160, /^ls$/)).toBeFalsy()
})

test('monitor y workflow: alta con su tipo y su descripción', async ($, on) => {
  const m = montar($, on, {
    Monitor: { taskId: 'm1' },
    Workflow: { taskId: 'w1', workflowName: 'revision-profunda', summary: 'otro texto' },
  })
  await $.tool.call({ tool: 'Monitor', command: 'tail -f x', description: 'Vigila el log' } as any)
  await $.tool.call({ tool: 'Workflow', workflow: 'r' } as any)
  await m.turno()
  expect(await m.texto(160, /^Vigila el log$/)).toBeTruthy()
  expect(await m.texto(160, /^monitor$/)).toBeTruthy()
  expect(await m.texto(160, /^revision-profunda$/)).toBeTruthy()
  expect(await m.texto(160, /^workflow$/)).toBeTruthy()
})

test('workflow sin nombre usa el resumen', async ($, on) => {
  const m = montar($, on, { Workflow: { taskId: 'w1', summary: 'Revisa el diff' } })
  await $.tool.call({ tool: 'Workflow', workflow: 'r' } as any)
  await m.turno()
  expect(await m.texto(160, /^Revisa el diff$/)).toBeTruthy()
})

test('aviso de fin: terminado, falló y detenido, con su aviso y su tiempo', async ($, on) => {
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1' }, Monitor: { taskId: 'm1' }, Workflow: { taskId: 'w1', workflowName: 'flujo' } })
  await $.tool.call({ tool: 'Bash', command: 'a', description: 'Uno' } as any)
  await $.tool.call({ tool: 'Monitor', command: 'b', description: 'Dos' } as any)
  await $.tool.call({ tool: 'Workflow', workflow: 'c' } as any)
  await m.reloj.advance(90_000)
  await m.fin(aviso('b1', 'completed', 'Background command "a" completed (exit code 0)'))
  await m.fin(aviso('m1', 'failed', 'Monitor failed'))
  await m.fin(aviso('w1', 'stopped', 'Workflow stopped'))
  await m.turno()
  expect(await m.texto(160, /^✓ terminado$/)).toBeTruthy()
  expect((await m.texto(160, /^✗ falló$/))?.props.color).toBe('#e0559a')
  expect(await m.texto(160, /^✗ detenido$/)).toBeTruthy()
  expect(await m.texto(160, /^1m30$/)).toBeTruthy()
  const por = (re: RegExp) => m.toasts.find(t => re.test(t.text ?? JSON.stringify(t)))
  expect(por(/Uno/)).toBeTruthy()
  expect(por(/Uno/).timeoutMs).toBe(6000)
  expect(por(/Dos/).timeoutMs).toBe(15000)
  expect(por(/flujo/).timeoutMs).toBe(15000)
  expect(m.toasts.length).toBe(3)
  // Un segundo turno no repite el aviso.
  await m.turno()
  expect(m.toasts.length).toBe(3)
})

test('el estado killed del aviso es detenido', async ($, on) => {
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1' } })
  await $.tool.call({ tool: 'Bash', command: 'a', description: 'Uno' } as any)
  await m.fin(aviso('b1', 'killed', 'Background command "a" was stopped'))
  await m.turno()
  expect(await m.texto(160, /^✗ detenido$/)).toBeTruthy()
})

test('un aviso por session.receive (relevo o disparador) no cambia la tabla', async ($, on) => {
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1' } })
  await $.tool.call({ tool: 'Bash', command: 'a', description: 'Uno' } as any)
  await $.session.receive({ origin: { kind: 'task-notification' }, text: aviso('b1', 'completed', 'ok') } as any)
  await m.turno()
  expect(await m.texto(160, /^● trabaja$/)).toBeTruthy()
  expect(await m.texto(160, /^✓ terminado$/)).toBeFalsy()
})

test('un texto que no es aviso de fin no cambia nada', async ($, on) => {
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1' } })
  await $.tool.call({ tool: 'Bash', command: 'a', description: 'Uno' } as any)
  await $.prompt.submit({ text: aviso('b1', 'completed', 'ok'), origin: { kind: 'bridge' } } as any)
  await m.turno()
  expect(await m.texto(160, /^● trabaja$/)).toBeTruthy()
  expect(await m.texto(160, /^✓ terminado$/)).toBeFalsy()
})

test('el hook devuelve el evento sin cambiarlo', async ($, on) => {
  const m = montar($, on)
  const texto = aviso('x', 'completed', 'ok')
  const r: any = await $.prompt.submit({ text: texto, origin: { kind: 'task-notification' } } as any)
  expect(r.text).toBe(texto)
  await m.turno()
  // Y el aviso sí se leyó: sale su fila.
  expect(await m.texto(160, /^desconocido$/)).toBeTruthy()
})

test('un aviso con un id que el registro no tiene sale como desconocido, con el resumen', async ($, on) => {
  const m = montar($, on)
  await m.fin(aviso('zz9', 'completed', 'Background command "make" completed (exit code 0)'))
  await m.turno()
  expect(await m.texto(160, /^Background command "make" completed/)).toBeTruthy()
  expect(await m.texto(160, /^desconocido$/)).toBeTruthy()
  expect(await m.texto(160, /^✓ terminado$/)).toBeTruthy()
})

test('H10: un shell cortado al reanudar (completed con exit code -1) sale «✗ falló», y la fila desconocida con tiempo «—»', async ($, on) => {
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1' } })
  await $.tool.call({ tool: 'Bash', command: 'a', description: 'Uno' } as any)
  await m.reloj.advance(90_000)
  const leer = async () => {
    const v = await $.ui.mount(pane(160))
    const t = ((await v.findAll({ type: 'Text' })) as any[]).map(x => String(x.text ?? x.props.children))
    await v.unmount()
    return t
  }
  await m.fin(aviso('b1', 'completed', 'Background command "a" completed (exit code 2)'))
  await m.turno()
  const antes = (await leer()).filter(x => x === '—').length
  await m.fin(aviso('zz9', 'completed', 'Background command "make" completed (exit code -1)'))
  await m.turno()
  const textos = await leer()
  expect(textos.filter(x => x === '✗ falló').length).toBe(2)
  expect(textos.includes('✓ terminado')).toBe(false)
  expect(textos.includes('1m30')).toBe(true)
  // La fila desconocida suma un «—» (su tiempo) y no un «0s».
  expect(textos.filter(x => x === '—').length).toBe(antes + 1)
  expect(textos.includes('0s')).toBe(false)
})

test('la descripción de 80 se corta sin partir un emoji', async ($, on) => {
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1' } })
  await $.tool.call({ tool: 'Bash', command: 'a', description: 'x'.repeat(79) + '🚀 más', run_in_background: true } as any)
  await m.turno()
  expect(await m.texto(400, new RegExp('^' + 'x'.repeat(79) + '🚀$', 'u'))).toBeTruthy()
})

test('el código de salida es el del final del resumen, no uno de la descripción del shell', async ($, on) => {
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1' } })
  await $.tool.call({ tool: 'Bash', command: "grep 'exit code 1' log", description: 'Busca' } as any)
  await m.fin(aviso('b1', 'completed', `Background command "grep 'exit code 1' log" completed (exit code 0)`))
  await m.turno()
  expect(await m.texto(160, /^✓ terminado$/)).toBeTruthy()
  expect(await m.texto(160, /^✗ falló$/)).toBeFalsy()
})

test('el aviso de un subagente de la lista no toca el registro', async ($, on) => {
  const ag = { id: 'a1', description: 'sub', label: 'a1', type: 'gw-worker', status: 'completed', model: 'x', tokenCount: 0, startTime: 0 }
  const m = montar($, on, {}, [ag])
  await m.fin(aviso('a1', 'completed', 'Agent "sub" completed'))
  await m.turno()
  expect(await m.texto(160, /desconocido/)).toBeFalsy()
})

test('un trabajo sin aviso sigue trabajando, aunque pase el tiempo', async ($, on) => {
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1' } })
  await $.tool.call({ tool: 'Bash', command: 'a', description: 'Uno' } as any)
  await m.reloj.advance(30 * MIN)
  await m.turno()
  expect(await m.texto(160, /^● trabaja$/)).toBeTruthy()
  expect(await m.texto(160, /^30m00$/)).toBeTruthy()
})

test('los terminados siguen 30 s: a los 29 se ven y a los 30 se quitan', async ($, on) => {
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1' } })
  await $.tool.call({ tool: 'Bash', command: 'a', description: 'Uno' } as any)
  await m.fin(aviso('b1', 'completed', 'ok'))
  await m.reloj.advance(29_000)
  await m.turno()
  expect(await m.texto(160, /^Uno$/)).toBeTruthy()
  await m.reloj.advance(1_000)
  await m.turno()
  expect(await m.texto(160, /^Uno$/)).toBeFalsy()
})

test('el panel encoge al quitarse la fila terminada, sin esperar al reloj de 10 s', async ($, on) => {
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1' } })
  await m.abrir()
  await $.tool.call({ tool: 'Bash', command: 'a', description: 'Uno' } as any)
  await m.fin(aviso('b1', 'completed', 'ok'))
  await m.turno()
  const con = m.asked.at(-1)!
  // Sin ningún turno ni aviso más: lo quita solo el refresco de los 30 s.
  await m.reloj.advance(30_100)
  expect(m.asked.at(-1)!).toBeLessThan(con)
})

test('TaskStop deja el trabajo detenido', async ($, on) => {
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1' }, TaskStop: { task_id: 'b1' } })
  await $.tool.call({ tool: 'Bash', command: 'a', description: 'Uno' } as any)
  await $.tool.call({ tool: 'TaskStop', task_id: 'b1' } as any)
  await m.turno()
  expect(await m.texto(160, /^✗ detenido$/)).toBeTruthy()
})

test('backgroundEndsWithFinalResponse: el motor lo corta con el turno de su subagente (detenido), no con el de la sesión', async ($, on) => {
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1', backgroundEndsWithFinalResponse: true } })
  await $.tool.call({ tool: 'Bash', command: 'a', description: 'Uno', agentId: 'ag7' } as any)
  await m.turno()
  expect(await m.texto(160, /^● trabaja$/)).toBeTruthy()
  await m.turno({ agentId: 'otro' })
  expect(await m.texto(160, /^● trabaja$/)).toBeTruthy()
  await m.turno({ agentId: 'ag7' })
  expect(await m.texto(160, /^✗ detenido$/)).toBeTruthy()
  expect(await m.texto(160, /^✓ terminado$/)).toBeFalsy()
})

test('el trabajo de un subagente lleva «↳ » delante', async ($, on) => {
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1' }, Monitor: { taskId: 'm1' } })
  await $.tool.call({ tool: 'Bash', command: 'a', description: 'Del agente', agentId: 'ag7' } as any)
  await $.tool.call({ tool: 'Monitor', command: 'b', description: 'De la sesión' } as any)
  await m.turno()
  expect(await m.texto(160, /^↳ Del agente$/)).toBeTruthy()
  expect(await m.texto(160, /^De la sesión$/)).toBeTruthy()
})

test('CronCreate: programada en ámbar, «en 12m», y sin aviso al pasar su hora', async ($, on) => {
  const m = montar($, on, { CronCreate: { id: 'c1', recurring: false, nextFireAt: T0 + 12 * MIN, humanSchedule: 'x' } })
  await $.tool.call({ tool: 'CronCreate', cron: '* * * * *', prompt: 'Revisa el CI de la rama y avisa si falla' } as any)
  await m.turno()
  expect(await m.texto(160, /^Revisa el CI de la rama/)).toBeTruthy()
  expect(await m.texto(160, /^programada$/)).toBeTruthy()
  expect((await m.texto(160, /^◌ programada$/))?.props.color).toBe('#e0a526')
  expect(await m.texto(160, /^en 12m$/)).toBeTruthy()
  await m.reloj.advance(13 * MIN)
  await m.turno()
  expect(await m.texto(160, /Revisa el CI/)).toBeFalsy()
  expect(m.toasts.length).toBe(0)
})

test('una programada que se repite lleva «↻» y sigue pasada su hora, hasta CronDelete', async ($, on) => {
  const m = montar($, on, {
    CronCreate: { id: 'c1', recurring: true, nextFireAt: T0 + 5 * MIN },
    CronDelete: { id: 'c1' },
  })
  await $.tool.call({ tool: 'CronCreate', cron: '*/5 * * * *', prompt: 'Mira el despliegue' } as any)
  await m.turno()
  expect(await m.texto(160, /^↻ en 5m$/)).toBeTruthy()
  await m.reloj.advance(10 * MIN)
  await m.turno()
  expect(await m.texto(160, /^Mira el despliegue$/)).toBeTruthy()
  expect(await m.texto(160, /^↻ en \dm$/)).toBeTruthy() // T66: pasa a su siguiente salto, ya no queda sin hora
  await $.tool.call({ tool: 'CronDelete', id: 'c1' } as any)
  await m.turno()
  expect(await m.texto(160, /Mira el despliegue/)).toBeFalsy()
  expect(m.toasts.length).toBe(0)
})

test('ScheduleWakeup: programada de un salto con la razón; stopped las quita', async ($, on) => {
  const salidas: Record<string, any> = { ScheduleWakeup: { scheduledFor: T0 + 20 * MIN } }
  const m = montar($, on, salidas)
  await $.tool.call({ tool: 'ScheduleWakeup', delaySeconds: 1200, reason: 'Volver a mirar el CI', prompt: 'x' } as any)
  await m.turno()
  expect(await m.texto(160, /^Volver a mirar el CI$/)).toBeTruthy()
  expect(await m.texto(160, /^en 20m$/)).toBeTruthy()
  salidas.ScheduleWakeup = { scheduledFor: 0, stopped: true }
  await $.tool.call({ tool: 'ScheduleWakeup', delaySeconds: 0, reason: 'x', prompt: 'x' } as any)
  await m.turno()
  expect(await m.texto(160, /Volver a mirar el CI/)).toBeFalsy()
})

test('el Panel pide las filas de la tabla entera: subagentes y registro', async ($, on) => {
  const ag = { id: 'a1', description: 'sub', label: 'a1', type: 'gw-worker', status: 'running', model: 'claude-sonnet-5-5',
    tokenCount: 0, startTime: 0 }
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1' }, Monitor: { taskId: 'm1' } }, [ag])
  await m.abrir()
  await m.turno()
  expect(m.asked.at(-1)).toBe(10) // botones de Vista, columnas 6, separador, cabecera y el subagente
  await $.tool.call({ tool: 'Bash', command: 'a', description: 'Uno' } as any)
  await $.tool.call({ tool: 'Monitor', command: 'b', description: 'Dos' } as any)
  await m.turno()
  expect(m.asked.at(-1)).toBe(12)
})

test('en inglés, la programada dice «in 1h05» y «scheduled»', async ($, on) => {
  const m = montar($, on, { CronCreate: { id: 'c1', recurring: false, nextFireAt: T0 + 65 * MIN } })
  on('store.set', () => ({ value: undefined }) as any)
  await $.command.run({ command: 'gvterm-lang', args: 'en' } as any)
  await $.tool.call({ tool: 'CronCreate', cron: '* * * * *', prompt: 'Check CI' } as any)
  await m.turno()
  expect(await m.texto(160, /^in 1h05$/)).toBeTruthy()
  expect(await m.texto(160, /^◌ scheduled$/)).toBeTruthy()
  expect(await m.texto(160, /^BACKGROUND$/)).toBeTruthy()
})

test('un aviso tardío de un trabajo ya oculto no crea otra fila ni otro aviso', async ($, on) => {
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1' }, TaskStop: { task_id: 'b1' } })
  await $.tool.call({ tool: 'Bash', command: 'a', description: 'Uno' } as any)
  await $.tool.call({ tool: 'TaskStop', task_id: 'b1' } as any)
  await m.turno()
  expect(m.toasts.length).toBe(1)
  await m.reloj.advance(3 * MIN)
  await m.turno()
  expect(await m.texto(160, /^Uno$/)).toBeFalsy()
  await m.fin(aviso('b1', 'killed', 'Background command "a" was stopped'))
  await m.turno()
  expect(await m.texto(160, /desconocido|was stopped/)).toBeFalsy()
  expect(await m.texto(160, /SEGUNDO PLANO/)).toBeFalsy()
  expect(m.toasts.length).toBe(1)
})

test('el aviso de un subagente visto que ya no sale en la lista no crea «desconocido»', async ($, on) => {
  const ag = { id: 'a1', description: 'sub', label: 'a1', type: 'gw-worker', status: 'running', model: 'x', tokenCount: 0, startTime: 0 }
  const agentes = [ag]
  const m = montar($, on, {}, agentes)
  await m.turno()
  agentes.length = 0
  await m.reloj.advance(5 * MIN)
  await m.fin(aviso('a1', 'completed', 'Agent "sub" completed'))
  await m.turno()
  expect(await m.texto(160, /desconocido/)).toBeFalsy()
})

test('si agent.list lanza, un aviso de un id sin fila no crea «desconocido»', async ($, on) => {
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1' } })
  await $.tool.call({ tool: 'Bash', command: 'a', description: 'Uno' } as any)
  m.lista.falla = true
  await m.fin(aviso('zz9', 'completed', 'Algo'))
  // Con la lista caída, el aviso de una fila del registro sí la cierra.
  await m.fin(aviso('b1', 'completed', 'ok'))
  m.lista.falla = false
  await m.turno()
  expect(await m.texto(160, /desconocido/)).toBeFalsy()
  expect(await m.texto(160, /^Algo$/)).toBeFalsy()
  expect(await m.texto(160, /^✓ terminado$/)).toBeTruthy()
})

test('un Bash sin backgroundTaskId no refresca; con backgroundTaskId sí', async ($, on) => {
  const salidas: Record<string, any> = { Bash: { stdout: 'hola' } }
  const m = montar($, on, salidas)
  await $.tool.call({ tool: 'Bash', command: 'ls' } as any)
  await m.reloj.advance(1)
  expect(m.llamadas.agentes).toBe(0)
  expect(m.llamadas.procesos).toBe(0)
  salidas.Bash = { backgroundTaskId: 'b1' }
  await $.tool.call({ tool: 'Bash', command: 'sleep 9' } as any)
  await m.reloj.advance(1)
  expect(m.llamadas.agentes).toBeGreaterThan(0)
})

test('un envío con varios avisos los aplica todos', async ($, on) => {
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1' }, Monitor: { taskId: 'b2' } })
  await $.tool.call({ tool: 'Bash', command: 'a', description: 'Uno' } as any)
  await $.tool.call({ tool: 'Monitor', command: 'b', description: 'Dos' } as any)
  await m.fin(aviso('b1', 'completed', 'ok') + '\n' + aviso('b2', 'failed', 'mal'))
  await m.turno()
  expect(await m.texto(160, /^✓ terminado$/)).toBeTruthy()
  expect(await m.texto(160, /^✗ falló$/)).toBeTruthy()
  expect(await m.texto(160, /^● trabaja$/)).toBeFalsy()
})

test('Tiempo y Estado caben «↻ en 1h05», «↻ in 1h05» y «◌ programada», y la fila cabe en el ancho', async ($, on) => {
  const m = montar($, on, { CronCreate: { id: 'c1', recurring: true, nextFireAt: T0 + 65 * MIN } })
  on('store.set', () => ({ value: undefined }) as any)
  await $.tool.call({ tool: 'CronCreate', cron: '* * * * *', prompt: 'Revisa' } as any)
  await m.turno()
  const COL = ['desc', 'tipo', 'modelo', 'tokens', 'estado', 'tiempo', 'coste']
  const medir = async (cols: number) => {
    const v = await $.ui.mount(pane(cols))
    const caja = async (k: string) => ((await v.find({ key: k } as any)) as any)?.props.width as number ?? 0
    const anchos = await Promise.all(COL.map(caja))
    const suma = anchos.reduce((a, b) => a + b, 0) + 2 * (anchos.filter(x => x > 0).length - 1) // 2 espacios entre columnas
    const out = { tiempo: await caja('tiempo'), estado: await caja('estado'), suma }
    await v.unmount()
    return out
  }
  for (const cols of [160, 96, 80]) {
    const w = await medir(cols)
    expect(w.tiempo).toBeGreaterThanOrEqual('↻ en 1h05'.length)
    expect(w.suma).toBeLessThanOrEqual(cols - 2)
    if (cols >= 96) expect(w.estado).toBeGreaterThanOrEqual('◌ programada'.length)
  }
  await $.command.run({ command: 'gvterm-lang', args: 'en' } as any)
  await m.turno()
  expect((await medir(160)).tiempo).toBeGreaterThanOrEqual('↻ in 1h05'.length)
  expect((await medir(80)).tiempo).toBeGreaterThanOrEqual('↻ in 1h05'.length)
})

test('Tipo se ajusta a su texto más largo y la descripción se queda con el resto', async ($, on) => {
  const m = montar($, on, { CronCreate: { id: 'c1', recurring: false, nextFireAt: T0 + 12 * MIN } })
  await $.tool.call({ tool: 'CronCreate', cron: '* * * * *', prompt: 'Revisa' } as any)
  await m.turno()
  const v = await $.ui.mount(pane(160))
  const caja = async (k: string) => ((await v.find({ key: k } as any)) as any)?.props.width as number ?? 0
  // «programada» (10) es lo más largo de la columna: 10 y nada más, ni un cuarto del ancho ni hueco propio.
  expect(await caja('tipo')).toBe('programada'.length)
  const otras = await Promise.all(['tipo', 'modelo', 'tokens', 'estado', 'tiempo', 'coste'].map(caja))
  const resto = otras.reduce((a, b) => a + b, 0) + 2 * otras.filter(x => x > 0).length
  expect(await caja('desc')).toBe(160 - 2 - resto)
  await v.unmount()
})

// ── Estado real: taskStatus, background_tasks de classic.Stop / SubagentStop ──

const agente = (extra: any = {}) => ({ id: 'a1', description: 'sub', label: 'a1', type: 'gw-worker', status: 'running',
  taskStatus: 'running', model: 'claude-sonnet-5-5', tokenCount: 0, startTime: 0, ...extra })
const enVuelo = (...ids: string[]) => ids.map(id => ({ id, type: 'shell', status: 'running', description: id }))
const parada = ($: any, on: any, extra: any = {}) => {
  on('classic.Stop', () => ({}) as any)
  on('classic.SubagentStop', () => ({}) as any)
  return { stop: (e: any = {}) => $.classic.Stop({ stop_hook_active: false, ...extra, ...e }),
    subStop: (e: any) => $.classic.SubagentStop({ stop_hook_active: false, agent_transcript_path: '', agent_type: 'x', ...e }) }
}

test('un subagente con status running y taskStatus completed sale terminado, no «trabaja»', async ($, on) => {
  const ag = agente()
  const m = montar($, on, {}, [ag])
  await m.turno()
  expect(await m.texto(160, /^● trabaja$/)).toBeTruthy()
  // Acaba, pero status sigue en running: la verdad es taskStatus.
  ag.taskStatus = 'completed'
  await m.turno()
  expect(await m.texto(160, /^✓ terminado$/)).toBeTruthy()
  expect(await m.texto(160, /^● trabaja$/)).toBeFalsy()
  // Terminado: avisa una vez y no cuenta como activo.
  expect(m.toasts.length).toBe(1)
})

test('un subagente waiting con taskStatus completed también ha terminado; con taskStatus running sigue', async ($, on) => {
  const ag = [agente({ id: 'a1', status: 'waiting' }), agente({ id: 'a2', description: 'otro', status: 'waiting' })]
  const m = montar($, on, {}, ag)
  await m.turno()
  ag[0].taskStatus = 'completed'
  await m.turno()
  expect(await m.texto(160, /^✓ terminado$/)).toBeTruthy()
  expect(await m.texto(160, /^◌ espera$/)).toBeTruthy()
})

test('un subagente idle sigue en la tabla, en reposo, sin ser «trabaja»', async ($, on) => {
  const m = montar($, on, {}, [agente({ status: 'idle', taskStatus: 'running' })])
  await m.turno()
  expect(await m.texto(160, /^◌ reposo$/)).toBeTruthy()
  expect(await m.texto(160, /^● trabaja$/)).toBeFalsy()
})

test('un shell que ya no sale en background_tasks de classic.Stop pasa a «acabó», con icono neutro', async ($, on) => {
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1' }, Monitor: { taskId: 'm1' } })
  const p = parada($, on)
  await $.tool.call({ tool: 'Bash', command: 'a', description: 'Uno' } as any)
  await $.tool.call({ tool: 'Monitor', command: 'b', description: 'Dos' } as any)
  await p.stop({ background_tasks: enVuelo('m1') })
  const fin = await m.texto(160, /^○ acabó$/)
  expect(fin).toBeTruthy()
  expect(fin?.props.color).toBe('#8fb09e')
  // El monitor sigue en vuelo; el shell no es ✓ ni ✗.
  expect(await m.texto(160, /^● trabaja$/)).toBeTruthy()
  expect(await m.texto(160, /^[✓✗]/)).toBeFalsy()
})

test('el aviso que llega después de «acabó» pone su estado real', async ($, on) => {
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1' } })
  const p = parada($, on)
  await $.tool.call({ tool: 'Bash', command: 'a', description: 'Uno' } as any)
  await p.stop({ background_tasks: [] })
  expect(await m.texto(160, /^○ acabó$/)).toBeTruthy()
  await m.fin(aviso('b1', 'failed', 'Background command "a" failed'))
  await m.turno()
  expect(await m.texto(160, /^✗ falló$/)).toBeTruthy()
  expect(await m.texto(160, /^○ acabó$/)).toBeFalsy()
})

test('una fila de un subagente se cierra en su SubagentStop y no en el Stop de la sesión ni en el de otro', async ($, on) => {
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1' }, Monitor: { taskId: 'm1' } })
  const p = parada($, on)
  await $.tool.call({ tool: 'Bash', command: 'a', description: 'Del agente', agentId: 'ag7' } as any)
  await $.tool.call({ tool: 'Monitor', command: 'b', description: 'De la sesión' } as any)
  // El Stop de la sesión cierra lo suyo (m1), no lo del subagente.
  await p.stop({ background_tasks: [] })
  expect(await m.texto(160, /^○ acabó$/)).toBeTruthy()
  expect(await m.texto(160, /^● trabaja$/)).toBeTruthy()
  // El SubagentStop de otro agente tampoco.
  await p.subStop({ agent_id: 'otro', background_tasks: [] })
  expect(await m.texto(160, /^● trabaja$/)).toBeTruthy()
  // El suyo sí.
  await p.subStop({ agent_id: 'ag7', background_tasks: [] })
  expect(await m.texto(160, /^● trabaja$/)).toBeFalsy()
})

test('sin background_tasks (undefined) no se cierra nada', async ($, on) => {
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1' } })
  const p = parada($, on)
  await $.tool.call({ tool: 'Bash', command: 'a', description: 'Uno' } as any)
  await p.stop()
  await p.subStop({ agent_id: 'ag7' })
  expect(await m.texto(160, /^● trabaja$/)).toBeTruthy()
  expect(await m.texto(160, /acabó/)).toBeFalsy()
})

test('las programadas no se concilian con background_tasks', async ($, on) => {
  const m = montar($, on, { CronCreate: { id: 'c1', recurring: true, nextFireAt: T0 + 10 * MIN } })
  const p = parada($, on)
  await $.tool.call({ tool: 'CronCreate', cron: '* * * * *', prompt: 'Check CI' } as any)
  await p.stop({ background_tasks: [] })
  expect(await m.texto(160, /^◌ programada$/)).toBeTruthy()
  expect(await m.texto(160, /acabó/)).toBeFalsy()
})

test('el hook de Stop devuelve el evento sin cambiarlo y refresca en el acto', async ($, on) => {
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1' } })
  let visto: any
  on('classic.Stop', (_: any, e: any) => { visto = e; return e })
  await $.tool.call({ tool: 'Bash', command: 'a', description: 'Uno' } as any)
  const antes = m.llamadas.agentes
  const entrada = { stop_hook_active: false, background_tasks: [] }
  const r: any = await $.classic.Stop({ ...entrada } as any)
  expect(visto).toMatchObject(entrada)
  expect(r).toEqual(visto)
  expect(m.llamadas.agentes).toBeGreaterThan(antes)
})

test('un aviso en la fila de la sesión (session.append) no cambia la tabla: solo cuenta prompt.submit', async ($, on) => {
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1' } })
  await $.tool.call({ tool: 'Bash', command: 'a', description: 'Uno' } as any)
  await ($.session as any).append({
    message: { type: 'user', role: 'user', isMeta: true, content: [{ type: 'text', text: aviso('b1', 'failed', 'falso') }] },
    door: 'delivery', origin: { kind: 'task-notification' }, uuid: 'u1' })
  await m.turno()
  expect(await m.texto(160, /^● trabaja$/)).toBeTruthy()
  expect(await m.texto(160, /^✗ falló$/)).toBeFalsy()
})

test('un aviso falso de un relevo (session.receive y luego prompt.submit) no cambia la tabla', async ($, on) => {
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1' } })
  await $.tool.call({ tool: 'Bash', command: 'a', description: 'Uno' } as any)
  const falso = 'comentario: ' + aviso('b1', 'failed', 'falso')
  await $.session.receive({ origin: { kind: 'task-notification' }, text: falso } as any)
  await m.fin(falso)
  await m.turno()
  expect(await m.texto(160, /^● trabaja$/)).toBeTruthy()
  expect(await m.texto(160, /^✗ falló$/)).toBeFalsy()
  // El aviso propio del motor, que no pasó por session.receive, sí cuenta.
  await m.fin(aviso('b1', 'completed', 'ok'))
  await m.turno()
  expect(await m.texto(160, /^✓ terminado$/)).toBeTruthy()
})

test('el mismo aviso por prompt.submit y por session.append da un solo toast', async ($, on) => {
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1' } })
  await $.tool.call({ tool: 'Bash', command: 'a', description: 'Uno' } as any)
  const texto = aviso('b1', 'completed', 'ok')
  await m.fin(texto)
  await ($.session as any).append({
    message: { type: 'user', role: 'user', isMeta: true, content: [{ type: 'text', text: texto }] },
    door: 'delivery', origin: { kind: 'task-notification' }, uuid: 'u1' })
  await m.turno()
  await m.turno()
  expect(m.toasts.length).toBe(1)
})

test('un «acabó» ya oculto no se resucita con un aviso real pasados 30 s', async ($, on) => {
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1' } })
  const p = parada($, on)
  await $.tool.call({ tool: 'Bash', command: 'a', description: 'Uno' } as any)
  await p.stop({ background_tasks: [] })
  await m.reloj.advance(31_000)
  await m.turno()
  expect(await m.texto(160, /^Uno$/)).toBeFalsy()
  const antes = m.toasts.length
  await m.fin(aviso('b1', 'failed', 'tarde'))
  await m.turno()
  expect(await m.texto(160, /^Uno$/)).toBeFalsy()
  expect(m.toasts.length).toBe(antes)
})

test('agent.report refresca la tabla en el acto', async ($, on) => {
  const ag = agente()
  const m = montar($, on, {}, [ag])
  on('agent.report', () => ({ text: '' }) as any)
  await m.turno()
  const antes = m.llamadas.agentes
  await ($.agent as any).report({ agentId: 'a1', subagentType: 'gw-worker', provider: 'x', status: 'completed', text: '' })
  await m.reloj.advance(0)
  expect(m.llamadas.agentes).toBeGreaterThan(antes)
})

test('backgroundEndsWithFinalResponse: SubagentStop antes que turn.complete deja «detenido», no «acabó»', async ($, on) => {
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1', backgroundEndsWithFinalResponse: true } })
  const p = parada($, on)
  await $.tool.call({ tool: 'Bash', command: 'a', description: 'Uno', agentId: 'ag7' } as any)
  await p.subStop({ agent_id: 'ag7', background_tasks: [] })
  expect(await m.texto(160, /^○ acabó$/)).toBeTruthy()
  await m.turno({ agentId: 'ag7' })
  expect(await m.texto(160, /^✗ detenido$/)).toBeTruthy()
  expect(await m.texto(160, /^○ acabó$/)).toBeFalsy()
})

test('T33: un Workflow con error (falló al validar) no da fila', async ($, on) => {
  const m = montar($, on, { Workflow: { taskId: 'w1', workflowName: 'roto', error: 'SyntaxError: x' } })
  await $.tool.call({ tool: 'Workflow', workflow: 'r' } as any)
  await m.turno()
  expect(await m.texto(160, /^roto$/)).toBeFalsy()
  expect(await m.texto(160, /SEGUNDO PLANO/)).toBeFalsy()
})

test('T33: CronDelete con endedLoopWakeup quita también los despertares', async ($, on) => {
  const m = montar($, on, {
    CronCreate: { id: 'c1', recurring: true, nextFireAt: T0 + 5 * MIN },
    ScheduleWakeup: { scheduledFor: T0 + 20 * MIN },
    CronDelete: { id: 'c1', endedLoopWakeup: true },
  })
  await $.tool.call({ tool: 'CronCreate', cron: '*/5 * * * *', prompt: 'Bucle' } as any)
  await $.tool.call({ tool: 'ScheduleWakeup', delaySeconds: 1200, reason: 'Despierta luego', prompt: 'x' } as any)
  await m.turno()
  expect(await m.texto(160, /^Despierta luego$/)).toBeTruthy()
  await $.tool.call({ tool: 'CronDelete', id: 'c1' } as any)
  await m.turno()
  expect(await m.texto(160, /^Bucle$/)).toBeFalsy()
  expect(await m.texto(160, /^Despierta luego$/)).toBeFalsy()
})

test('T33: una de un salto sin nextFireAt se va cuando otherOneShots o CronList ya no la listan', async ($, on) => {
  const salidas: Record<string, any> = { CronCreate: { id: 'c1', recurring: false } }
  const m = montar($, on, salidas)
  await $.tool.call({ tool: 'CronCreate', cron: '* * * * *', prompt: 'Primera' } as any)
  salidas.CronCreate = { id: 'c2', recurring: false, otherOneShots: [] }
  await $.tool.call({ tool: 'CronCreate', cron: '* * * * *', prompt: 'Segunda' } as any)
  await m.turno()
  expect(await m.texto(160, /^Primera$/)).toBeFalsy()
  expect(await m.texto(160, /^Segunda$/)).toBeTruthy()
  salidas.CronList = { jobs: [] }
  await $.tool.call({ tool: 'CronList' } as any)
  await m.turno()
  expect(await m.texto(160, /^Segunda$/)).toBeFalsy()
})

test('T33: una durable de un salto sigue tras otro CronCreate con otherOneShots vacío', async ($, on) => {
  const salidas: Record<string, any> = { CronCreate: { id: 'c1', recurring: false } }
  const m = montar($, on, salidas)
  await $.tool.call({ tool: 'CronCreate', cron: '* * * * *', prompt: 'Durable', durable: true } as any)
  salidas.CronCreate = { id: 'c2', recurring: false, otherOneShots: [] }
  await $.tool.call({ tool: 'CronCreate', cron: '* * * * *', prompt: 'Segunda' } as any)
  await m.turno()
  expect(await m.texto(160, /^Durable$/)).toBeTruthy()
})

test('T33: tras conciliarla fuera, el aviso de fin de esa tarea no crea «desconocido»', async ($, on) => {
  const salidas: Record<string, any> = { CronCreate: { id: 'c1', recurring: false } }
  const m = montar($, on, salidas)
  await $.tool.call({ tool: 'CronCreate', cron: '* * * * *', prompt: 'Primera' } as any)
  salidas.CronCreate = { id: 'c2', recurring: false, otherOneShots: [] }
  await $.tool.call({ tool: 'CronCreate', cron: '* * * * *', prompt: 'Segunda' } as any)
  await m.turno()
  await m.fin(aviso('c1', 'completed', 'hecho'))
  await m.turno()
  expect(await m.texto(160, /desconocido/)).toBeFalsy()
})

test('T33: tras CronDelete con endedLoopWakeup, el aviso tardío de un despertar no crea «desconocido»', async ($, on) => {
  const salidas: Record<string, any> = { ScheduleWakeup: { scheduledFor: T0 + 20 * MIN },
    CronDelete: { id: 'c9', endedLoopWakeup: true } }
  const m = montar($, on, salidas)
  await $.tool.call({ tool: 'ScheduleWakeup', delaySeconds: 1200, reason: 'Despierta', prompt: 'x' } as any)
  await $.tool.call({ tool: 'CronDelete', id: 'c9' } as any)
  await m.turno()
  expect(await m.texto(160, /^Despierta$/)).toBeFalsy()
  await m.fin(aviso(`despertar-${T0 + 20 * MIN}`, 'completed', 'hecho'))
  await m.turno()
  expect(await m.texto(160, /desconocido/)).toBeFalsy()
})

test('T33: la conciliación deja las listadas, las que se repiten y los despertares', async ($, on) => {
  const salidas: Record<string, any> = { CronCreate: { id: 'c1', recurring: false },
    ScheduleWakeup: { scheduledFor: T0 + 20 * MIN } }
  const m = montar($, on, salidas)
  await $.tool.call({ tool: 'CronCreate', cron: '* * * * *', prompt: 'Listada' } as any)
  salidas.CronCreate = { id: 'c2', recurring: true }
  await $.tool.call({ tool: 'CronCreate', cron: '* * * * *', prompt: 'Repite' } as any)
  await $.tool.call({ tool: 'ScheduleWakeup', delaySeconds: 1200, reason: 'Despierta', prompt: 'x' } as any)
  salidas.CronCreate = { id: 'c3', recurring: false, otherOneShots: [{ id: 'c1' }] }
  await $.tool.call({ tool: 'CronCreate', cron: '* * * * *', prompt: 'Tercera' } as any)
  await m.turno()
  for (const re of [/^Listada$/, /^Repite$/, /^Despierta$/, /^Tercera$/]) expect(await m.texto(160, re)).toBeTruthy()
  salidas.CronList = { jobs: [{ id: 'c2' }] }
  await $.tool.call({ tool: 'CronList' } as any)
  await m.turno()
  expect(await m.texto(160, /^Repite$/)).toBeTruthy()
  expect(await m.texto(160, /^Despierta$/)).toBeTruthy()
  expect(await m.texto(160, /^Listada$/)).toBeFalsy()
})

test('T33: una que se repite se oculta al llegar a su maxAgeMs', async ($, on) => {
  const m = montar($, on, { CronCreate: { id: 'c1', recurring: true, nextFireAt: T0 + 5 * MIN, maxAgeMs: 60 * MIN } })
  await $.tool.call({ tool: 'CronCreate', cron: '*/5 * * * *', prompt: 'Caduca' } as any)
  await m.reloj.advance(59 * MIN)
  await m.turno()
  expect(await m.texto(160, /^Caduca$/)).toBeTruthy()
  await m.reloj.advance(2 * MIN)
  await m.turno()
  expect(await m.texto(160, /^Caduca$/)).toBeFalsy()
  expect(m.toasts.length).toBe(0)
})

test('T33: «en» redondea los minutos una vez: 3599 s es «en 1h00» y 3540 s «en 59m»', async ($, on) => {
  const salidas: Record<string, any> = { CronCreate: { id: 'c1', recurring: false, nextFireAt: T0 + 3599_000 } }
  const m = montar($, on, salidas)
  await $.tool.call({ tool: 'CronCreate', cron: '* * * * *', prompt: 'A' } as any)
  salidas.CronCreate = { id: 'c2', recurring: false, nextFireAt: T0 + 3540_000 }
  await $.tool.call({ tool: 'CronCreate', cron: '* * * * *', prompt: 'B' } as any)
  await m.turno()
  expect(await m.texto(160, /^en 1h00$/)).toBeTruthy()
  expect(await m.texto(160, /^en 59m$/)).toBeTruthy()
  expect(await m.texto(160, /^en 60m$/)).toBeFalsy()
})

test('T33: una fila desconocida no avisa al terminar', async ($, on) => {
  const m = montar($, on)
  await m.fin(aviso('zz9', 'completed', 'Background command "make" completed (exit code 0)'))
  await m.turno()
  expect(await m.texto(160, /^desconocido$/)).toBeTruthy()
  expect(m.toasts.length).toBe(0)
})

test('T33: una tarea programada no avisa cuando llega su aviso de fin', async ($, on) => {
  const m = montar($, on, { CronCreate: { id: 'c1', recurring: false, nextFireAt: T0 + 12 * MIN } })
  await $.tool.call({ tool: 'CronCreate', cron: '* * * * *', prompt: 'Programada' } as any)
  await m.fin(aviso('c1', 'completed', 'Scheduled task done'))
  await m.turno()
  expect(m.toasts.length).toBe(0)
})

// T61: los procesos solo se leen con la Vista Procesos o con un shell en marcha, y solo la Vista Procesos los pone en la firma.
const lecturaCon = (mib: number) => ['up 1000', 'root 10 self 99',
  `ps 10 10 (claude) S 1 ${'0 '.repeat(8)}0 5 0 0 0 0 0 0 0 100 0 256`,
  `cmd 10 claude`,
  `ps 11 11 (cargo) S 10 ${'0 '.repeat(8)}0 5 0 0 0 0 0 0 0 200 0 ${mib * 256}`,
  `cmd 11 cargo test`].join('\n') + '\n'

test('T61: sin Vista Procesos ni shell en marcha no se lee la lista de procesos', async ($, on) => {
  const m = montar($, on, {})
  await m.turno()
  await m.turno()
  expect(m.llamadas.procesos).toBe(0)
})

test('T61: con un shell en marcha se lee, y en otra Vista los procesos no mueven la firma', async ($, on) => {
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1' } })
  m.lectura.salida = lecturaCon(100)
  await $.tool.call({ tool: 'Bash', command: 'sleep 9', description: 'Largo' } as any)
  await m.turno() // la fila entra en foto.trabajos al final de este refresco
  await m.turno()
  expect(m.llamadas.procesos).toBeGreaterThan(0)
  const lecturas = m.llamadas.procesos
  m.lectura.salida = lecturaCon(300)
  const invalidadas = m.llamadas.invalidar
  await m.reloj.advance(1500) // lo justo para otra lectura sin cruzar el redondeo de 10 s del Tiempo
  await m.turno()
  expect(m.llamadas.procesos).toBeGreaterThan(lecturas)
  // Cambió la RAM de un proceso, pero la Vista no es Procesos: ningún redibujo por eso (el reloj de 60 s no cae en estos 10 s).
  expect(m.llamadas.invalidar).toBe(invalidadas)
})

// T61 trozo B: RAM y pico de un shell en segundo plano.
const MIB = 256 // páginas de 4 KiB
const statDe = (pid: number, comm: string, ppid: number, mib: number) =>
  `ps ${pid} ${pid} (${comm}) ${['S', ppid, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 500, 0, mib * MIB].join(' ')}\ncmd ${pid} ${comm}`
const leer = (mib: number, hwmMib: number | null = null, id = 'b1') => ['up 1000', 'root 10 self 99', 'page 4096',
  ...(hwmMib === null ? [] : [`hwm 11 ${hwmMib * 1024}`]),
  `ps 10 10 (claude) ${['S', 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 100, 0, 256].join(' ')}\ncmd 10 claude`,
  statDe(11, 'bash', 10, mib), `task 11 ${id}`].join('\n') + '\n'

test('T61: un shell en marcha enseña su RAM; al terminar, «pico» con el mayor de las lecturas, y el aviso lo lleva', async ($, on) => {
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1' } })
  await $.tool.call({ tool: 'Bash', command: 'sleep 99', description: 'Largo' } as any)
  m.lectura.salida = leer(80)
  await m.turno() // la fila entra en foto.trabajos al final de este refresco
  await m.turno()
  expect(await m.texto(160, /^80 MiB$/)).toBeTruthy()
  await m.reloj.advance(10_000)
  m.lectura.salida = leer(40, 1536) // la RAM de ahora baja; el VmHWM de un proceso sube el pico
  await m.turno()
  expect(await m.texto(160, /^40 MiB$/)).toBeTruthy()
  await m.fin(aviso('b1', 'completed', 'Background command "a" completed (exit code 0)'))
  await m.turno()
  expect(await m.texto(160, /^pico 1\.5 GiB$/)).toBeTruthy()
  expect(await m.texto(160, /^1\.5 GiB$/)).toBeFalsy()
  expect(m.toasts.some(t => /\(10s · pico 1\.5 GiB\)/.test(t.text ?? JSON.stringify(t)))).toBe(true)
  // Con poco ancho (la descripción sin sitio), solo el tamaño.
  expect(await m.texto(34, /^1\.5 GiB$/)).toBeTruthy()
})

test('T61: sin ninguna lectura de la tarea, «—» (y el aviso sale como antes); sin lectura válida, celda vacía', async ($, on) => {
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1' } })
  await $.tool.call({ tool: 'Bash', command: 'sleep 99', description: 'Largo' } as any)
  m.lectura.salida = leer(80, null, 'otra')
  await m.turno()
  await m.turno()
  expect(await m.texto(160, /^—$/)).toBeTruthy()
  await m.fin(aviso('b1', 'completed', 'Background command "a" completed (exit code 0)'))
  await m.turno()
  expect(await m.texto(160, /pico/)).toBeFalsy()
  expect(m.toasts.some(t => /\(0s\)|\(0m00\)|Largo.*\([^·]*\)$/.test(t.text ?? JSON.stringify(t)))).toBe(true)
  expect(m.toasts.some(t => /pico/.test(t.text ?? JSON.stringify(t)))).toBe(false)
})

test('T61: el pico de dos tareas a la vez va por id, y se borra al ocultarse su fila sin heredarse', async ($, on) => {
  const salidas: Record<string, any> = { Bash: { backgroundTaskId: 'b1' } }
  const m = montar($, on, salidas)
  await $.tool.call({ tool: 'Bash', command: 'a', description: 'Uno' } as any)
  salidas.Bash = { backgroundTaskId: 'b2' }
  await $.tool.call({ tool: 'Bash', command: 'b', description: 'Dos' } as any)
  m.lectura.salida = leer(30) + statDe(12, 'bash', 10, 50) + '\ntask 12 b2\n'
  await m.turno()
  await m.turno()
  expect(await m.texto(160, /^30 MiB$/)).toBeTruthy()
  expect(await m.texto(160, /^50 MiB$/)).toBeTruthy()
  await m.fin(aviso('b1', 'completed', 'Background command "a" completed (exit code 0)'))
  await m.fin(aviso('b2', 'completed', 'Background command "b" completed (exit code 0)'))
  await m.turno()
  expect(await m.texto(160, /^pico 30 MiB$/)).toBeTruthy()
  expect(await m.texto(160, /^pico 50 MiB$/)).toBeTruthy()
  await m.reloj.advance(40_000) // pasa el resto que se ve de lo terminado
  await m.turno()
  expect(await m.texto(160, /^Uno$/)).toBeFalsy()
  // Una tarea nueva con el mismo id, sin lecturas, no hereda el pico de la anterior.
  salidas.Bash = { backgroundTaskId: 'b1' }
  m.lectura.salida = leer(5, null, 'otra')
  await $.tool.call({ tool: 'Bash', command: 'a', description: 'Tres' } as any)
  await m.turno()
  await m.turno()
  await m.fin(aviso('b1', 'completed', 'Background command "a" completed (exit code 0)'))
  await m.turno()
  expect(await m.texto(160, /pico 30 MiB/)).toBeFalsy()
})

// T61 trozo C: el check en curso, en la Vista Procesos y en la General.
const CLAVE = 'Wed Dec 16 10:00:00 2026'
const cerrojo = (hijos: string[], seg = 130, arranque = CLAVE, vivo = CLAVE) =>
  [`lock 500|${arranque}|abc|/tmp/log`, `start ${vivo}`, `et ${seg}`, ...hijos].join('\n') + '\n'
const hijo = (pid: number, cmd: string, seg = 40, cwd = '/r') => `child ${pid} ${seg}\ncwd ${pid} ${cwd}\ncmd ${pid} ${cmd}`
const CLIPPY = '/bin/sh /usr/bin/distrobox enter x -- sh /r/installer clippy -q --workspace --all-targets -- -D warnings'

async function conCheck($: any, on: any, vista = 'procesos') {
  const m = montar($, on, {})
  m.lectura.gw = true
  await $.command.run({ command: 'gvterm', args: vista } as any)
  await m.turno() // la primera lectura de git deja los pasos del check
  return m
}

test('T61: el check en curso sale con paso, tiempos y carpeta; en la General también', async ($, on) => {
  const m = await conCheck($, on)
  m.lectura.check = cerrojo([hijo(501, CLIPPY)])
  m.lectura.du = '3774873\t/r\n'
  await m.turno() // lanza el du sin esperarlo
  await m.turno()
  expect(await m.texto(160, /^Check 4\/4 · cargo clippy · 40s de 2m10 · 3\.6 GiB$/)).toBeTruthy()
  await $.command.run({ command: 'gvterm', args: 'general' } as any)
  await m.turno()
  expect(await m.texto(160, /^Check 4\/4 · cargo clippy/)).toBeTruthy()
})

test('T61: sin cerrojo, o con el pid reutilizado (otro arranque), no hay fila', async ($, on) => {
  const m = await conCheck($, on)
  m.lectura.check = ''
  await m.turno()
  expect(await m.texto(160, /^Check/)).toBeFalsy()
  m.lectura.check = cerrojo([hijo(501, CLIPPY)], 130, CLAVE, 'Thu Dec 17 09:00:00 2026')
  await m.turno()
  expect(await m.texto(160, /^Check/)).toBeFalsy()
})

test('T61: un paso desconocido o en empate sale sin número ni nombre; entre pasos se conserva el último', async ($, on) => {
  const m = await conCheck($, on)
  m.lectura.check = cerrojo([hijo(501, 'bash /x/otra-cosa.sh uno')])
  await m.turno()
  expect(await m.texto(160, /^Check · 2m10 · /)).toBeFalsy()
  expect(await m.texto(160, /^Check · 2m10$/)).toBeTruthy()
  // Empate: dos hijos que casan igual de bien con pasos distintos.
  m.lectura.check = cerrojo([hijo(501, 'claude plugin validate .'), hijo(502, 'claude plugin test mod')])
  await m.turno()
  expect(await m.texto(160, /^Check · 2m10$/)).toBeTruthy()
  m.lectura.check = cerrojo([hijo(501, 'claude plugin test mod')])
  await m.turno()
  expect(await m.texto(160, /^Check 2\/4 · claude plugin test mod · 40s de 2m10/)).toBeTruthy()
  // Entre pasos, sin hijos: se queda el último, sin el tiempo del paso.
  m.lectura.check = cerrojo([])
  await m.turno()
  expect(await m.texto(160, /^Check 2\/4 · claude plugin test mod · 2m10$/)).toBeTruthy()
})

test('T61: si el du falla se queda el valor anterior de esa carpeta, y no se repite antes de un minuto', async ($, on) => {
  const m = await conCheck($, on)
  m.lectura.check = cerrojo([hijo(501, CLIPPY)])
  m.lectura.du = '1048576\t/r\n'
  await m.turno()
  await m.turno()
  expect(m.lectura.duLlamadas).toBe(1)
  expect(await m.texto(160, /1\.0 GiB$/)).toBeTruthy()
  m.lectura.duFalla = true
  await m.reloj.advance(10_000)
  await m.turno()
  expect(m.lectura.duLlamadas).toBe(1)
  await m.reloj.advance(61_000)
  await m.turno()
  await m.turno()
  expect(m.lectura.duLlamadas).toBe(2)
  expect(await m.texto(160, /1\.0 GiB$/)).toBeTruthy()
})

test('T61: con poco ancho la fila del check pierde nombre y carpeta', async ($, on) => {
  const m = await conCheck($, on)
  m.lectura.check = cerrojo([hijo(501, CLIPPY)])
  m.lectura.du = '1048576\t/r\n'
  await m.turno()
  await m.turno()
  expect(await m.texto(50, /^Check 4\/4 · 40s de 2m10$/)).toBeTruthy()
})

test('T61: en inglés el check dice «of»; sin él, la Vista gana una fila', async ($, on) => {
  const salidas: Record<string, any> = { Bash: { backgroundTaskId: 'b1' } }
  const m = montar($, on, salidas)
  m.lectura.gw = true
  for (const id of ['b1', 'b2', 'b3', 'b4']) { // la Vista con filas de sobra (el mínimo de 6 no tapa lo que crece)
    salidas.Bash = { backgroundTaskId: id }
    await $.tool.call({ tool: 'Bash', command: 'sleep 9', description: 'Tarea ' + id } as any)
  }
  try {
    await $.command.run({ command: 'gvterm-lang', args: 'en' } as any)
    await $.command.run({ command: 'gvterm', args: 'procesos' } as any)
    await m.turno()
    const filasSin = m.asked[m.asked.length - 1]
    m.lectura.check = cerrojo([hijo(501, CLIPPY)])
    await m.turno()
    await m.turno()
    expect(await m.texto(160, /40s of 2m10/)).toBeTruthy()
    expect(m.asked[m.asked.length - 1]).toBe(filasSin! + 1)
  } finally {
    await $.command.run({ command: 'gvterm-lang', args: 'es' } as any) // el idioma es del módulo: los demás tests, en castellano
  }
})

test('T82: el du va aparte: un du pendiente no frena la lectura, y la guarda no lanza otro', async ($, on) => {
  const m = await conCheck($, on)
  let soltar = () => {}
  m.lectura.duEspera = new Promise<void>(r => { soltar = r })
  m.lectura.du = '1048576\t/r\n'
  m.lectura.check = cerrojo([hijo(501, CLIPPY)])
  await m.turno() // si esperara al du, este turno no acabaría
  expect(await m.texto(160, /^Check 4\/4 · cargo clippy · 40s de 2m10$/)).toBeTruthy() // sin carpeta todavía
  await m.reloj.advance(61_000)
  await m.turno()
  await m.turno()
  expect(m.lectura.duLlamadas).toBe(1) // duEnCurso: ni pasado el minuto se lanza otro mientras el primero sigue
  soltar()
  await m.turno()
  await m.turno()
  expect(await m.texto(160, /1\.0 GiB$/)).toBeTruthy()
})

test('T83: al cambiar de cerrojo con un du en marcha, el check nuevo lanza el suyo sin esperar al viejo', async ($, on) => {
  const m = await conCheck($, on)
  let soltar = () => {}
  m.lectura.duEspera = new Promise<void>(r => { soltar = r })
  m.lectura.du = '1048576\t/r\n'
  m.lectura.check = cerrojo([hijo(501, CLIPPY)])
  await m.turno()
  await m.turno()
  expect(m.lectura.duLlamadas).toBe(1) // el du viejo sigue pendiente
  m.lectura.check = cerrojo([hijo(501, CLIPPY)], 130, 'Thu Dec 17 09:00:00 2026', 'Thu Dec 17 09:00:00 2026') // otro check
  await m.turno()
  await m.turno()
  expect(m.lectura.duLlamadas).toBe(2) // la guarda es por generación: el du viejo no bloquea al nuevo
  soltar()
  await m.turno()
})

test('T82: un du que vence no pone carpeta y se reintenta pasado un minuto', async ($, on) => {
  const m = await conCheck($, on)
  m.lectura.duFalla = true
  m.lectura.check = cerrojo([hijo(501, CLIPPY)])
  await m.turno()
  await m.turno()
  expect(await m.texto(160, /GiB/)).toBeFalsy()
  expect(m.lectura.duLlamadas).toBe(1)
  m.lectura.duFalla = false
  m.lectura.du = '1048576\t/r\n'
  await m.reloj.advance(61_000)
  await m.turno()
  await m.turno()
  expect(m.lectura.duLlamadas).toBe(2)
  expect(await m.texto(160, /1\.0 GiB$/)).toBeTruthy()
})

test('T82: un paso en la raíz y otro en una subcarpeta comparten du y celda; fuera de un repo no hay du', async ($, on) => {
  const m = await conCheck($, on)
  m.lectura.raices['/r/installer'] = '/r'
  m.lectura.du = '1048576\t/r\n'
  m.lectura.check = cerrojo([hijo(501, CLIPPY, 40, '/r')])
  await m.turno()
  await m.turno()
  expect(m.lectura.duLlamadas).toBe(1)
  m.lectura.check = cerrojo([hijo(502, 'claude plugin test mod', 5, '/r/installer')])
  await m.reloj.advance(10_000)
  await m.turno()
  await m.turno()
  expect(m.lectura.duLlamadas).toBe(1) // misma raíz: el du de hace 10 s vale
  expect(await m.texto(160, /^Check 2\/4 · claude plugin test mod · 5s de 2m10 · 1\.0 GiB$/)).toBeTruthy()
  expect(m.lectura.raizLlamadas).toBe(2) // una por cwd distinto, no una por tic
  // Un cwd fuera de un repo: sin du y sin carpeta.
  m.lectura.raices['/tmp/x'] = ''
  m.lectura.check = cerrojo([hijo(503, 'claude plugin validate .', 5, '/tmp/x')])
  await m.reloj.advance(70_000)
  await m.turno()
  await m.turno()
  expect(m.lectura.duLlamadas).toBe(1)
  expect(await m.texto(160, /GiB/)).toBeFalsy()
})

test('T82: al cambiar de cerrojo se vacían los mapas y un du en marcha de la clave vieja no los vuelve a llenar', async ($, on) => {
  const m = await conCheck($, on)
  let soltar = () => {}
  m.lectura.duEspera = new Promise<void>(r => { soltar = r })
  m.lectura.du = '1048576\t/r\n'
  m.lectura.check = cerrojo([hijo(501, CLIPPY)])
  await m.turno()
  await m.turno()
  expect(m.lectura.duLlamadas).toBe(1)
  m.lectura.du = '2097152\t/r\n' // lo que dirá el du de la clave nueva
  m.lectura.check = cerrojo([hijo(501, CLIPPY)], 130, 'Thu Dec 17 09:00:00 2026', 'Thu Dec 17 09:00:00 2026') // otro check
  await m.turno() // lanza el du nuevo aunque el viejo siga en marcha
  soltar() // acaban los dos; el de la clave vieja decía 1.0 GiB
  await m.turno()
  expect(await m.texto(160, /1\.0 GiB/)).toBeFalsy()
  await m.turno()
  await m.turno()
  expect(m.lectura.duLlamadas).toBe(2) // el intento viejo se borró con la clave: el du nuevo no espera un minuto
  expect(await m.texto(160, /1\.0 GiB/)).toBeFalsy()
  expect(await m.texto(160, /2\.0 GiB$/)).toBeTruthy()
})

test('T82: un paso que no casa no hereda el del anterior; con branchCheck related no hay n/N', async ($, on) => {
  const m = await conCheck($, on)
  m.lectura.check = cerrojo([hijo(501, 'claude plugin test mod')])
  await m.turno()
  expect(await m.texto(160, /^Check 2\/4 · claude plugin test mod/)).toBeTruthy()
  m.lectura.check = cerrojo([hijo(502, 'bash /x/otra-cosa.sh uno')])
  await m.turno()
  expect(await m.texto(160, /claude plugin test mod/)).toBeFalsy()
  expect(await m.texto(160, /^Check · 2m10$/)).toBeTruthy()
  // related: el nombre sí, pero no el n/N.
  m.lectura.gwTexto = JSON.stringify({ check: PASOS, branchCheck: 'related' })
  await $.command.run({ command: 'gvterm', args: 'general' } as any)
  await m.reloj.advance(70_000)
  await m.turno()
  m.lectura.check = cerrojo([hijo(501, 'claude plugin test mod')])
  await m.turno()
  expect(await m.texto(160, /^Check 2\/4/)).toBeFalsy()
  expect(await m.texto(160, /^Check · claude plugin test mod · 40s de 2m10$/)).toBeTruthy()
})

test('T82: sin gw.json o con uno roto, los pasos del proyecto anterior no quedan', async ($, on) => {
  const m = await conCheck($, on)
  m.lectura.gwTexto = '{roto'
  await m.reloj.advance(70_000)
  await m.turno()
  m.lectura.check = cerrojo([hijo(501, 'claude plugin test mod')])
  await m.turno()
  expect(await m.texto(160, /^Check 2\/4/)).toBeFalsy()
  expect(await m.texto(160, /^Check · 2m10$/)).toBeTruthy()
})

test('T82: cambiar de Vista espera a la lectura del check', async ($, on) => {
  const m = await conCheck($, on, 'general')
  m.lectura.check = cerrojo([hijo(501, CLIPPY)])
  await $.command.run({ command: 'gvterm', args: 'procesos' } as any) // sin turno ni reloj: la fila ya está
  expect(await m.texto(160, /^Check 4\/4 · cargo clippy/)).toBeTruthy()
})

test('T82: un git de la raíz que vence o falla no se guarda; solo «no es un repo» (128) y la raíz', async ($, on) => {
  const m = await conCheck($, on)
  m.lectura.du = '1048576\t/r\n'
  m.lectura.check = cerrojo([hijo(501, CLIPPY)])
  m.lectura.raizCodigo = 'lanza' // el tope vence en la primera lectura
  await m.turno()
  await m.turno() // reintenta en el tic siguiente y ya hay raíz
  await m.turno()
  expect(m.lectura.raizLlamadas).toBe(2)
  expect(m.lectura.duLlamadas).toBe(1)
  expect(await m.texto(160, /1\.0 GiB$/)).toBeTruthy()
  // Otro código (no 128) tampoco se guarda; el 128 sí.
  m.lectura.check = cerrojo([hijo(502, 'claude plugin test mod', 5, '/otro')])
  m.lectura.raizCodigo = 124
  await m.turno()
  await m.turno()
  expect(m.lectura.raizLlamadas).toBe(4)
  m.lectura.raices['/fuera'] = ''
  m.lectura.check = cerrojo([hijo(503, 'claude plugin validate .', 5, '/fuera')])
  await m.turno()
  await m.turno()
  await m.turno()
  expect(m.lectura.raizLlamadas).toBe(5) // 128: guardado como «sin repo»
})

test('T82: un fallo de git en refrescarFlujo no vacía los pasos del check; sin gw.json legible, sí', async ($, on) => {
  const m = await conCheck($, on)
  m.lectura.check = cerrojo([hijo(501, 'claude plugin test mod')])
  m.lectura.base = 'abc123'
  m.lectura.diffLanza = true // el numstat se pasa de tiempo con el gw.json bien leído
  await m.reloj.advance(31_000)
  await m.turno()
  expect(await m.texto(160, /^Check 2\/4 · claude plugin test mod/)).toBeTruthy()
})

test('T82: si la lista de pasos se acorta con el check entre pasos, la fila no desaparece', async ($, on) => {
  const m = await conCheck($, on)
  m.lectura.check = cerrojo([hijo(501, CLIPPY)])
  await m.turno()
  expect(await m.texto(160, /^Check 4\/4/)).toBeTruthy()
  m.lectura.gwTexto = JSON.stringify({ check: PASOS.slice(0, 2) })
  await m.reloj.advance(31_000)
  m.lectura.check = cerrojo([]) // entre pasos
  await m.turno()
  expect(await m.texto(160, /^Check · 2m10$/)).toBeTruthy()
})

test('T82: cambiar de Vista no espera más de 1 s a la lectura del check', async ($, on) => {
  const m = await conCheck($, on, 'general')
  let soltar = () => {}
  m.lectura.checkEspera = new Promise<void>(r => { soltar = r })
  try {
    let abierto = false
    const c = $.command.run({ command: 'gvterm', args: 'procesos' } as any).then(() => { abierto = true })
    await m.reloj.advance(1000)
    await m.reloj.advance(0)
    expect(abierto).toBe(true) // se abrió con la lectura aún pendiente
    soltar()
    await c
  } finally { soltar() }
})

// T82 punto 9: el pico («pico 1.2 GiB», 12 celdas) no deja a la descripción con menos de 6 columnas: antes pasa a la forma corta.
const pico12 = (idioma: 'es' | 'en', pico: RegExp, limite: number) => async ($: any, on: any) => {
  {
    const m = montar($, on, { Bash: { backgroundTaskId: 'b1' } })
    try {
      if (idioma === 'en') await $.command.run({ command: 'gvterm-lang', args: 'en' } as any)
      await $.tool.call({ tool: 'Bash', command: 'sleep 99', description: 'Largo' } as any)
      m.lectura.salida = leer(40, 1229)
      await m.turno()
      await m.turno()
      await m.fin(aviso('b1', 'completed', 'Background command "a" completed (exit code 0)'))
      await m.turno()
      expect(await m.texto(limite, pico)).toBeTruthy() // descripción de 6: cabe entera
      expect(await m.texto(limite - 1, pico)).toBeFalsy() // con una columna menos, la descripción quedaría en 5
      expect(await m.texto(limite - 1, /^1\.2 GiB$/)).toBeTruthy()
      expect(await m.texto(160, pico)).toBeTruthy()
    } finally {
      await $.command.run({ command: 'gvterm-lang', args: 'es' } as any)
    }
  }
}
test('T82: con poco ancho el pico pasa a su forma corta justo antes de que la descripción baje de 6 columnas', pico12('es', /^pico 1\.2 GiB$/, 40))
test('T82: lo mismo en inglés («peak»)', pico12('en', /^peak 1\.2 GiB$/, 37))

// T82 punto 10: un shell que acaba antes de la primera lectura enseña «—» en Linux; fuera de Linux (lectura vacía) la celda sigue vacía.
const sinLeer = (salida: string, hay: boolean) => async ($: any, on: any) => {
  const m = montar($, on, { Bash: { backgroundTaskId: 'b1' } })
  m.lectura.salida = salida // fuera de Linux el script no imprime nada
  await $.tool.call({ tool: 'Bash', command: 'sleep 99', description: 'Largo' } as any)
  await m.fin(aviso('b1', 'completed', 'Background command "a" completed (exit code 0)'))
  await m.turno()
  await m.turno()
  expect(m.llamadas.procesos).toBe(1) // una sola lectura, la de sondeo
  expect(await m.texto(160, /^Largo$/)).toBeTruthy()
  const v = await $.ui.mount(pane(160))
  const n = ((await v.findAll({ type: 'Text', text: /^—$/ })) as any[]).length
  await v.unmount()
  expect(n).toBe(hay ? 7 : 6) // los «—» de siempre (tiempos y demás) y, en Linux, el de la celda
}
test('T82: un shell que acaba antes de la primera lectura enseña «—» en Linux', sinLeer(leer(80, null, 'otra'), true))
test('T82: ese mismo shell fuera de Linux (lectura vacía) deja la celda vacía', sinLeer('', false))

// ── T66 (G9): la próxima ejecución de las tareas programadas ──
// Las fechas son locales (`new Date(año, mes, día, h, m)`): los tests no dependen de la zona horaria de la máquina.
const L = (a: number, mes: number, d: number, h = 0, mi = 0) => new Date(a, mes - 1, d, h, mi).getTime()
const BASE = L(2026, 12, 20, 10, 0) // domingo

test('T66: encajeCron con minutos, listas, rangos y pasos', () => {
  expect(encajeCron('*/15 * * * *', BASE)).toBe(L(2026, 12, 20, 10, 15))
  expect(encajeCron('* * * * *', BASE)).toBe(L(2026, 12, 20, 10, 1)) // estrictamente después
  expect(encajeCron('5 9 * * *', BASE)).toBe(L(2026, 12, 21, 9, 5))
  expect(encajeCron('0,30 9,17 * * *', BASE)).toBe(L(2026, 12, 20, 17, 0))
  expect(encajeCron('0 9-11 * * *', BASE)).toBe(L(2026, 12, 20, 11, 0))
  expect(encajeCron('0 9-11 * * *', L(2026, 12, 20, 11, 0))).toBe(L(2026, 12, 21, 9, 0))
  expect(encajeCron('10-30/10 * * * *', BASE)).toBe(L(2026, 12, 20, 10, 10))
  expect(encajeCron('10-30/10 * * * *', L(2026, 12, 20, 10, 30))).toBe(L(2026, 12, 20, 11, 10))
  expect(encajeCron('0 0 1 */3 *', BASE)).toBe(L(2027, 1, 1, 0, 0))
})

test('T66: encajeCron, 0 y 7 son domingo; día del mes y de la semana restringidos a la vez, basta uno', () => {
  const lunes = L(2026, 12, 21, 9, 0)
  expect(encajeCron('0 9 * * 0', lunes)).toBe(L(2026, 12, 27, 9, 0))
  expect(encajeCron('0 9 * * 7', lunes)).toBe(L(2026, 12, 27, 9, 0))
  expect(encajeCron('0 9 1 * 1', BASE)).toBe(lunes) // el lunes llega antes que el día 1
  expect(encajeCron('0 9 1 * *', BASE)).toBe(L(2027, 1, 1, 9, 0))
  expect(encajeCron('0 9 * * 1', BASE)).toBe(lunes)
})

test('T66: encajeCron sin encaje en un año o con una expresión que no entiende, undefined', () => {
  expect(encajeCron('0 0 31 2 *', BASE)).toBeUndefined()
  expect(encajeCron('0 0 29 2 *', L(2026, 12, 20))).toBeUndefined() // el próximo 29 de febrero es en 2028
  for (const mala of ['', 'raro', '* * * *', '* * * * * *', '*/0 * * * *', '61 * * * *', '* 24 * * *', '* * 0 * *', '* * * 13 *', '* * * * 8',
    '0 9 * * MON', '5-1 * * * *', '? * * * *']) {
    expect(encajeCron(mala, BASE)).toBeUndefined()
  }
})

test('T66: cuandoSalta, relativo hasta 24 h y día corto con hora local desde 24 h (el inglés, en la prueba de la tabla)', async ($, on) => {
  montar($, on)
  const ahora = L(2026, 12, 20, 10, 0)
  expect(cuandoSalta(ahora + 12 * MIN, ahora)).toBe('en 12m')
  expect(cuandoSalta(ahora + 185 * MIN, ahora)).toBe('en 3h05')
  expect(cuandoSalta(ahora + 24 * 60 * MIN - 1000, ahora)).toBe('en 24h00')
  expect(cuandoSalta(L(2026, 12, 21, 10, 0), ahora)).toBe('lun 10:00')
  expect(cuandoSalta(L(2026, 12, 24, 9, 3), ahora)).toBe('jue 09:03')
  // T86: a más de 6 días, el día del mes (una mensual no se confunde con una de dentro de 3 días).
  expect(cuandoSalta(L(2026, 12, 26, 10, 0), ahora)).toBe('sáb 10:00') // justo 6 días
  expect(cuandoSalta(L(2026, 12, 26, 10, 1), ahora)).toBe('sáb 26 10:01')
  expect(cuandoSalta(L(2027, 1, 7, 9, 0), ahora)).toBe('jue 7 09:00')
})

test('T86: en la tabla, a más de 6 días sale también el día del mes, en español y en inglés', async ($, on) => {
  const m = montar($, on, { CronCreate: { id: 'c1', recurring: false, nextFireAt: L(1970, 1, 9, 9, 3) } })
  await $.tool.call({ tool: 'CronCreate', cron: '3 9 9 1 *', prompt: 'Lejos' } as any)
  await m.turno()
  expect(await m.texto(160, /^vie 9 09:03$/)).toBeTruthy()
  await $.command.run({ command: 'gvterm-lang', args: 'en' } as any)
  await m.turno()
  expect(await m.texto(160, /^Fri 9 09:03$/)).toBeTruthy()
})

test('T66: en la tabla, a más de 24 h sale el día y la hora, con «↻» si se repite y sin él si no', async ($, on) => {
  const salidas: Record<string, any> = { CronCreate: { id: 'c1', recurring: true, nextFireAt: L(1970, 1, 3, 9, 3) } }
  const m = montar($, on, salidas)
  await $.tool.call({ tool: 'CronCreate', cron: '3 9 * * *', prompt: 'Diaria' } as any)
  salidas.CronCreate = { id: 'c2', recurring: false, nextFireAt: L(1970, 1, 3, 9, 3) }
  await $.tool.call({ tool: 'CronCreate', cron: '3 9 3 1 *', prompt: 'Una vez' } as any)
  await m.turno()
  expect(await m.texto(160, /^↻ sáb 09:03$/)).toBeTruthy()
  expect(await m.texto(160, /^sáb 09:03$/)).toBeTruthy()
  await $.command.run({ command: 'gvterm-lang', args: 'en' } as any)
  await m.turno()
  expect(await m.texto(160, /^↻ Sat 09:03$/)).toBeTruthy()
  expect(await m.texto(160, /^Sat 09:03$/)).toBeTruthy()
})

test('T66: una que se repite avanza a su siguiente salto con su desfase, también varios saltos de golpe', async ($, on) => {
  const f = encajeCron('*/5 * * * *', T0)!
  const m = montar($, on, { CronCreate: { id: 'c1', recurring: true, nextFireAt: f + 2 * MIN } })
  await $.tool.call({ tool: 'CronCreate', cron: '*/5 * * * *', prompt: 'Cada cinco' } as any)
  await m.turno()
  expect(await m.texto(160, new RegExp(`^↻ ${cuandoSalta(f + 2 * MIN, T0)}$`))).toBeTruthy()
  await m.reloj.advance(60 * MIN) // pasan doce saltos
  await m.turno()
  const ahora = T0 + 60 * MIN
  const siguiente = encajeCron('*/5 * * * *', ahora - 2 * MIN)! + 2 * MIN
  expect(siguiente).toBeGreaterThan(ahora)
  expect(await m.texto(160, new RegExp(`^↻ ${cuandoSalta(siguiente, ahora)}$`))).toBeTruthy()
  expect(await m.texto(160, /^↻$/)).toBeFalsy()
})

test('T66: una expresión que no entiende deja la fila en «↻» sin hora, sin excepción', async ($, on) => {
  const m = montar($, on, { CronCreate: { id: 'c1', recurring: true, nextFireAt: T0 + 5 * MIN } })
  await $.tool.call({ tool: 'CronCreate', cron: 'cada rato', prompt: 'Rara' } as any)
  await m.reloj.advance(10 * MIN)
  await m.turno()
  expect(await m.texto(160, /^Rara$/)).toBeTruthy()
  expect(await m.texto(160, /^↻$/)).toBeTruthy()
})

test('T66: CronList corrige salta (y el cron que falte) y el desfase para los saltos siguientes', async ($, on) => {
  const salidas: Record<string, any> = { CronCreate: { id: 'c1', recurring: true, nextFireAt: T0 + 5 * MIN } }
  const m = montar($, on, salidas)
  await $.tool.call({ tool: 'CronCreate', prompt: 'Sin cron' } as any)
  await m.turno()
  expect(await m.texto(160, /^↻ en 5m$/)).toBeTruthy()
  const f = encajeCron('*/10 * * * *', T0)!
  salidas.CronList = { jobs: [{ id: 'c1', cron: '*/10 * * * *', recurring: true, nextFireAt: f + 3 * MIN }] }
  await $.tool.call({ tool: 'CronList' } as any)
  await m.turno()
  expect(await m.texto(160, new RegExp(`^↻ en ${Math.ceil((f + 3 * MIN - T0) / MIN)}m$`))).toBeTruthy()
  // Con el cron y el desfase aprendidos, tras su salto avanza a +3 min sobre el siguiente encaje.
  await m.reloj.advance(f + 4 * MIN - T0)
  await m.turno()
  const ahora = f + 4 * MIN
  const sig = f + 10 * MIN + 3 * MIN
  expect(await m.texto(160, new RegExp(`^↻ en ${Math.ceil((sig - ahora) / MIN)}m$`))).toBeTruthy()
})

test('T66: desfaseCron en un cron de 1 min con el salto dentro de la ventana de jitter da +30 s, sin mirar la hora', () => {
  const M = 17 * MIN
  expect(desfaseCron('* * * * *', M + 30_000)).toBe(30_000)
  expect(desfaseCron('* * * * *', M)).toBe(0)
  expect(desfaseCron('*/10 * * * *', L(2026, 12, 20, 10, 10) + 3 * MIN)).toBe(3 * MIN)
  expect(desfaseCron('0 9 * * *', L(2026, 12, 20, 12, 0))).toBeUndefined() // a más de 30 min del encaje
  expect(desfaseCron(undefined, M)).toBeUndefined()
})

test('T66: session_crons ausente no toca nada; vacío oculta las de CronCreate pero no los despertares', async ($, on) => {
  const m = montar($, on, { CronCreate: { id: 'c1', recurring: true, nextFireAt: T0 + 5 * MIN }, ScheduleWakeup: { scheduledFor: T0 + 20 * MIN } })
  const p = parada($, on)
  await $.tool.call({ tool: 'CronCreate', cron: '*/5 * * * *', prompt: 'De CronCreate' } as any)
  await $.tool.call({ tool: 'ScheduleWakeup', reason: 'Despierta' } as any)
  await p.stop({})
  await m.turno()
  expect(await m.texto(160, /^De CronCreate$/)).toBeTruthy()
  await p.stop({ session_crons: [] })
  await m.turno()
  expect(await m.texto(160, /^De CronCreate$/)).toBeFalsy()
  expect(await m.texto(160, /^Despierta$/)).toBeTruthy()
  expect(m.toasts.length).toBe(0)
})

test('T66: session_crons, una recurring sin fila entra con su hora; una de un salto sin fila no; también en SubagentStop', async ($, on) => {
  const m = montar($, on)
  const p = parada($, on)
  await p.stop({ session_crons: [
    { id: 'r1', schedule: '*/10 * * * *', recurring: true, prompt: 'Un loop\nsegunda línea' },
    { id: 'u1', schedule: '*/10 * * * *', recurring: false, prompt: 'De un salto' },
  ] })
  await m.turno()
  const hora = encajeCron('*/10 * * * *', T0)!
  expect(await m.texto(160, /^Un loop$/)).toBeTruthy()
  expect(await m.texto(160, new RegExp(`^↻ en ${Math.ceil((hora - T0) / MIN)}m$`))).toBeTruthy()
  expect(await m.texto(160, /^De un salto$/)).toBeFalsy()
  await p.subStop({ agent_id: 'ag', session_crons: [{ id: 'r2', schedule: 'rara', recurring: true, prompt: 'Sin hora' }, { id: 'r1', schedule: '*/10 * * * *', recurring: true, prompt: 'Un loop' }] })
  await m.turno()
  expect(await m.texto(160, /^Sin hora$/)).toBeTruthy()
  expect(await m.texto(160, /^↻$/)).toBeTruthy()
  expect(await m.texto(160, /^Un loop$/)).toBeTruthy()
})

// ── T86: huecos de tests de encajeCron ──
test('T86: encajeCron, 0 0 29 2 * da 2028-02-29 desde diciembre de 2027', () => {
  expect(encajeCron('0 0 29 2 *', L(2027, 12, 20))).toBe(L(2028, 2, 29, 0, 0))
})

test('T86: encajeCron, */n en el día del mes con el día de la semana restringido, 5/20 y 5-7 en la semana', () => {
  // `*/10` empieza por «*»: el día del mes cuenta como libre y se exigen los dos (días 1, 11, 21 y 31).
  expect(encajeCron('0 9 */10 * 1', BASE)).toBe(L(2026, 12, 21, 9, 0)) // lunes y día 21
  expect(encajeCron('0 9 */10 * 4', BASE)).toBe(L(2026, 12, 31, 9, 0)) // jueves y día 31
  expect(encajeCron('5/20 * * * *', BASE)).toBe(L(2026, 12, 20, 10, 5))
  expect(encajeCron('5/20 * * * *', L(2026, 12, 20, 10, 5))).toBe(L(2026, 12, 20, 10, 25))
  expect(encajeCron('5/20 * * * *', L(2026, 12, 20, 10, 45))).toBe(L(2026, 12, 20, 11, 5))
  expect(encajeCron('0 9 * * 5-7', BASE)).toBe(L(2026, 12, 25, 9, 0)) // vie, sáb y dom (7)
  expect(encajeCron('0 9 * * 5-7', L(2026, 12, 25, 9, 0))).toBe(L(2026, 12, 26, 9, 0))
})

test('T86: encajeCron, 0 0 31 * * se salta los meses de 30 días', () => {
  expect(encajeCron('0 0 31 * *', L(2026, 4, 1))).toBe(L(2026, 5, 31, 0, 0))
  expect(encajeCron('0 0 31 * *', L(2026, 11, 1))).toBe(L(2026, 12, 31, 0, 0))
})

test('T86: encajeCron, un `desde` con segundos da siempre un minuto posterior', () => {
  expect(encajeCron('* * * * *', BASE + 30_000)).toBe(L(2026, 12, 20, 10, 1))
  expect(encajeCron('* * * * *', BASE + 59_999)).toBe(L(2026, 12, 20, 10, 1))
  expect(encajeCron('0 10 * * *', BASE + 30_000)).toBe(L(2026, 12, 21, 10, 0))
  expect(encajeCron('1 10 * * *', BASE + 30_000)).toBe(L(2026, 12, 20, 10, 1))
})

// El retroceso de hora de otoño en Madrid (2026-10-25: a las 03:00 CEST vuelven a ser las 02:00 CET). La zona se inyecta: una
// «Madrid 2026» fija (CET = UTC+1; CEST = UTC+2 entre 2026-03-29 01:00 UTC y 2026-10-25 01:00 UTC), así que corre igual en
// cualquier zona de la máquina. En la hora repetida, `instante` da el primero (CEST), como `new Date(...)` en Madrid.
const CEST_DESDE = Date.UTC(2026, 2, 29, 1, 0), CEST_HASTA = Date.UTC(2026, 9, 25, 1, 0)
const desfaseMadrid = (ms: number) => (ms >= CEST_DESDE && ms < CEST_HASTA ? 2 : 1) * 3_600_000
const MADRID: ZonaCron = {
  partes(ms) {
    const d = new Date(ms + desfaseMadrid(ms))
    return { año: d.getUTCFullYear(), mes: d.getUTCMonth() + 1, dia: d.getUTCDate(), hora: d.getUTCHours(), min: d.getUTCMinutes(), sem: d.getUTCDay() }
  },
  instante(año, mes, dia, hora, min) {
    const pared = Date.UTC(año, mes - 1, dia, hora, min)
    for (const h of [2, 1]) {
      const t = pared - h * 3_600_000
      if (t + desfaseMadrid(t) === pared) return t
    }
    return pared - 3_600_000 // la hora que no existe en primavera: se lee en CET, como `new Date` (02:30 → 03:30 CEST)
  },
}
test('T86: encajeCron no devuelve un instante <= desde en el retroceso de hora de otoño', () => {
  const U = (h: number, m: number) => Date.UTC(2026, 9, 25, h, m)
  // 02:45 CEST (00:45 UTC) → el siguiente «30 2» es el de las 02:30 CET (01:30 UTC), no uno anterior.
  expect(encajeCron('30 2 * * *', U(0, 45), MADRID)).toBe(U(1, 30))
  // 02:45 CET (01:45 UTC) ya pasó los dos: el siguiente es el del día 26 (02:30 CET).
  expect(encajeCron('30 2 * * *', U(1, 45), MADRID)).toBe(Date.UTC(2026, 9, 26, 1, 30))
  for (let m = U(-1, 0); m < U(5, 0); m += 60_000) {
    for (const c of ['* * * * *', '30 2 * * *', '*/7 * * * *', '0 * * * *']) {
      const f = encajeCron(c, m, MADRID)
      expect(f === undefined || f > m).toBe(true)
    }
  }
})

test('T87: una programada lejana y recurrente no ensancha Tiempo a poco ancho; con sitio, lleva el día de la semana', async ($, on) => {
  const salta = L(1970, 1, 9, 9, 3)
  const m = montar($, on, { CronCreate: { id: 'c1', recurring: true, nextFireAt: salta } })
  await $.tool.call({ tool: 'CronCreate', cron: '3 9 9 1 *', prompt: 'Revisa el CI de la rama y avisa por el Buzón si algo falla' } as any)
  await m.turno()
  const medir = async (cols: number) => {
    const v = await $.ui.mount(pane(cols))
    const ancho = ((await v.find({ key: 'tiempo' } as any)) as any).props.width as number
    const l = ((await v.findAll({ type: 'Text' })) as any[]).map(x => x.text as string)
    await v.unmount()
    return { ancho, l }
  }
  const poco = await medir(56)
  expect(poco.l).toContain('↻ 9 09:03')
  expect(poco.ancho).toBe('↻ 9 09:03'.length)
  const sobra = await medir(160)
  expect(sobra.l).toContain('↻ vie 9 09:03')
  expect(sobra.ancho).toBe('↻ vie 9 09:03'.length)
})

test('T91: desde 96 columnas, con la descripción cortada, la programada lejana tampoco lleva el día de la semana', async ($, on) => {
  const m = montar($, on, { CronCreate: { id: 'c1', recurring: true, nextFireAt: L(1970, 1, 9, 9, 3) } })
  await $.tool.call({ tool: 'CronCreate', cron: '3 9 9 1 *', prompt: 'Revisa el CI de la rama y avisa por el Buzón si algo falla' } as any)
  await m.turno()
  const v = await $.ui.mount(pane(96))
  const l = ((await v.findAll({ type: 'Text' })) as any[]).map(x => x.text as string)
  await v.unmount()
  expect(l).toContain('↻ 9 09:03')
})
