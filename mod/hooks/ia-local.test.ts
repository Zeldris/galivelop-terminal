import { expect, mock } from 'claude-code/testing'
import { test } from './plazo'
import { anchoTexto, cerrarHuerfanas, cortar, descargaIA, filasIA, hostOllama, modelosDe, palabrasDe, usoIA } from './register'

// T23 parte 1: los Modelos de IA locales (Ollama, llama.cpp, LM Studio) en la Tabla de trabajo en segundo plano.

const T0 = 1_000_000
const pane = (cols = 160) => ({ plugin: 'gvterm', component: 'Pane', requestId: 'gvterm', surface: 'terminal',
  props: { title: 'x', isFocused: false, bodyColumns: cols, placement: 'full', scroll: { offset: 0, bodyRows: 60 }, view: {} } }) as any

type Resp = { exitCode?: number; stdout?: string } | 'throw'

// `servidores` dice qué contesta curl a cada URL (por trozo de la URL); lo que no está, no contesta (exit 7).
// `maquina`: lo que contesta la lectura de la Máquina (por omisión, nada).
function montar($: any, on: any, servidores: Record<string, Resp>, env: Record<string, string> = {}, lento: Promise<void> | null = null, maquina = '') {
  const reloj = mock.clock(on, { now: T0 })
  const urls: string[] = []
  const asked: number[] = []
  let open = false
  on('command.register', () => ({ value: { command: 'gvterm' } }))
  on('store.get', () => ({ value: 'es' }) as any)
  on('env.get', (_: any, e: any) => ({ value: env[e.name] }) as any)
  on('ui.open', (_: any, e: any) => { asked.push(e.rows); open = true; return { value: { isPlaced: true } } })
  on('ui.panes', () => ({ value: open ? [{ id: 'gvterm' }] : [] }) as any)
  on('ui.close', () => ({ value: undefined }) as any)
  on('ui.invalidate', () => ({ value: undefined }) as any)
  on('ui.toast', () => ({ value: undefined }) as any)
  on('agent.list', () => ({ value: [] }) as any)
  on('process.run', async (_: any, e: any) => {
    const c = JSON.stringify(e)
    // La Línea de estado solo se pinta con Proyecto.
    if (c.includes('"--show-toplevel"')) return { value: { exitCode: 0, stdout: '/repo/demo\n', stderr: '' } } as any
    if (!c.includes('"curl"')) return { value: { exitCode: 0, stdout: c.includes('/proc/meminfo') ? maquina : '', stderr: '' } } as any
    const url = /"(https?:[^"]+)"/.exec(c)?.[1] ?? ''
    urls.push(url)
    const clave = Object.keys(servidores).find(k => url.includes(k))
    const r = clave ? servidores[clave] : { exitCode: 7, stdout: '' }
    if (lento) await lento
    if (r === 'throw') throw new Error('sin curl')
    return { value: { exitCode: r.exitCode ?? 0, stdout: r.stdout ?? '', stderr: '' } } as any
  })
  on('turn.complete', () => ({ text: '' }) as any)
  const herr: { espera: Promise<void> | null; result: any } = { espera: null, result: {} }
  on('tool.call', async () => { if (herr.espera) await herr.espera; return { result: herr.result } as any })
  on('prompt.submit', (_: any, e: any) => ({ text: e.text }) as any)
  const turno = () => $.turn.complete({ answer: '' } as any)
  const texto = async (re: RegExp) => {
    const v = await $.ui.mount(pane())
    const found: any = await v.find({ type: 'Text', text: re })
    await v.unmount()
    return found
  }
  const abrir = () => $.command.run({ command: 'gvterm', args: '' } as any)
  const fin = (id: string) => $.prompt.submit({ origin: { kind: 'task-notification' }, text:
    `<task-notification>\n<task-id>${id}</task-id>\n<tool-use-id>toolu_1</tool-use-id>\n<output-file>/tmp/x</output-file>\n<status>completed</status>\n<summary>ok</summary>\n</task-notification>` } as any)
  return { reloj, urls, asked, turno, texto, abrir, herr, fin }
}

const OLLAMA = { stdout: JSON.stringify({ models: [{ name: 'llama3:8b' }, { name: 'qwen2.5:7b' }] }) }

test('Ollama con dos modelos: dos filas en reposo, con tipo y modelo', async ($, on) => {
  const m = montar($, on, { ':11434/api/ps': OLLAMA })
  await m.turno()
  expect(await m.texto(/^llama3:8b$/)).toBeTruthy()
  expect(await m.texto(/^qwen2\.5:7b$/)).toBeTruthy()
  expect(await m.texto(/^ollama$/)).toBeTruthy()
  expect(await m.texto(/^◌ reposo$/)).toBeTruthy()
  expect(await m.texto(/SEGUNDO PLANO/)).toBeTruthy()
})

test('llama-server: el modelo de data[0].id, con su tipo', async ($, on) => {
  const m = montar($, on, { ':8080/v1/models': { stdout: JSON.stringify({ data: [{ id: 'gemma-2b.gguf' }] }) } })
  await m.turno()
  expect(await m.texto(/^gemma-2b\.gguf$/)).toBeTruthy()
  expect(await m.texto(/^llama\.cpp$/)).toBeTruthy()
})

test('LM Studio: solo los modelos cargados', async ($, on) => {
  const m = montar($, on, { ':1234/api/v0/models': { stdout: JSON.stringify({ data: [
    { id: 'cargado-1', state: 'loaded' }, { id: 'sin-cargar', state: 'not-loaded' }] }) } })
  await m.turno()
  expect(await m.texto(/^cargado-1$/)).toBeTruthy()
  expect(await m.texto(/^lm studio$/)).toBeTruthy()
  expect(await m.texto(/sin-cargar/)).toBeFalsy()
})

test('los modelos no cuentan como activos: ni Agentes de MÁQUINA ni «en marcha»', async ($, on) => {
  const m = montar($, on, { ':11434/api/ps': OLLAMA })
  await m.turno()
  expect(await m.texto(/en marcha/)).toBeFalsy()
  expect(await m.texto(/^ninguno$/)).toBeTruthy()
})

test('sin ningún servidor: sin tabla ni errores', async ($, on) => {
  const m = montar($, on, {})
  await m.turno()
  expect(await m.texto(/SEGUNDO PLANO/)).toBeFalsy()
})

const sinFilas = (r: Resp) => async ($: any, on: any) => {
  const m = montar($, on, { ':11434/api/ps': r })
  await m.turno()
  expect(await m.texto(/SEGUNDO PLANO/)).toBeFalsy()
}
test('curl con exit distinto de 0: sin filas', sinFilas({ exitCode: 7 }))
test('sin curl (process.run lanza): sin filas', sinFilas('throw'))
test('JSON roto: sin filas', sinFilas({ stdout: '<html>' }))
test('JSON de otra forma: sin filas', sinFilas({ stdout: '{"models": 3}' }))
test('JSON null: sin filas', sinFilas({ stdout: 'null' }))

