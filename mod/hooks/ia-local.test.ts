import { expect, test, mock } from 'claude-code/testing'
import { filasIA, hostOllama, modelosDe } from './register'

// T23 parte 1: los Modelos de IA locales (Ollama, llama.cpp, LM Studio) en la Tabla de trabajo en segundo plano.

const T0 = 1_000_000
const pane = (cols = 160) => ({ plugin: 'gvterm', component: 'Pane', requestId: 'gvterm', surface: 'terminal',
  props: { title: 'x', isFocused: false, bodyColumns: cols, placement: 'inline', scroll: { offset: 0, bodyRows: 30 }, view: {} } }) as any

type Resp = { exitCode?: number; stdout?: string } | 'throw'

// `servidores` dice qué contesta curl a cada URL (por trozo de la URL); lo que no está, no contesta (exit 7).
function montar($: any, on: any, servidores: Record<string, Resp>, env: Record<string, string> = {}) {
  const reloj = mock.clock(on, { now: T0 })
  const urls: string[] = []
  let open = false
  on('command.register', () => ({ value: { command: 'gvterm' } }))
  on('store.get', () => ({ value: 'es' }) as any)
  on('env.get', (_: any, e: any) => ({ value: env[e.name] }) as any)
  on('ui.open', () => { open = true; return { value: { isPlaced: true } } })
  on('ui.panes', () => ({ value: open ? [{ id: 'gvterm' }] : [] }) as any)
  on('ui.close', () => ({ value: undefined }) as any)
  on('ui.invalidate', () => ({ value: undefined }) as any)
  on('ui.toast', () => ({ value: undefined }) as any)
  on('agent.list', () => ({ value: [] }) as any)
  on('process.run', (_: any, e: any) => {
    const c = JSON.stringify(e)
    if (!c.includes('"curl"')) return { value: { exitCode: 0, stdout: '', stderr: '' } } as any
    const url = /"(https?:[^"]+)"/.exec(c)?.[1] ?? ''
    urls.push(url)
    const clave = Object.keys(servidores).find(k => url.includes(k))
    const r = clave ? servidores[clave] : { exitCode: 7, stdout: '' }
    if (r === 'throw') throw new Error('sin curl')
    return { value: { exitCode: r.exitCode ?? 0, stdout: r.stdout ?? '', stderr: '' } } as any
  })
  on('turn.complete', () => ({ text: '' }) as any)
  on('tool.call', () => ({ result: {} }) as any)
  const turno = () => $.turn.complete({ answer: '' } as any)
  const texto = async (re: RegExp) => {
    const v = await $.ui.mount(pane())
    const found: any = await v.find({ type: 'Text', text: re })
    await v.unmount()
    return found
  }
  const abrir = () => $.command.run({ command: 'gvterm', args: '' } as any)
  return { reloj, urls, turno, texto, abrir }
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
  expect(modelosDe('ollama', '{"models":[{"name":"a"},{"name":3},{}]}')).toEqual(['a'])
  expect(modelosDe('llama.cpp', '{"data":[{"id":"m"},{"id":"n"}]}')).toEqual(['m'])
  expect(modelosDe('llama.cpp', '{"data":[]}')).toEqual([])
  expect(modelosDe('lm studio', '{"data":[{"id":"x","state":"loaded"},{"id":"y"}]}')).toEqual(['x'])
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