test('un servidor que no contesta no se vuelve a mirar antes de 60 s; después sí', async ($, on) => {
  const m = montar($, on, {})
  await m.turno()
  const en = (p: string) => m.urls.filter(u => u.includes(p)).length
  expect(en(':11434')).toBe(1)
  await m.reloj.advance(10_000); await m.turno()
  await m.reloj.advance(40_000); await m.turno()
  expect(en(':11434')).toBe(1)
  await m.reloj.advance(10_001); await m.turno()
  expect(en(':11434')).toBe(2)
})

test('un servidor que contesta se mira en cada refresco', async ($, on) => {
  const m = montar($, on, { ':11434/api/ps': OLLAMA })
  await m.turno()
  await m.reloj.advance(10_000); await m.turno()
  expect(m.urls.filter(u => u.includes(':11434')).length).toBe(2)
})

test('refrescos seguidos con el mismo reloj: un solo curl por servidor', async ($, on) => {
  const m = montar($, on, { ':11434/api/ps': OLLAMA })
  await m.turno()
  await m.turno()
  await m.turno()
  expect(m.urls.filter(u => u.includes(':11434')).length).toBe(1)
  expect(m.urls.length).toBe(3) // uno por servidor
  expect(await m.texto(/^llama3:8b$/)).toBeTruthy() // lo último sigue pintado
})

test('un modelo que el siguiente sondeo ya no devuelve desaparece', async ($, on) => {
  const srv: Record<string, Resp> = { ':11434/api/ps': OLLAMA }
  const m = montar($, on, srv)
  await m.turno()
  expect(await m.texto(/^qwen2\.5:7b$/)).toBeTruthy()
  srv[':11434/api/ps'] = { stdout: JSON.stringify({ models: [{ name: 'llama3:8b' }] }) }
  await m.reloj.advance(10_000); await m.turno()
  expect(await m.texto(/^qwen2\.5:7b$/)).toBeFalsy()
  expect(await m.texto(/^llama3:8b$/)).toBeTruthy()
  srv[':11434/api/ps'] = { stdout: JSON.stringify({ models: [] }) }
  await m.reloj.advance(10_000); await m.turno()
  expect(await m.texto(/SEGUNDO PLANO/)).toBeFalsy()
})

test('OLLAMA_HOST decide la URL de Ollama', async ($, on) => {
  const m = montar($, on, { 'miservidor:9999/api/ps': OLLAMA }, { OLLAMA_HOST: 'http://miservidor:9999' })
  await m.turno()
  expect(m.urls).toContain('http://miservidor:9999/api/ps')
  expect(await m.texto(/^llama3:8b$/)).toBeTruthy()
})

test('hostOllama: host:port, con esquema, solo host, 0.0.0.0 y vacío', () => {
  expect(hostOllama(undefined)).toBe('http://127.0.0.1:11434')
  expect(hostOllama('')).toBe('http://127.0.0.1:11434')
  expect(hostOllama('  ')).toBe('http://127.0.0.1:11434')
  expect(hostOllama('otra:5555')).toBe('http://otra:5555')
  expect(hostOllama('http://otra:5555')).toBe('http://otra:5555')
  expect(hostOllama('http://otra:5555/')).toBe('http://otra:5555')
  expect(hostOllama('https://otra')).toBe('https://otra:11434')
  expect(hostOllama('otra')).toBe('http://otra:11434')
  expect(hostOllama('0.0.0.0')).toBe('http://127.0.0.1:11434')
  expect(hostOllama('0.0.0.0:7000')).toBe('http://127.0.0.1:7000')
  expect(hostOllama('http://0.0.0.0:7000')).toBe('http://127.0.0.1:7000')
})

test('modelosDe entiende cada servidor y descarta lo raro', () => {
  const nombres = (s: any, j: string) => modelosDe(s, j)?.map(m => m.modelo)
  expect(nombres('ollama', '{"models":[{"name":"a"},{"name":3},{}]}')).toEqual(['a'])
  expect(nombres('llama.cpp', '{"data":[{"id":"m"},{"id":"n"}]}')).toEqual(['m'])
  expect(nombres('llama.cpp', '{"data":[]}')).toEqual([])
  expect(nombres('lm studio', '{"data":[{"id":"x","state":"loaded"},{"id":"y"}]}')).toEqual(['x'])
  expect(modelosDe('ollama', 'no json')).toBeNull()
  expect(modelosDe('lm studio', '[]')).toBeNull()
})

test('filasIA ordena por servidor y modelo y deja vacío lo que no es suyo', () => {
  const f = filasIA([
    { servidor: 'ollama', modelo: 'z' }, { servidor: 'lm studio', modelo: 'b' },
    { servidor: 'ollama', modelo: 'a' }, { servidor: 'llama.cpp', modelo: 'q' },
  ], { tipo: s => s, reposo: { icono: '◌', texto: 'reposo', color: 'c' } })
  expect(f.map(x => x.tipo + '/' + x.modelo)).toEqual(['llama.cpp/q', 'lm studio/b', 'ollama/a', 'ollama/z'])
  expect(f[0]).toMatchObject({ desc: '', tiempo: '', tokens: '', coste: '', estado: { texto: 'reposo' } })
})

// ── Parte 2: la acción de la sesión ─────────────────────────────────────────────────────

test('palabrasDe: comillas, && ; | y saltos de línea', () => {
  expect(palabrasDe(`cd x && ollama run m "hola mundo" ; echo 'a b'`)).toEqual([['cd', 'x'], ['ollama', 'run', 'm', 'hola mundo'], ['echo', 'a b']])
  expect(palabrasDe('a | b\nc')).toEqual([['a'], ['b'], ['c']])
  expect(palabrasDe(`x "a \\"b\\" c"`)).toEqual([['x', 'a "b" c']])
  expect(palabrasDe(`echo ''`)).toEqual([['echo', '']])
})

// T32: `"$(cat <<'EOF' … EOF)"`: el cuerpo del heredoc, con comillas sueltas, no descuadra el resto.
test('palabrasDe: heredoc dentro de «$(…)» entre comillas dobles', () => {
  const sigue = [['ollama', 'run', 'm1']]
  // delimitador entre comillas simples y comilla doble suelta en el cuerpo
  expect(palabrasDe(`echo "$(cat <<'EOF'\ndice "hola\nEOF\n)" && ollama run m1`)).toEqual([['echo', `$(cat <<'EOF'\ndice "hola\nEOF\n)`], ...sigue])
  // delimitador sin comillas y apóstrofo en el cuerpo
  expect(palabrasDe(`echo "$(cat <<EOF\nit's "x\nEOF\n)" && ollama run m1`)[1]).toEqual(sigue[0])
  // «<<-» con tabuladores antes del delimitador
  expect(palabrasDe(`echo "$(cat <<-EOF\n\ta " b\n\tEOF\n)" && ollama run m1`)[1]).toEqual(sigue[0])
  // dos heredoc en la misma sustitución
  expect(palabrasDe(`echo "$(cat <<A; cat <<'B'\n" uno\nA\n" dos\nB\n)" && ollama run m1`)[1]).toEqual(sigue[0])
  // «$(» anidado, con su heredoc dentro
  expect(palabrasDe(`echo "$(echo $(cat <<'EOF'\n" x\nEOF\n))" && ollama run m1`)[1]).toEqual(sigue[0])
  // comillas dobles y paréntesis dentro de la sustitución, sin heredoc
  expect(palabrasDe(`echo "$(echo "a)" ')')" && ollama run m1`)[1]).toEqual(sigue[0])
  // sin cerrar: no se cuelga y lo que hay sigue en una sola palabra
  expect(palabrasDe(`echo "$(cat <<'EOF'\ncuerpo`)).toEqual([['echo', `$(cat <<'EOF'\ncuerpo`]])
  // «<<<» no abre un heredoc, aunque haya un salto de línea dentro
  expect(palabrasDe(`echo "$(cat <<< foo\necho hi)" && ollama run m1`)[1]).toEqual(sigue[0])
  // un apóstrofo en un comentario «#» de la sustitución no abre una comilla
  expect(palabrasDe(`echo "$(echo a # it's\n)" && ollama run m1`)[1]).toEqual(sigue[0])
  // el uso de IA tras la sustitución se ve
  expect(usoIA(`echo "$(cat <<'EOF'\ndice "hola\nEOF\n)" && ollama run m1 "p"`)).toEqual({ servidor: 'ollama', modelo: 'm1', prompt: 'p' })
})

test('usoIA: ollama run y generate, con prompt, con flags, tras cd y con env', () => {
  expect(usoIA('ollama run llama3 "di hola"')).toEqual({ servidor: 'ollama', modelo: 'llama3', prompt: 'di hola' })
  expect(usoIA('cd /tmp && ollama generate qwen2.5:7b hola mundo')).toEqual({ servidor: 'ollama', modelo: 'qwen2.5:7b', prompt: 'hola mundo' })
  expect(usoIA('ollama run --keepalive 5m --verbose m1')).toEqual({ servidor: 'ollama', modelo: 'm1', prompt: null })
  expect(usoIA("OLLAMA_HOST=x /usr/bin/ollama run m2 'p'")).toEqual({ servidor: 'ollama', modelo: 'm2', prompt: 'p' })
  expect(usoIA('sudo ollama run m3')?.modelo).toBe('m3')
})

test('usoIA: curl a un puerto de servidor con JSON: modelo y prompt', () => {
  const ol = usoIA(`curl -s localhost:11434/api/generate -d '{"model":"llama3","prompt":"hola"}'`)
  expect(ol).toEqual({ servidor: 'ollama', modelo: 'llama3', prompt: 'hola' })
  const chat = usoIA(`curl http://127.0.0.1:1234/v1/chat/completions -H 'Content-Type: application/json' --data-raw '{"model":"qwen","messages":[{"role":"user","content":"a"},{"role":"assistant","content":"b"},{"role":"user","content":"ultimo"}]}'`)
  expect(chat).toEqual({ servidor: 'lm studio', modelo: 'qwen', prompt: 'ultimo' })
  const ll = usoIA(`curl http://localhost:8080/completion --json '{"prompt":"x"}'`)
  expect(ll).toEqual({ servidor: 'llama.cpp', modelo: null, prompt: 'x' })
  expect(usoIA(`curl http://localhost:8080/v1/chat/completions -d='{"messages":[{"content":[{"type":"text","text":"partes"}]}]}'`)?.prompt).toBe(null)
  expect(usoIA(`curl http://localhost:8080/v1/chat/completions --data='{"messages":[{"content":[{"type":"text","text":"partes"}]}]}'`)?.prompt).toBe('partes')
})

test('usoIA: el puerto de Ollama sale de OLLAMA_HOST', () => {
  const o = { url: 'http://h:9999', puerto: 9999 }
  expect(usoIA(`curl http://h:9999/api/generate -d '{"model":"m"}'`, o)?.servidor).toBe('ollama')
  expect(usoIA(`curl http://localhost:9999/api/generate -d '{"model":"m"}'`, o)?.servidor).toBe('ollama')
  expect(usoIA(`curl http://h:9999/api/generate -d '{"model":"m"}'`)).toBeNull()
})

test('usoIA: lo que no es de IA no cuenta', () => {
  expect(usoIA('echo ollama run llama3')).toBeNull()
  expect(usoIA('ollama list')).toBeNull()
  expect(usoIA('ollama run')).toBeNull()
  expect(usoIA(`curl http://localhost:3000/api -d '{"model":"m"}'`)).toBeNull()
  expect(usoIA('curl https://example.com')).toBeNull()
  expect(usoIA('ls -la')).toBeNull()
  expect(usoIA(`curl localhost:11434/api/generate -d 'no json'`)).toEqual({ servidor: 'ollama', modelo: null, prompt: null })
})

const llamar = ($: any, command: string, extra: any = {}) => $.tool.call({ tool: 'Bash', command, ...extra } as any)

test('Bash a un modelo cargado: su prompt en Descripción, Tiempo, y en reposo al volver', async ($, on) => {
  const m = montar($, on, { ':11434/api/ps': OLLAMA })
  await m.turno()
  await llamar($, 'ollama run llama3:8b "resume esto"')
  await m.reloj.advance(75_000)
  await m.turno()
  expect(await m.texto(/^resume esto$/)).toBeTruthy()
  expect(await m.texto(/^1m15$/)).toBeTruthy()
  expect(await m.texto(/^◌ reposo$/)).toBeTruthy()
  expect(await m.texto(/^● trabaja$/)).toBeFalsy()
})

test('sin prompt en el comando, la Descripción es el comando', async ($, on) => {
  const m = montar($, on, { ':11434/api/ps': OLLAMA })
  await m.turno()
  await llamar($, 'ollama run llama3:8b < entrada.txt')
  await m.turno()
  expect(await m.texto(/^ollama run llama3:8b < entrada\.txt$/)).toBeTruthy()
})

test('«trabaja» mientras dura la llamada en primer plano', async ($, on) => {
  const m = montar($, on, { ':11434/api/ps': OLLAMA })
  await m.turno()
  let suelta!: () => void
  m.herr.espera = new Promise<void>(r => { suelta = r })
  const p = llamar($, 'ollama run llama3:8b "largo"')
  await m.reloj.advance(1)
  await m.turno()
  expect((await m.texto(/^● trabaja$/))?.props.color).toBe('#1aa6df')
  suelta()
  await p
  await m.turno()
  expect(await m.texto(/^● trabaja$/)).toBeFalsy()
  expect(await m.texto(/^largo$/)).toBeTruthy()
})

test('un subagente lleva «↳ » y la llamada sin modelo conocido no toca ninguna fila', async ($, on) => {
  const m = montar($, on, { ':11434/api/ps': OLLAMA })
  await m.turno()
  await llamar($, 'ollama run qwen2.5:7b "desde un agente"', { agentId: 'ag1' })
  await llamar($, `curl localhost:11434/api/generate -d '{"prompt":"sin modelo"}'`)
  await llamar($, 'ollama run otro-no-cargado "x"')
  await m.turno()
  expect(await m.texto(/^↳ desde un agente$/)).toBeTruthy()
  expect(await m.texto(/sin modelo|otro-no-cargado|^x$/)).toBeFalsy()
})

test('llama-server: sin "model" en el JSON, el único que sirve', async ($, on) => {
  const m = montar($, on, { ':8080/v1/models': { stdout: JSON.stringify({ data: [{ id: 'gemma.gguf' }] }) } })
  await m.turno()
  await llamar($, `curl http://127.0.0.1:8080/completion -d '{"prompt":"hola gemma"}'`)
  await m.turno()
  expect(await m.texto(/^hola gemma$/)).toBeTruthy()
})

test('en segundo plano: «trabaja» mientras su fila del registro siga en marcha', async ($, on) => {
  const m = montar($, on, { ':11434/api/ps': OLLAMA })
  await m.turno()
  m.herr.result = { backgroundTaskId: 'b9' }
  await llamar($, 'ollama run llama3:8b "tarea larga" &')
  await m.turno()
  expect(await m.texto(/^● trabaja$/)).toBeTruthy()
  expect(await m.texto(/^shell$/)).toBeTruthy() // Q-119: el shell sigue saliendo como shell
  await m.fin('b9')
  await m.turno()
  expect(await m.texto(/^● trabaja$/)).toBeFalsy()
  expect(await m.texto(/^tarea larga$/)).toBeTruthy()
})

test('la acción de un modelo no cargado no pinta fila, y vuelve si se carga', async ($, on) => {
  const srv: Record<string, Resp> = { ':11434/api/ps': { stdout: '{"models":[]}' } }
  const m = montar($, on, srv)
  await m.turno()
  await llamar($, 'ollama run llama3:8b "guardada"')
  await m.turno()
  expect(await m.texto(/guardada/)).toBeFalsy()
  srv[':11434/api/ps'] = OLLAMA
  await m.reloj.advance(10_000); await m.turno()
  expect(await m.texto(/^guardada$/)).toBeTruthy()
})

test('la acción guardada sobrevive: «llama3» y «llama3:latest» son el mismo modelo de Ollama', async ($, on) => {
  const m = montar($, on, { ':11434/api/ps': { stdout: '{"models":[{"name":"llama3:latest"}]}' } })
  await m.turno()
  await llamar($, 'ollama run llama3 "corto"')
  await m.turno()
  expect(await m.texto(/^corto$/)).toBeTruthy()
})

test('filasIA con acción: descripción, «↳ », tiempo y estado trabajando', () => {
  const ctx = { tipo: (s: string) => s, reposo: { icono: '◌', texto: 'reposo', color: 'r' }, trabajando: { icono: '●', texto: 'trabaja', color: 't' },
    ahora: 5000, duracion: (ms: number) => ms + 'ms', trabaja: (a: any) => a.fin === null }
  const f = filasIA([{ servidor: 'ollama', modelo: 'a:1' }, { servidor: 'ollama', modelo: 'b:1' }], { ...ctx, acciones: [
    { servidor: 'ollama', modelo: 'a:1', desc: 'p', agente: 'x', inicio: 1000, fin: null },
    { servidor: 'ollama', modelo: 'b:1', desc: 'q', inicio: 2000, fin: 3000 }] })
  expect(f[0]).toMatchObject({ desc: '↳ p', tiempo: '4000ms', estado: { texto: 'trabaja' } })
  expect(f[1]).toMatchObject({ desc: 'q', tiempo: '3000ms', estado: { texto: 'reposo' } })
})

// ── Arreglos de la revisión de fase 1 ───────────────────────────────────────────────────

test('el Panel pide filas para los modelos, aunque no haya más Trabajo', async ($, on) => {
  const srv: Record<string, Resp> = { ':11434/api/ps': { stdout: '{"models":[]}' } }
  const m = montar($, on, srv)
  await m.abrir()
  await m.turno()
  const sin = m.asked.at(-1)!
  srv[':11434/api/ps'] = { stdout: JSON.stringify({ models: [1, 2, 3, 4, 5].map(i => ({ name: 'm' + i })) }) }
  await m.reloj.advance(10_000); await m.turno()
  await m.reloj.advance(1); await m.turno()
  expect(m.asked.at(-1)).toBe(sin + 1) // en la General, el bloque Máquina es una fila
  await $.command.run({ command: 'gvterm', args: 'maquina' } as any)
  expect(m.asked.at(-1)).toBe(1 + 5 + 2 + 5) // en su Vista: columna (con «IA local»), separador, cabecera y una por modelo
  await $.command.run({ command: 'gvterm', args: 'general' } as any)
})

test('llama-server: el cliente manda su propio «model» y la fila es la del modelo cargado', async ($, on) => {
  const m = montar($, on, { ':8080/v1/models': { stdout: JSON.stringify({ data: [{ id: 'gemma.gguf' }] }) } })
  await m.turno()
  await llamar($, `curl http://localhost:8080/v1/chat/completions -d '{"model":"gpt-3.5-turbo","messages":[{"role":"user","content":"hola openai"}]}'`)
  await m.turno()
  expect(await m.texto(/^hola openai$/)).toBeTruthy()
})

test('usoIA: solo hosts locales (y el de OLLAMA_HOST) y la URL de verdad, no valores de opciones', () => {
  const d = `-d '{"model":"m","prompt":"p"}'`
  expect(usoIA(`curl http://192.0.2.20:8080/api/users ${d}`)).toBeNull()
  expect(usoIA(`curl https://api.example.com:1234/v1/x ${d}`)).toBeNull()
  expect(usoIA(`curl -x proxy:8080 https://example.com ${d}`)).toBeNull()
  expect(usoIA(`curl -u user:1234 https://example.com ${d}`)).toBeNull()
  expect(usoIA(`curl -x proxy:8080 http://localhost:1234/v1/x ${d}`)?.servidor).toBe('lm studio')
  expect(usoIA(`curl --url http://[::1]:8080/x ${d}`)?.servidor).toBe('llama.cpp')
  expect(usoIA(`curl http://0.0.0.0:11434/api/generate ${d}`)?.servidor).toBe('ollama')
})

test('refrescos a la vez: un solo curl por servidor', async ($, on) => {
  const m = montar($, on, { ':11434/api/ps': OLLAMA })
  await Promise.all([m.turno(), m.turno(), m.turno()])
  await m.reloj.advance(1)
  expect(m.urls.length).toBe(3)
})

test('un refresco no espera al sondeo: los ganchos no se frenan con un servidor lento', async ($, on) => {
  let liberar!: () => void
  const lento = new Promise<void>(r => { liberar = r })
  const m = montar($, on, { ':11434/api/ps': OLLAMA }, {}, lento)
  // El fallo que se busca es un gancho colgado para siempre (el sondeo no se libera hasta después): basta un plazo
  // amplio. Con 300 ms fallaba a veces sin fallo, por lo que tarda el primer turn.complete de un arnés nuevo (T45).
  const fin = await Promise.race([m.turno().then(() => 'hecho'), new Promise(r => setTimeout(() => r('colgado'), 4000))])
  liberar()
  expect(fin).toBe('hecho')
})

test('una acción de primer plano abierta que ninguna llamada viva cierra (recarga a mitad) se cierra; las vivas y las de segundo plano no', () => {
  const l = [
    { servidor: 'ollama', modelo: 'a', desc: 'x', inicio: 1, fin: null },
    { servidor: 'ollama', modelo: 'b:1', desc: 'y', inicio: 2, fin: null },
    { servidor: 'ollama', modelo: 'c', desc: 'z', inicio: 3, fin: null, tarea: 'b1' },
    { servidor: 'ollama', modelo: 'd', desc: 'w', inicio: 4, fin: 9 },
  ] as any[]
  const r = cerrarHuerfanas(l, new Set(['ollama/b:1@2']), 100)
  expect(r.map(x => x.fin)).toEqual([100, null, null, 9])
  expect(cerrarHuerfanas(r, new Set(['ollama/b:1@2']), 200)).toBe(r) // sin cambios, la misma lista
})

test('un prompt vacío deja el comando como Descripción', async ($, on) => {
  const m = montar($, on, { ':11434/api/ps': OLLAMA })
  await m.turno()
  await llamar($, `curl localhost:11434/api/generate -d '{"model":"llama3:8b","prompt":""}'`)
  await m.turno()
  expect(await m.texto(/^curl localhost:11434/)).toBeTruthy()
})

// ── T24: barrido de usoIA y del sondeo ──────────────────────────────────────────────────

const modeloDe = (c: string) => usoIA(c)?.modelo ?? null

test('T24 --think lleva valor por omisión: la palabra siguiente es el modelo', () => {
  expect(usoIA('ollama run --think qwen3 "hola"')).toEqual({ servidor: 'ollama', modelo: 'qwen3', prompt: 'hola' })
  expect(modeloDe('ollama run --think=false m1')).toBe('m1')
  expect(modeloDe('ollama run --format json m2')).toBe('m2')
})

test('T24 heredoc: su cuerpo no cuenta como acción', () => {
  for (const op of ["<<PAL", "<<-PAL", "<<- PAL", "<<'PAL'", '<<"PAL"', '<< PAL', "<< 'PAL'", '<<\\PAL'])
    expect([op, usoIA(`cat > f ${op}\nollama run x\nPAL`)]).toEqual([op, null])
  expect(usoIA('cat <<-PAL\n\tollama run x\n\tPAL')).toBeNull()
  expect(usoIA('cat <<PAL\n\tPAL\nollama run x\nPAL')).toBeNull() // sin «-», la línea con tabulador no cierra
  expect(usoIA('cat <<PAL\nollama run x')).toBeNull() // sin cerrar: llega al final
})

test('T24 heredoc: lo que sigue a su fin sí cuenta, también con dos en una línea', () => {
  expect(modeloDe('cat <<PAL > f\nx\nPAL\nollama run m1')).toBe('m1')
  expect(modeloDe('cat <<-PAL\n\tx\n\tPAL\nollama run m2')).toBe('m2')
  expect(modeloDe('cat <<A <<B\nollama run no\nA\nollama run no\nB\nollama run m3')).toBe('m3')
  expect(modeloDe('cat <<PAL; ollama run m4\nx\nPAL')).toBe('m4')
  expect(palabrasDe('cat <<PAL\nx\nPAL\nls')).toEqual([['cat', '<<PAL'], ['ls']])
})

test('T24 heredoc: «<<<», «<<» entre comillas, en aritmética o en un comentario no lo son', () => {
  expect(modeloDe('cat <<< hola\nollama run m1')).toBe('m1')
  expect(modeloDe('cat <<<hola\nollama run m2')).toBe('m2')
  expect(modeloDe('echo "<<PAL"\nollama run m3')).toBe('m3')
  expect(modeloDe("echo 'a <<PAL'\nollama run m4")).toBe('m4')
  expect(modeloDe('echo $((1<<2))\nollama run m5')).toBe('m5')
  expect(modeloDe('ls # ver <<PAL\nollama run m6')).toBe('m6')
})

test('T24 envoltorios con opciones: la llamada se apunta', () => {
  for (const env of ['timeout 60', 'timeout -k 5 60', 'timeout -k5 -s KILL 1m', 'timeout --signal=INT --kill-after 5 60',
    'timeout --foreground -v 60', 'timeout -vs INT 60', 'env', 'env X=y', 'env -i X=y Z=1', 'env - X=y', 'env -u X', 'env -uX',
    'env --unset X -C /tmp', 'env --chdir=/tmp -a n --', 'nice', 'nice -n 5', 'nice -n5', 'nice -5', 'nice --adjustment=5',
    'nice --adjustment 5', 'sudo', 'sudo -u x', 'sudo -ux', 'sudo -E -u x -g y', 'sudo -nu x', 'sudo --user x --preserve-env',
    'sudo --user=x X=y', 'sudo -p "clave: " --', '/usr/bin/sudo -u x /usr/bin/timeout 60', 'X=1 nohup nice -n 5 env -u A timeout 9'])
    expect([env, modeloDe(`${env} ollama run m`)]).toEqual([env, 'm'])
  expect(usoIA(`timeout 60 curl localhost:11434/api/generate -d '{"model":"m"}'`)?.modelo).toBe('m')
})

test('T24 envoltorios: el valor de una opción no es la orden, ni «sudo -l» la ejecuta', () => {
  expect(usoIA('sudo -u ollama run m')).toBeNull()
  expect(usoIA('env -u ollama run m')).toBeNull()
  expect(usoIA('timeout ollama run m')).toBeNull() // «ollama» ocupa el sitio de la duración
  expect(usoIA('sudo -l ollama run m')).toBeNull()
  expect(usoIA('sudo -e ollama run m')).toBeNull()
  expect(usoIA('timeout 60')).toBeNull()
  expect(usoIA('command -v ollama run m')).toBeNull()
})

test('T24 una palabra entre comillas que empieza por < o > no es una redirección', () => {
  expect(usoIA('ollama run m "<html> explica"')?.prompt).toBe('<html> explica')
  expect(usoIA("ollama run m '> cita'")?.prompt).toBe('> cita')
  expect(usoIA('ollama run m \\<b\\>')?.prompt).toBe('<b>')
  expect(usoIA('ollama run m ">" fin')?.prompt).toBe('> fin')
  expect(usoIA('ollama run m > "mi salida" 2>"otra"')).toEqual({ servidor: 'ollama', modelo: 'm', prompt: null })
  expect(usoIA("ollama run m <<'PAL'\nx\nPAL")).toEqual({ servidor: 'ollama', modelo: 'm', prompt: null })
})

test('T24 hostOllama: host vacío e IPv6', () => {
  expect(hostOllama(':11434')).toBe('http://127.0.0.1:11434')
  expect(hostOllama(':7000')).toBe('http://127.0.0.1:7000')
  expect(hostOllama('::1')).toBe('http://[::1]:11434')
  expect(hostOllama('[::1]')).toBe('http://[::1]:11434')
  expect(hostOllama('[::1]:99')).toBe('http://[::1]:99')
  expect(hostOllama('::')).toBe('http://[::1]:11434')
  expect(hostOllama('[::]')).toBe('http://[::1]:11434')
  expect(hostOllama('http://[::]:11434')).toBe('http://[::1]:11434')
  expect(hostOllama('https://fe80::2')).toBe('https://[fe80::2]:11434')
})

test('T24 un sondeo que falla una vez conserva las filas; al segundo fallo seguido se borran', async ($, on) => {
  const srv: Record<string, Resp> = { ':11434/api/ps': OLLAMA }
  const m = montar($, on, srv)
  const en = () => m.urls.filter(u => u.includes(':11434')).length
  const pasa = async (ms: number) => { await m.reloj.advance(ms); await m.turno(); await m.reloj.advance(1); await m.turno() }
  const fila = () => m.texto(/^llama3:8b$/)
  await m.turno()
  srv[':11434/api/ps'] = { exitCode: 28 }
  await pasa(10_000)
  expect(en()).toBe(2)
  expect(await fila()).toBeTruthy()
  await pasa(50_000) // la espera de 60 s tras un fallo sigue
  expect(en()).toBe(2)
  srv[':11434/api/ps'] = OLLAMA
  await pasa(10_000) // un acierto pone la cuenta a cero
  expect(en()).toBe(3)
  srv[':11434/api/ps'] = { exitCode: 28 }
  await pasa(10_000)
  expect(await fila()).toBeTruthy()
  await pasa(60_000)
  expect(en()).toBe(5)
  expect(await fila()).toBeFalsy()
})

test('T24 aritmética con paréntesis anidados: su «<<» no abre un heredoc', () => {
  expect(modeloDe('echo $(( (a+(b*2)) << 1 ))\nollama run m1')).toBe('m1')
  expect(modeloDe('(( x = ((1)) << 2 )); echo\nollama run m2')).toBe('m2')
  expect(modeloDe('echo $(((a)<<1))\nollama run m3')).toBe('m3')
})

test('T24 «((» en un comentario o de dos subshells no tapa un heredoc', () => {
  expect(usoIA('ls # f((x\ncat > n <<E\nollama run no\nE')).toBeNull()
  expect(usoIA('ls # ((x ))\ncat > n <<E\nollama run no\nE')).toBeNull()
  expect(usoIA('((cat <<E) )\nollama run no\nE')).toBeNull()
})

test('T24 curl a [::] es esta máquina, también con OLLAMA_HOST=::', () => {
  const c = `curl http://[::]:11434/api/generate -d '{"model":"m"}'`
  expect(usoIA(c)?.servidor).toBe('ollama')
  expect(usoIA(c, { url: hostOllama('::'), puerto: 11434 })?.servidor).toBe('ollama')
})

test('T33: env -S trocea su valor y sigue con la orden', () => {
  expect(modeloDe("env -S 'ollama run m1'")).toBe('m1')
  expect(modeloDe('env -S"X=1 ollama run m2"')).toBe('m2')
  expect(modeloDe("env --split-string='-u A ollama run m3'")).toBe('m3')
  expect(modeloDe("env --split-string 'nice ollama run m4'")).toBe('m4')
})

test('T33: sudo -r/--role y -t/--type llevan valor, no son la orden', () => {
  expect(modeloDe('sudo -r rol -t tipo ollama run m1')).toBe('m1')
  expect(modeloDe('sudo --role rol --type tipo ollama run m2')).toBe('m2')
  expect(usoIA('sudo -r ollama run m')).toBeNull()
  expect(usoIA('sudo -t ollama run m')).toBeNull()
})

test('T33: --help, --version y las opciones de sudo que no ejecutan la orden no cuentan como uso', () => {
  for (const c of ['sudo -V', 'sudo -K', 'sudo -v', 'sudo --help', 'sudo --version', 'env --help', 'env --version',
    'timeout --help', 'timeout --version', 'nice --help', 'nice --version'])
    expect([c, usoIA(`${c} ollama run m`)]).toEqual([c, null])
})

// ── T59: memoria, carga y descarga ──────────────────────────────────────────────────────

const GIB = 1024 ** 3
const hhmm = (ms: number) => { const f = new Date(ms); return String(f.getHours()).padStart(2, '0') + ':' + String(f.getMinutes()).padStart(2, '0') }
const ps = (...models: object[]) => ({ stdout: JSON.stringify({ models }) })
const en = (ms: number) => new Date(T0 + ms).toISOString()

test('T59 modelosDe: memoria y descarga de Ollama, con y sin cada campo y con valores rotos', () => {
  const uno = (m: object, s: any = 'ollama') => modelosDe(s, JSON.stringify(s === 'ollama' ? { models: [m] } : { data: [m] }))![0]
  // Ollama manda nanosegundos y huso en `expires_at`.
  expect(uno({ name: 'a', size: 100, size_vram: 40, expires_at: '2026-12-14T15:04:05.123456789+01:00' }))
    .toEqual({ modelo: 'a', size: 100, sizeVram: 40, expira: Date.parse('2026-12-14T14:04:05.123Z') })
  expect(uno({ name: 'a' })).toEqual({ modelo: 'a', size: null, sizeVram: null, expira: null })
  expect(uno({ name: 'a', size: 100 })).toMatchObject({ size: 100, sizeVram: null })
  expect(uno({ name: 'a', size_vram: 0 })).toMatchObject({ size: null, sizeVram: 0 })
  expect(uno({ name: 'a', size: '100', size_vram: -1, expires_at: 'mañana' })).toEqual({ modelo: 'a', size: null, sizeVram: null, expira: null })
  expect(uno({ name: 'a', expires_at: 5 })).toMatchObject({ expira: null })
  expect(uno({ name: 'a', expires_at: '2026-99-99T99:99:00Z' })).toMatchObject({ expira: null })
  const otro = { id: 'b', state: 'loaded', size: 100, size_vram: 40, expires_at: '2026-12-14T15:04:05Z' }
  for (const s of ['llama.cpp', 'lm studio']) expect(uno(otro, s)).toEqual({ modelo: 'b', size: null, sizeVram: null, expira: null })
})

// Los textos de la tabla en la Vista que se diga, con los modelos de un Ollama.
async function tabla($: any, m: any, vista = 'maquina', cols = 160) {
  await $.command.run({ command: 'gvterm', args: vista } as any)
  const v = await $.ui.mount(pane(cols))
  const l = ((await v.findAll({ type: 'Text' })) as any[]).map(x => x.text as string)
  await v.unmount()
  return l
}

test('T59 Memoria: VRAM y RAM, solo VRAM, solo RAM y sin datos', async ($, on) => {
  const m = montar($, on, { ':11434/api/ps': ps(
    { name: 'mixto', size: 6 * GIB, size_vram: 4.8 * GIB }, { name: 'gpu', size: 2 * GIB, size_vram: 2 * GIB },
    { name: 'cpu', size: 3 * GIB, size_vram: 0 }, { name: 'nada' }, { name: 'sinvram', size: 7 * GIB }) })
  await m.turno()
  const l = await tabla($, m)
  expect(l).toContain('Memoria')
  expect(l.filter(x => /^(VRAM|RAM) \d/.test(x)).sort())
    .toEqual(['RAM 3.0 GiB', 'VRAM 2.0 GiB', 'VRAM 4.8 GiB · RAM 1.2 GiB'])
})

test('T59 Descarga: en 4 min, hh:mm, con el día, nunca y vacía', async ($, on) => {
  const dia = 86_400_000
  const m = montar($, on, { ':11434/api/ps': ps(
    { name: 'pronto', expires_at: en(4 * 60_000) }, { name: 'luego', expires_at: en(2 * 3_600_000) },
    { name: 'otrodia', expires_at: en(3 * dia) }, { name: 'siempre', expires_at: en(290 * 365 * dia) },
    { name: 'pasado', expires_at: en(-60_000) }, { name: 'nose' }) })
  await m.turno()
  const l = await tabla($, m)
  expect(l).toContain('Descarga')
  const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']
  expect(l).toContain('en 4 min')
  expect(l).toContain(hhmm(T0 + 2 * 3_600_000))
  expect(l).toContain(DIAS[new Date(T0 + 3 * dia).getDay()] + ' ' + hhmm(T0 + 3 * dia))
  expect(l).toContain('nunca')
  expect(l.filter(x => /^en \d+ min$|\d\d:\d\d$|^nunca$/.test(x)).length).toBe(4)
})

test('T59 en inglés: Memory, Loaded, Unloads, in 4 min y never', async ($, on) => {
  on('store.set', () => ({ value: undefined }) as any)
  const m = montar($, on, { ':11434/api/ps': ps({ name: 'a', expires_at: en(4 * 60_000) }, { name: 'b', expires_at: en(400 * 86_400_000) }) })
  await m.turno()
  await $.command.run({ command: 'gvterm-lang', args: 'en' } as any)
  const l = await tabla($, m)
  for (const x of ['Memory', 'Loaded', 'Unloads', 'in 4 min', 'never']) expect(l).toContain(x)
})

test('T59 Cargado: vacío en el primer sondeo, la hora al aparecer, conservado con un fallo suelto y nuevo al volver', async ($, on) => {
  const srv: Record<string, Resp> = { ':11434/api/ps': ps({ name: 'viejo' }) }
  const m = montar($, on, srv)
  const pasa = async (ms: number) => { await m.reloj.advance(ms); await m.turno(); await m.reloj.advance(1); await m.turno() }
  const horas = async () => (await tabla($, m)).filter(x => /^\d\d:\d\d$/.test(x))
  await m.turno()
  expect(await tabla($, m)).toContain('Cargado')
  expect(await horas()).toEqual([])
  const dos = ps({ name: 'viejo' }, { name: 'nuevo' })
  srv[':11434/api/ps'] = dos
  await pasa(120_000)
  const primera = await horas()
  expect(primera.length).toBe(1) // solo «nuevo»
  srv[':11434/api/ps'] = { exitCode: 28 }
  await pasa(120_000)
  srv[':11434/api/ps'] = dos
  await pasa(120_000)
  expect(await horas()).toEqual(primera)
  srv[':11434/api/ps'] = ps({ name: 'viejo' })
  await pasa(120_000)
  srv[':11434/api/ps'] = dos
  await pasa(120_000)
  const segunda = await horas()
  expect(segunda.length).toBe(1)
  expect(segunda).not.toEqual(primera)
})

test('T59 el tiempo desde la acción va en la descripción en la Vista Máquina; la General no cambia', async ($, on) => {
  const m = montar($, on, { ':11434/api/ps': ps({ name: 'llama3:8b', size: 2 * GIB, size_vram: 2 * GIB, expires_at: en(30 * 60_000) }) })
  await m.turno()
  await llamar($, 'ollama run llama3:8b "di hola"')
  await m.reloj.advance(125_000)
  await m.turno()
  const maquina = await tabla($, m)
  expect(maquina).toContain('di hola · 2 min')
  expect(maquina).not.toContain('2m05')
  const general = await tabla($, m, 'general')
  expect(general).toContain('di hola')
  expect(general).toContain('2m05')
  for (const x of ['Tokens', 'Tiempo', 'Coste']) expect(general).toContain(x)
  for (const x of ['Memoria', 'Cargado', 'Descarga', 'VRAM 2.0 GiB']) expect(general).not.toContain(x)
  await $.command.run({ command: 'gvterm', args: 'general' } as any)
})

test('T59 con un prompt largo a 80 columnas, la descripción se corta y el tiempo queda a la vista', async ($, on) => {
  const m = montar($, on, { ':11434/api/ps': ps({ name: 'llama3:8b', size: 6 * GIB, size_vram: 4.8 * GIB }) })
  await m.turno()
  const largo = 'resume este informe largo y saca las tres ideas principales que tenga, por favor'
  await llamar($, `ollama run llama3:8b "${largo}"`)
  await m.reloj.advance(125_000)
  await m.turno()
  const desc = (await tabla($, m, 'maquina', 80)).find(x => x.startsWith('resu'))!
  expect(desc).toMatch(/… · 2 min$/)
  expect(anchoTexto(desc)).toBeLessThanOrEqual(30)
  await $.command.run({ command: 'gvterm', args: 'general' } as any)
})

// El ancho de la celda que pinta ese texto.
async function anchoCelda($: any, texto: string, cols: number) {
  const v = await $.ui.mount(pane(cols))
  const cajas = (await v.findAll({ type: 'Box' })) as any[]
  await v.unmount()
  return cajas.find(c => c.text === texto && typeof c.props?.width === 'number')?.props.width ?? 0
}

for (const [cols, memoria] of [[60, '4.8+1.2 GiB'], [70, 'VRAM 4.8 GiB · RAM 1.2 GiB']] as const) {
  test(`T59 a ${cols} columnas el Modelo sale entero`, async ($, on) => {
    const m = montar($, on, { ':11434/api/ps': ps({ name: 'llama3:8b', size: 6 * GIB, size_vram: 4.8 * GIB },
      { name: 'qwen2.5:7b', size: 2 * GIB, size_vram: 2 * GIB }) })
    await m.turno()
    const l = await tabla($, m, 'maquina', cols)
    expect(l).toContain(memoria)
    for (const n of ['llama3:8b', 'qwen2.5:7b']) expect(await anchoCelda($, n, cols)).toBeGreaterThanOrEqual(n.length)
    await $.command.run({ command: 'gvterm', args: 'general' } as any)
  })
}

// ── T59: la fila «IA local» de la Máquina y el trozo de la Línea de estado ───────────────

type Trozo = { texto: string; color: string | undefined }
async function textosDe($: any, sitio: any): Promise<Trozo[]> {
  const v = await $.ui.mount(sitio)
  const l = ((await v.findAll({ type: 'Text' })) as any[]).map(x => ({ texto: String(x.text ?? ''), color: x.props?.color }))
  await v.unmount()
  return l
}
const lineaEstado = (cols = 160) => ({ plugin: 'gvterm', component: 'StatusLine', surface: 'terminal', props: { isWorking: false, bodyColumns: cols } })
const trozoIA = async ($: any, cols = 160) => (await textosDe($, lineaEstado(cols))).find(x => /^(● )?(IA|AI) \d/.test(x.texto))
// El valor de la fila de la columna Máquina que lleva esa etiqueta.
const filaMaq = async ($: any, etiqueta: string, cols = 160) => {
  const l = await textosDe($, pane(cols))
  const i = l.findIndex(x => x.texto === etiqueta)
  return i < 0 ? undefined : l[i + 1]
}

test('T59 sin modelos no hay fila «IA local» ni trozo «IA n»', async ($, on) => {
  const m = montar($, on, {}, {}, null, 'mem MemTotal 16000000\nmem MemAvailable 12000000\nmem SwapTotal 8000000\nmem SwapFree 6000000\n')
  await m.turno()
  await $.command.run({ command: 'gvterm', args: 'maquina' } as any)
  expect((await filaMaq($, 'Agentes'))?.texto).toBe('ninguno')
  expect(await filaMaq($, 'RAM')).toBeTruthy()
  expect(await filaMaq($, 'IA local')).toBeUndefined()
  // botones y la columna (título, CPU, GPU, RAM, Swap, Agentes), sin IA local ni tabla.
  expect(m.asked.at(-1)).toBe(1 + 6)
  expect((await textosDe($, lineaEstado())).some(x => x.texto.startsWith('◆ demo'))).toBe(true)
  expect(await trozoIA($)).toBeUndefined()
  await $.command.run({ command: 'gvterm', args: 'general' } as any)
})

// La fila «IA local» como la pinta la terminal: el texto cortado (`truncate-end`) a lo que la columna deja tras su
// relleno y la etiqueta.
async function pintadoIA($: any, cols: number) {
  const v = await $.ui.mount(pane(cols))
  const cajas = (await v.findAll({ type: 'Box' })) as any[]
  const textos = (await v.findAll({ type: 'Text' })) as any[]
  await v.unmount()
  const columna = cajas.find(c => c.props?.paddingRight === 1 && String(c.text).startsWith('MÁQUINA'))!
  const etiqueta = cajas.find(c => typeof c.props?.width === 'number' && c.text === 'IA local')!
  const valor = textos[textos.findIndex(x => x.text === 'IA local') + 1]!
  expect(valor.props.wrap).toBe('truncate-end')
  return cortar(String(valor.text), columna.props.width - columna.props.paddingRight - etiqueta.props.width)
}

test('T59 fila «IA local»: en reposo en alga, con uno trabajando en celeste; «Agentes» no los cuenta', async ($, on) => {
  const m = montar($, on, { ':11434/api/ps': OLLAMA })
  await m.turno()
  await $.command.run({ command: 'gvterm', args: 'maquina' } as any)
  expect(await filaMaq($, 'IA local')).toEqual({ texto: '2 cargados', color: '#8fb09e' })
  expect((await filaMaq($, 'Agentes'))?.texto).toBe('ninguno')
  // botones, la columna (título, CPU, GPU, Agentes, IA local) y la tabla de dos modelos.
  expect(m.asked.at(-1)).toBe(1 + 5 + 4)
  let soltar!: () => void
  m.herr.espera = new Promise<void>(r => { soltar = r })
  const p = llamar($, 'ollama run llama3:8b "largo"')
  await m.reloj.advance(0)
  expect(await filaMaq($, 'IA local')).toEqual({ texto: '● 2 cargados · 1 trabaja', color: '#1aa6df' })
  expect(await pintadoIA($, 60)).toBe('● 2 cargados · 1 trabaja')
  expect((await filaMaq($, 'Agentes'))?.texto).toBe('ninguno')
  soltar(); await p
  await m.reloj.advance(0)
  expect((await filaMaq($, 'IA local'))?.texto).toBe('2 cargados')
  await $.command.run({ command: 'gvterm', args: 'general' } as any)
})

test('T59 Línea de estado: «IA n» en alga en reposo y «● IA n» en celeste trabajando', async ($, on) => {
  const m = montar($, on, { ':11434/api/ps': OLLAMA })
  await m.turno()
  expect(await trozoIA($)).toEqual({ texto: 'IA 2', color: '#8fb09e' })
  let soltar!: () => void
  m.herr.espera = new Promise<void>(r => { soltar = r })
  const p = llamar($, 'ollama run llama3:8b "largo"')
  await m.reloj.advance(0)
  expect(await trozoIA($)).toEqual({ texto: '● IA 2', color: '#1aa6df' })
  soltar(); await p
  // Con poco ancho se quita entero, antes que el Proyecto y la espera, y lo que queda cabe.
  const corta = await textosDe($, lineaEstado(30))
  expect(corta.some(x => /IA/.test(x.texto))).toBe(false)
  expect(corta.some(x => x.texto === '✓ lista')).toBe(true)
  expect(anchoTexto(corta.map(x => x.texto).join(''))).toBeLessThanOrEqual(30)
  expect(await trozoIA($, 80)).toEqual({ texto: 'IA 2', color: '#8fb09e' })
})

test('T59 en inglés: «Local AI», «n loaded» y «AI n»', async ($, on) => {
  const m = montar($, on, { ':11434/api/ps': OLLAMA })
  await m.turno()
  await $.command.run({ command: 'gvterm-lang', args: 'en' } as any)
  await $.command.run({ command: 'gvterm', args: 'machine' } as any)
  expect((await filaMaq($, 'Local AI'))?.texto).toBe('2 loaded')
  expect((await trozoIA($))?.texto).toBe('AI 2')
  let soltar!: () => void
  m.herr.espera = new Promise<void>(r => { soltar = r })
  const p = llamar($, 'ollama run llama3:8b "x"')
  await m.reloj.advance(0)
  expect((await filaMaq($, 'Local AI'))?.texto).toBe('● 2 loaded · 1 working')
  soltar(); await p
  await $.command.run({ command: 'gvterm-lang', args: 'es' } as any)
  await $.command.run({ command: 'gvterm', args: 'general' } as any)
})

test('T81 Descarga: «en n min» con menos de 1 h (tope 59), el día desde más de 24 h y «nunca» a más de un año', () => {
  const ahora = 1_000_000
  const en = (ms: number) => descargaIA(ahora + ms, ahora)
  const H = 3_600_000, D = 24 * H
  expect(en(1)).toBe('en 1 min')
  expect(en(H - 59_000)).toBe('en 59 min') // 59 min 01 s
  expect(en(H - 1)).toBe('en 59 min')
  expect(en(H)).toMatch(/^\d\d:\d\d$/)
  expect(en(D)).toMatch(/^\d\d:\d\d$/)
  expect(en(D + 1)).toMatch(/^\S+ \d\d:\d\d$/)
  expect(en(365 * D)).toMatch(/^\S+ \d\d:\d\d$/)
  expect(en(365 * D + 1)).toBe('nunca')
})
