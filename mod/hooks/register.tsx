// GVTerm (Galivelop Terminal): barra de estado, panel en tabla, etiquetas de herramienta
// y preguntas y confirmaciones destacadas, en castellano o en inglés (/gvterm-lang es|en).
import { atom, update } from 'claude-code'
import type { AgentInfo, EngineInterface, Register, RenderChildren, SessionUsage } from 'claude-code'
import type { Trabajo } from '../types'

// ── Idioma ──────────────────────────────────────────────────────────────────────────────

type Idioma = 'es' | 'en'

const TXT = {
  es: {
    leer: 'LEE', editar: 'EDITA', shell: 'SHELL', agente: 'AGENTE', web: 'WEB', skill: 'SKILL', mcp: 'MCP', otra: 'OTRA',
    ya: 'ya',
    v5h: '5 h', vSemana: 'semana', vGasto: 'gasto',
    trabajando: '● trabajando', listo: '✓ lista',
    subagentes: (n: number) => ` ● +${n} subagente${n === 1 ? '' : 's'}`,
    sinSubir: (n: number) => `◌ ↑${n} sin subir`,
    sinCommit: (n: number) => `◌ ✚${n} sin commit`,
    alDia: '✓ al día',
    sesion: 'SESIÓN', uso: 'USO', limites: 'LÍMITES', maquina: 'MÁQUINA', subagentesT: 'SEGUNDO PLANO',
    proyecto: 'Proyecto', rama: 'Rama', tarea: 'Tarea', repo: 'Repo', modelo: 'Modelo',
    contexto: 'Contexto', tokens: 'Tokens', coste: 'Coste', cache: 'Caché', fria: '◌ fría',
    modeloT: 'Modelo · esfuerzo', tiempo: 'Tiempo', sinDatos: 'tras la 1.ª respuesta',
    agentes: 'Agentes', enMarcha: (n: number) => `● ${n} en marcha`, ninguno: 'ninguno',
    tipo: 'Tipo', estado: 'Estado', trabaja: 'trabaja', espera: 'espera', enCola: 'en cola',
    hecho: 'terminado', fallo: 'falló', parado: 'detenido', acabo: 'acabó', reposo: 'reposo',
    programada: 'programada', desconocido: 'desconocido', dentroDe: (x: string) => `en ${x}`, tShell: 'shell', tMonitor: 'monitor', tWorkflow: 'workflow',
    confirmacion: (tool: string) => `◌ CONFIRMACIÓN · Claude quiere usar ${tool}`,
    preguntas: (n: number) => n === 1 ? '◌ PREGUNTA PARA TI' : `◌ ${n} PREGUNTAS PARA TI`,
    avisoContexto: (pct: number, tope: string) =>
      `Contexto al ${pct} % del tope de compactación (${tope}): buen momento para subir y pedir /clear`,
    avisoLimite: (v: string, pct: number, en: string) => `Límite ${v} al ${pct} %` + (en ? `; se reinicia en ${en}` : ''),
    tituloPanel: 'GVTerm · estado de la sesión',
    panelCerrado: 'Panel de GVTerm cerrado.',
    panelAbierto: 'Panel de GVTerm abierto.',
    panelEspera: 'El panel se abrirá cuando la terminal sea más ancha.',
    descPanel: 'GVTerm: abre o cierra el panel de estado',
    descIdioma: 'GVTerm: idioma de la interfaz (es | en)',
    idiomaPuesto: 'GVTerm en castellano.',
    idiomaActual: 'GVTerm está en castellano. Cambia con /gvterm-lang en (inglés) o /gvterm-lang es (castellano).',
    idiomaMal: (a: string) => `No conozco el idioma «${a}». Usa /gvterm-lang es o /gvterm-lang en.`,
  },
  en: {
    leer: 'READ', editar: 'EDIT', shell: 'SHELL', agente: 'AGENT', web: 'WEB', skill: 'SKILL', mcp: 'MCP', otra: 'OTHER',
    ya: 'now',
    v5h: '5 h', vSemana: 'week', vGasto: 'spend',
    trabajando: '● working', listo: '✓ ready',
    subagentes: (n: number) => ` ● +${n} subagent${n === 1 ? '' : 's'}`,
    sinSubir: (n: number) => `◌ ↑${n} unpushed`,
    sinCommit: (n: number) => `◌ ✚${n} uncommitted`,
    alDia: '✓ up to date',
    sesion: 'SESSION', uso: 'USAGE', limites: 'LIMITS', maquina: 'MACHINE', subagentesT: 'BACKGROUND',
    proyecto: 'Project', rama: 'Branch', tarea: 'Task', repo: 'Repo', modelo: 'Model',
    contexto: 'Context', tokens: 'Tokens', coste: 'Cost', cache: 'Cache', fria: '◌ cold',
    modeloT: 'Model · effort', tiempo: 'Time', sinDatos: 'after the 1st reply',
    agentes: 'Agents', enMarcha: (n: number) => `● ${n} running`, ninguno: 'none',
    tipo: 'Type', estado: 'Status', trabaja: 'working', espera: 'waiting', enCola: 'queued',
    hecho: 'done', fallo: 'failed', parado: 'stopped', acabo: 'ended', reposo: 'idle',
    programada: 'scheduled', desconocido: 'unknown', dentroDe: (x: string) => `in ${x}`, tShell: 'shell', tMonitor: 'monitor', tWorkflow: 'workflow',
    confirmacion: (tool: string) => `◌ CONFIRM · Claude wants to use ${tool}`,
    preguntas: (n: number) => n === 1 ? '◌ A QUESTION FOR YOU' : `◌ ${n} QUESTIONS FOR YOU`,
    avisoContexto: (pct: number, tope: string) =>
      `Context at ${pct} % of the compaction limit (${tope}): a good time to push and /clear`,
    avisoLimite: (v: string, pct: number, en: string) => `${v} limit at ${pct} %` + (en ? `; resets in ${en}` : ''),
    tituloPanel: 'GVTerm · session status',
    panelCerrado: 'GVTerm panel closed.',
    panelAbierto: 'GVTerm panel opened.',
    panelEspera: 'The panel opens once the terminal is wider.',
    descPanel: 'GVTerm: open or close the status panel',
    descIdioma: 'GVTerm: interface language (es | en)',
    idiomaPuesto: 'GVTerm in English.',
    idiomaActual: 'GVTerm is in English. Switch with /gvterm-lang es (Spanish) or /gvterm-lang en (English).',
    idiomaMal: (a: string) => `Unknown language "${a}". Use /gvterm-lang es or /gvterm-lang en.`,
  },
}

let idioma: Idioma = 'es'
const t = () => TXT[idioma]

// Lo que se eligió con /gvterm-lang, guardado entre sesiones; si no hay, el de LANG del sistema.
async function cargarIdioma($: EngineInterface) {
  try {
    const guardado = await $.store.get('lang')
    if (guardado === 'es' || guardado === 'en') {
      idioma = guardado
      return
    }
    const lang = (await $.env.get('LANG')) ?? ''
    idioma = lang.toLowerCase().startsWith('es') ? 'es' : 'en'
  } catch { /* se queda en castellano */ }
}

function leerIdioma(arg: string): Idioma | null {
  const a = arg.trim().toLowerCase()
  if (['es', 'esp', 'spa', 'castellano', 'español', 'espanol', 'spanish'].includes(a)) return 'es'
  if (['en', 'eng', 'english', 'inglés', 'ingles'].includes(a)) return 'en'
  return null
}

// ── Colores (paleta Galivelop, docs/marca.md) ───────────────────────────────────────────
//
// Reglas: un color de Estado significa lo mismo en todas partes y va con su icono.
//   verde ✓  bien o terminado        celeste ●  en marcha
//   ámbar ◌  atención                magenta ✗  fallo o peligro
// El Nivel (verde, ámbar, magenta) va sin icono. Lo que no es ninguno de los dos usa el acento
// índigo (títulos y modelo), tinta (datos) o alga (etiquetas, también las de herramienta).

const OSCURO = {
  verde: '#3fb27f',
  celeste: '#1aa6df',
  ambar: '#e0a526',
  magenta: '#e0559a',
  acento: '#8f82ee',
  tinta: '#e6eef3',
  alga: '#8fb09e',
}

const CLARO: typeof OSCURO = {
  verde: '#2e7d57',
  celeste: '#0072a8',
  ambar: '#8a5a00',
  magenta: '#a3135f',
  acento: '#5341c9',
  tinta: '#13212b',
  alga: '#5d7a6a',
}

// La paleta en uso: la clara solo si el tema de Claude Code empieza por «light».
let C = OSCURO

function ponerTema(valor: unknown) {
  C = typeof valor === 'string' && valor.startsWith('light') ? CLARO : OSCURO
}

async function cargarTema($: EngineInterface) {
  try {
    ponerTema((await $.config.list()).find(r => r.key === 'theme')?.value)
  } catch {
    ponerTema(undefined)
  }
}

// Tipo de cada herramienta: clave de su etiqueta.
const TIPOS: { re: RegExp; label: 'leer' | 'editar' | 'shell' | 'agente' | 'web' | 'skill' | 'mcp' }[] = [
  { re: /^(Read|Grep|Glob|NotebookRead|LS)$/, label: 'leer' },
  { re: /^(Edit|Write|MultiEdit|NotebookEdit)$/, label: 'editar' },
  { re: /^(Bash|BashOutput|KillShell|TaskStop|Monitor)$/, label: 'shell' },
  { re: /^(Agent|Task|SendMessage|Workflow)$/, label: 'agente' },
  { re: /^(WebFetch|WebSearch)$/, label: 'web' },
  { re: /^(Skill|ToolSearch)$/, label: 'skill' },
  { re: /^mcp__/, label: 'mcp' },
]

function tipo(tool: string): string {
  const x = TIPOS.find(r => r.re.test(tool))
  return t()[x ? x.label : 'otra']
}

// ── Formatos ────────────────────────────────────────────────────────────────────────────

// «claude-opus-5-5[1m]» → «Opus 5.5 · 1M»; «sonnet» → «Sonnet».
function nombreModelo(id: string | undefined): string {
  if (!id) return '?'
  const ctx = /\[1m\]/i.test(id) ? ' · 1M' : ''
  const base = id.replace(/\[.*?\]/g, '').replace(/^claude-/, '').replace(/-\d{8}$/, '')
  const partes = base.split('-')
  const nombre = partes.filter(p => !/^\d+$/.test(p)).map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(' ')
  const version = partes.filter(p => /^\d+$/.test(p)).join('.')
  return (nombre + (version ? ' ' + version : '')).trim() + ctx
}

function miles(n: number): string {
  return n >= 1_000_000 ? (n / 1_000_000).toFixed(1) + 'M' : n >= 1000 ? Math.round(n / 1000) + 'k' : String(n)
}

function colorPorciento(p: number): string {
  return p < 60 ? C.verde : p < 85 ? C.ambar : C.magenta
}

function colorTemp(c: number): string {
  return c < 70 ? C.verde : c < 85 ? C.ambar : C.magenta
}

function barra(p: number, ancho = 10): string {
  const llenas = Math.max(0, Math.min(ancho, Math.round((p / 100) * ancho)))
  return '▰'.repeat(llenas) + '▱'.repeat(ancho - llenas)
}

function falta(ms: number): string {
  if (ms <= 0) return t().ya
  const min = Math.round(ms / 60000)
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  if (h < 24) return `${h}h${String(min % 60).padStart(2, '0')}`
  return `${Math.floor(h / 24)}d${h % 24}h`
}

// Cuánto lleva un subagente: «45s», «4m10», «1h05».
function duracion(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000))
  const dos = (n: number) => String(n).padStart(2, '0')
  if (s < 60) return `${s}s`
  if (s < 3600) return `${Math.floor(s / 60)}m${dos(s % 60)}`
  return `${Math.floor(s / 3600)}h${dos(Math.floor((s % 3600) / 60))}`
}

function dolares(c: AgentInfo['cost']): string {
  return c ? `$${c.usd.toFixed(2)}${c.hasUnknownPrice ? '+' : ''}` : '—'
}

function esfuerzo(e: AgentInfo['effort']): string {
  return e === undefined ? '' : e === 'medium' ? 'med' : String(e)
}

function ventana(kind: string): string {
  return kind === 'five_hour' ? t().v5h : kind === 'seven_day' ? t().vSemana : kind === 'spend_limit' ? t().vGasto : kind
}

// ── Datos ───────────────────────────────────────────────────────────────────────────────

type Foto = {
  proyecto: string
  rama: string
  modelo: string
  usage: SessionUsage | null
  agentes: AgentInfo[]
  trabajos: Trabajo[]
  ahora: number
  tarea: string
  sinCommit: number
  sinSubir: number | null
  tope: number | null
  temp: { cpu: number | null; gpu: number | null }
  ci: { estado: EstadoCI; actual: boolean } | null
}

type EstadoCI = 'ok' | 'fallo' | 'marcha' | 'cola'

const foto: Foto = {
  proyecto: '', rama: '', modelo: '', usage: null, agentes: [], trabajos: [], ahora: 0,
  tarea: '', sinCommit: 0, sinSubir: null, tope: null,
  temp: { cpu: null, gpu: null }, ci: null,
}
let firma = ''
let ultimoTope = 0
// Avisos ya dados, para no repetirlos: «compactar» y cada ventana de límite con su reinicio.
const avisados = new Set<string>()

// Avisa una vez del contexto cerca de la compactación y de los límites cerca del 90 %.
function avisar($: EngineInterface) {
  const u = foto.usage
  if (!u) return
  const tokens = u.context.tokens
  if (foto.tope && tokens !== undefined) {
    const pct = (tokens / foto.tope) * 100
    if (pct >= 80 && !avisados.has('compactar')) {
      avisados.add('compactar')
      $.ui.toast(t().avisoContexto(Math.round(pct), miles(foto.tope)), { timeoutMs: 12000 })
    }
    if (pct < 50) avisados.delete('compactar')
  }
  for (const r of u.rateLimits) {
    const clave = `${r.kind}:${r.resetsAt ?? ''}`
    if (r.percentUsed >= 90 && !avisados.has(clave)) {
      avisados.add(clave)
      const reinicio = r.resetsAt ? Date.parse(r.resetsAt) - foto.ahora : NaN
      $.ui.toast(t().avisoLimite(ventana(r.kind), Math.round(r.percentUsed),
        Number.isFinite(reinicio) ? falta(reinicio) : ''), { timeoutMs: 12000 })
    }
  }
}

// Un id de tarea: letras y número, con sufijo opcional («T2», «N24.d2»).
const ID_TAREA = /^[A-Za-z]+\d+(?:\.\w+)?$/
const soloId = (s: string | undefined) => s && ID_TAREA.test(s) ? s : ''

// La tarea en curso: la de una rama `agent/<id>-…`, la marca del flujo (`gw/current-task`) o,
// sin ninguna, el ámbito del último commit: «tipo(N24.d2): …» → «N24.d2». Solo vale un id.
async function tareaEnCurso($: EngineInterface, rama: string): Promise<string> {
  const deRama = /^agent\/([A-Za-z]+\d+(?:\.\w+)?)(?:-|$)/.exec(rama)
  if (deRama) return deRama[1] ?? ''
  const ruta = await $.process.run(['git', 'rev-parse', '--git-path', 'gw/current-task'], { timeoutMs: 3000 })
  if (ruta.exitCode === 0) {
    const marca = await $.process.run(['cat', ruta.stdout.trim()], { timeoutMs: 3000 })
    const id = marca.exitCode === 0 ? soloId(marca.stdout.trim().split('\n')[0]?.trim()) : ''
    if (id) return id
  }
  const log = await $.process.run(['git', 'log', '-1', '--format=%s'], { timeoutMs: 3000 })
  return soloId(log.exitCode === 0 ? /^\w+\(([^)]+)\)!?:/.exec(log.stdout.trim())?.[1] : '')
}

// Estado del CI de la rama en GitHub, con `gh`: los runs del commit más reciente que tenga alguno.
// Sin `gh`, sin sesión o sin runs, no se muestra nada.
async function refrescarCI($: EngineInterface) {
  try {
    const b = await $.process.run(['git', 'branch', '--show-current'], { timeoutMs: 3000 })
    const rama = b.exitCode === 0 ? b.stdout.trim() : ''
    if (!rama) { foto.ci = null; return }
    const r = await $.process.run(
      ['gh', 'run', 'list', '--branch', rama, '--limit', '10', '--json', 'status,conclusion,headSha'],
      { timeoutMs: 8000 })
    if (r.exitCode !== 0) { foto.ci = null; return }
    const runs = JSON.parse(r.stdout) as { status: string; conclusion: string; headSha: string }[]
    if (!runs.length) { foto.ci = null; return }
    const grupo = runs.filter(x => x.headSha === runs[0]?.headSha)
    const estadoCI: EstadoCI = grupo.some(x => ['failure', 'cancelled', 'timed_out', 'startup_failure'].includes(x.conclusion)) ? 'fallo'
      : grupo.some(x => x.status === 'in_progress') ? 'marcha'
      : grupo.some(x => x.status !== 'completed') ? 'cola' : 'ok'
    const head = await $.process.run(['git', 'rev-parse', 'HEAD'], { timeoutMs: 3000 })
    foto.ci = { estado: estadoCI, actual: head.stdout.trim() === runs[0]?.headSha }
  } catch {
    foto.ci = null
  }
}

async function refrescarGit($: EngineInterface) {
  try {
    const raiz = await $.process.run(['git', 'rev-parse', '--show-toplevel'], { timeoutMs: 3000 })
    // En un worktree la carpeta suele llamarse como la tarea: el Proyecto es el repo principal, dueño del `.git` común.
    // Sin `.git` común (submódulo, repo desnudo, git antiguo), la raíz del árbol.
    const comun = await $.process.run(['git', 'rev-parse', '--path-format=absolute', '--git-common-dir'], { timeoutMs: 3000 })
    const principal = comun.exitCode === 0 ? /^(.+)\/\.git$/.exec(comun.stdout.trim())?.[1] : undefined
    const dir = principal ?? (raiz.exitCode === 0 ? raiz.stdout.trim() : await $.session.cwd())
    foto.proyecto = dir.split('/').filter(Boolean).pop() ?? dir
    const b = await $.process.run(['git', 'branch', '--show-current'], { timeoutMs: 3000 })
    foto.rama = b.exitCode === 0 ? b.stdout.trim() : ''
    foto.tarea = await tareaEnCurso($, foto.rama)
    const st = await $.process.run(['git', 'status', '--porcelain'], { timeoutMs: 5000 })
    foto.sinCommit = st.exitCode === 0 ? st.stdout.split('\n').filter(l => l.trim()).length : 0
    const ad = await $.process.run(['git', 'rev-list', '--count', '@{upstream}..HEAD'], { timeoutMs: 3000 })
    foto.sinSubir = ad.exitCode === 0 ? Number(ad.stdout.trim()) : null
  } catch {
    // Sin git: se queda lo último que hubo.
  }
}

// La más alta de cada sensor, en °C: CPU de k10temp (AMD) o coretemp (Intel); GPU de amdgpu o radeon (AMD antiguas).
const LEER_TEMP = 'for h in /sys/class/hwmon/hwmon*; do n=$(cat "$h/name" 2>/dev/null); ' +
  'case "$n" in k10temp|coretemp|amdgpu|radeon) m=0; for t in "$h"/temp*_input; do [ -r "$t" ] && v=$(cat "$t") && [ "$v" -gt "$m" ] && m=$v; done; ' +
  'echo "$n $m";; esac; done'

async function refrescarTemp($: EngineInterface) {
  try {
    const r = await $.process.run(['sh', '-c', LEER_TEMP], { timeoutMs: 3000 })
    if (r.exitCode !== 0) return
    for (const linea of r.stdout.split('\n')) {
      const [n, v] = linea.trim().split(' ')
      const c = Number(v) / 1000
      if (!Number.isFinite(c) || c <= 0) continue
      if (n === 'k10temp' || n === 'coretemp') foto.temp.cpu = c
      if (n === 'amdgpu' || n === 'radeon') foto.temp.gpu = c
    }
  } catch { /* sin sensores */ }
}

const ACTIVOS = ['pending', 'running', 'waiting']
const TERMINADOS = ['completed', 'failed', 'killed']
// Cuánto sigue en la tabla lo terminado (un subagente o una fila del registro).
const RESTO_MS = 30_000
// Subagentes vistos en marcha: null mientras siguen; al terminar, cuándo se vio.
const vistos = new Map<string, number | null>()

// El estado real de un subagente. `taskStatus` es el de la tarea tal como la guarda el motor: un subagente que
// acabó su turno sale `completed` ahí aunque `status` siga en running o waiting porque algo lo retiene. Solo manda
// cuando dice que acabó; `pending` y `paused` no cambian lo que dice `status`. `idle` (un compañero entre turnos)
// ni trabaja ni ha acabado: sigue en la tabla, en reposo, y no cuenta como activo.
function estadoAgente(a: AgentInfo): AgentInfo['status'] {
  return TERMINADOS.includes(a.taskStatus) ? a.taskStatus as AgentInfo['status'] : a.status
}

const activos = () => foto.agentes.filter(a => ACTIVOS.includes(estadoAgente(a)))

// Los que están en marcha, más los que han terminado hace poco (para ver cómo acabaron).
// `recien` son los que han terminado desde la última lectura.
function visibles(lista: AgentInfo[], ahora: number): { tabla: AgentInfo[]; recien: AgentInfo[] } {
  const recien: AgentInfo[] = []
  const tabla = lista.filter(a => {
    const real = estadoAgente(a)
    if (ACTIVOS.includes(real) || real === 'idle') {
      vistos.set(a.id, null)
      return true
    }
    if (!TERMINADOS.includes(real) || !vistos.has(a.id)) return false
    if (vistos.get(a.id) === null) {
      vistos.set(a.id, ahora)
      recien.push(a)
    }
    return ahora - (vistos.get(a.id) ?? ahora) < RESTO_MS
  })
  return { tabla, recien }
}

const tiempoDe = (a: AgentInfo) => duracion((vistos.get(a.id) ?? foto.ahora) - a.startTime)

function estado(s: AgentInfo['status']): { icono: string; texto: string; color: string } {
  const T = t()
  if (s === 'completed') return { icono: '✓', texto: T.hecho, color: C.verde }
  if (s === 'failed') return { icono: '✗', texto: T.fallo, color: C.magenta }
  if (s === 'killed') return { icono: '✗', texto: T.parado, color: C.magenta }
  if (s === 'running') return { icono: '●', texto: T.trabaja, color: C.celeste }
  if (s === 'idle') return { icono: '◌', texto: T.reposo, color: C.alga }
  return { icono: '◌', texto: s === 'pending' ? T.enCola : T.espera, color: C.ambar }
}

// ── Registro del Trabajo en segundo plano que no es un subagente ────────────────────────
//
// Vive en $.state: sobrevive a recargar el mod. Los subagentes siguen saliendo de $.agent.list().
// Se cambia el tag de forma si cambian los campos de Trabajo (lo guardado con otro tag se lee vacío).
const registro = atom({ plugin: 'gvterm', key: 'trabajos' } as const, [], { shape: 'trabajos-2' })

// Dice si el registro cambió (no si la función devolvió otra lista con lo mismo).
async function anotar($: EngineInterface, cambio: (lista: Trabajo[]) => Trabajo[]): Promise<boolean> {
  let cambio_ = false
  try {
    await update($, registro, l => {
      const n = cambio(l)
      cambio_ = n.length !== l.length || n.some((x, i) => x !== l[i])
      return cambio_ ? n : l
    })
  } catch { return false }
  return cambio_
}

const primeraLinea = (x: unknown, tope = 80) => typeof x === 'string' ? x.trim().split('\n')[0].slice(0, tope) : ''

// Altas y bajas por lo que devolvió la herramienta (la salida llega sin cambiar).
// Devuelve true solo si dio de alta, de baja o cambió algo del registro.
async function oirHerramienta($: EngineInterface, e: Record<string, any>, salida: any): Promise<boolean> {
  if (!salida || typeof salida !== 'object') return false
  const ahora = await $.clock.now()
  const agente = typeof e.agentId === 'string' && e.agentId ? e.agentId : undefined
  let cambio = false
  const alta = async (t: Pick<Trabajo, 'id' | 'tipo' | 'desc' | 'estado'> & Partial<Trabajo>) => {
    cambio = (await altaEn(t)) || cambio
  }
  const altaEn = (t: Pick<Trabajo, 'id' | 'tipo' | 'desc' | 'estado'> & Partial<Trabajo>) =>
    anotar($, l => [...l.filter(x => x.id !== t.id), { inicio: ahora, fin: null, agente, ...t }])
  const texto = (x: unknown) => typeof x === 'string' && x !== ''
  switch (e.tool) {
    case 'Bash':
      if (texto(salida.backgroundTaskId)) {
        await alta({ id: salida.backgroundTaskId, tipo: 'shell', estado: 'running',
          desc: primeraLinea(e.description) || primeraLinea(e.command), conAgente: salida.backgroundEndsWithFinalResponse === true })
      }
      break
    case 'Monitor':
      if (texto(salida.taskId)) {
        await alta({ id: salida.taskId, tipo: 'monitor', estado: 'running', desc: primeraLinea(e.description) })
      }
      break
    case 'Workflow':
      if (texto(salida.taskId)) {
        await alta({ id: salida.taskId, tipo: 'workflow', estado: 'running',
          desc: primeraLinea(salida.workflowName) || primeraLinea(salida.summary) })
      }
      break
    case 'CronCreate':
      if (texto(salida.id)) {
        await alta({ id: salida.id, tipo: 'programada', estado: 'scheduled', desc: primeraLinea(e.prompt),
          repite: salida.recurring === true, salta: typeof salida.nextFireAt === 'number' ? salida.nextFireAt : undefined })
      }
      break
    case 'ScheduleWakeup':
      if (salida.stopped === true) {
        cambio = (await anotar($, l => l.filter(x => !x.despertar))) || cambio
      } else if (typeof salida.scheduledFor === 'number') {
        await alta({ id: `despertar-${salida.scheduledFor}`, tipo: 'programada', estado: 'scheduled',
          desc: primeraLinea(e.reason), repite: false, salta: salida.scheduledFor, despertar: true })
      }
      break
    case 'CronDelete':
      if (texto(salida.id)) cambio = (await anotar($, l => l.filter(x => x.id !== salida.id))) || cambio
      break
    case 'TaskStop':
      if (texto(salida.task_id)) {
        cambio = (await anotar($, l => l.map(x => x.id === salida.task_id && x.estado === 'running'
          ? { ...x, estado: 'killed', fin: ahora } : x))) || cambio
      }
      break
  }
  return cambio
}

const ESTADO_AVISO: Record<string, Trabajo['estado']> = {
  completed: 'completed', failed: 'failed', killed: 'killed', stopped: 'killed',
}

const campo = (texto: string, nombre: string) =>
  new RegExp(`<${nombre}>([\\s\\S]*?)</${nombre}>`).exec(texto)?.[1].trim() ?? ''

// Aviso de fin de un trabajo en segundo plano: su fila pasa a terminada, falló o detenida.
// Un mismo envío puede traer varios avisos (dos shells que acaban a la vez): se aplican todos.
async function oirAviso($: EngineInterface, texto: string) {
  const bloques = [...texto.matchAll(/<task-notification>[\s\S]*?<\/task-notification>/g)].map(m => m[0])
  if (bloques.length === 0) return
  let agentes: AgentInfo[] = []
  let sabeAgentes = true
  try { agentes = await $.agent.list() } catch { sabeAgentes = false }
  const ahora = await $.clock.now()
  for (const bloque of bloques) {
    const id = campo(bloque, 'task-id')
    const estado = ESTADO_AVISO[campo(bloque, 'status')]
    if (!id || !estado) continue
    if (agentes.some(a => a.id === id)) continue
    // Un subagente que ya no sale en la lista pero se vio: no es un trabajo desconocido.
    const noCrear = !sabeAgentes || vistos.has(id)
    const resumen = campo(bloque, 'summary')
    await anotar($, l => {
      const q = l.find(x => x.id === id)
      if (!q) return noCrear ? l : [...l, { id, tipo: 'desconocido', desc: resumen || id, estado, inicio: ahora, fin: ahora }]
      // Una fila que acabó sin aviso (`ended`) toma el estado real del aviso, y se vuelve a avisar de ella.
      if (q.estado === 'ended' && !q.oculto) return l.map(x => x === q ? { ...x, estado, fin: ahora, avisado: false } : x)
      return q.estado === 'running' || q.estado === 'scheduled'
        ? l.map(x => x === q ? { ...x, estado, fin: ahora } : x)
        : l
    })
  }
}

// Los shells que acaban con la respuesta final de su subagente: lo dice la API, no se deduce.
// El motor los corta ahí, así que quedan detenidos, no terminados.
async function oirFinDeAgente($: EngineInterface, agentId: string | undefined) {
  if (!agentId) return
  const ahora = await $.clock.now()
  await anotar($, l => l.some(x => x.conAgente && x.agente === agentId && x.estado === 'running')
    ? l.map(x => x.conAgente && x.agente === agentId && x.estado === 'running' ? { ...x, estado: 'killed', fin: ahora } : x)
    : l)
}

// Un fin visto sin su aviso: lo que `background_tasks` de un Stop (o SubagentStop) ya no lista ha acabado. La API no
// dice cómo, así que la fila queda `ended`, nunca ✓ ni ✗. Con `undefined` no se sabe nada y no se toca. `agente` es
// el subagente que para (`agent_id`); sin él, la sesión principal: cada parada cierra solo lo suyo.
async function conciliar($: EngineInterface, vivos: readonly { id: string }[] | undefined, agente: string | undefined): Promise<boolean> {
  if (!Array.isArray(vivos)) return false
  const ids = new Set(vivos.map(v => v.id))
  const ahora = await $.clock.now()
  const acabo = (x: Trabajo) => x.estado === 'running' && x.agente === agente && !ids.has(x.id)
  return anotar($, l => l.some(acabo) ? l.map(x => acabo(x) ? { ...x, estado: 'ended', fin: ahora } : x) : l)
}

// Quita lo que ya no se ve y devuelve lo que ha terminado desde el último aviso.
async function limpiarRegistro($: EngineInterface, ahora: number): Promise<{ tabla: Trabajo[]; recien: Trabajo[] }> {
  let recien: Trabajo[] = []
  let tabla: Trabajo[] = []
  try {
    tabla = await update($, registro, l => {
      recien = []
      // Las terminadas no se borran (un aviso tardío no debe crear otra fila): pasado RESTO_MS quedan ocultas.
      const nueva = l.map(x => {
        if (x.oculto) return x
        if (x.fin !== null) {
          if (ahora - x.fin >= RESTO_MS) return { ...x, oculto: true }
          if (x.avisado) return x
          recien.push(x)
          return { ...x, avisado: true }
        }
        // Una de un salto desaparece cuando pasa su hora; una que se repite sigue hasta CronDelete.
        return x.estado === 'scheduled' && !x.repite && x.salta !== undefined && ahora >= x.salta
          ? { ...x, fin: ahora, oculto: true } : x
      })
      return nueva.some((x, i) => x !== l[i]) ? nueva : l
    })
    tabla = tabla.filter(x => !x.oculto)
  } catch { /* sin registro */ }
  return { tabla, recien }
}

// Una fila de la tabla: lo de un subagente o lo del registro, con lo mismo que se pinta.
type Fila = {
  id: string; desc: string; tipo: string; modelo: string; tokens: string; estado: { icono: string; texto: string; color: string }
  tiempo: string; coste: string
}

function estadoTrabajo(x: Trabajo): { icono: string; texto: string; color: string } {
  if (x.estado === 'scheduled') return { icono: '◌', texto: t().programada, color: C.ambar }
  if (x.estado === 'ended') return { icono: '○', texto: t().acabo, color: C.alga }
  return estado(x.estado)
}

// «en 12m», «en 1h05», «en 30s» («in 12m» en inglés).
function enTiempo(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const x = s < 60 ? `${s}s` : s < 3600 ? `${Math.ceil(s / 60)}m`
    : `${Math.floor(s / 3600)}h${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}`
  return t().dentroDe(x)
}

function tiempoTrabajo(x: Trabajo): string {
  if (x.estado === 'scheduled') {
    const falta = x.salta === undefined ? '' : x.salta > foto.ahora ? enTiempo(x.salta - foto.ahora) : ''
    return x.repite ? ('↻' + (falta ? ' ' + falta : '')) : falta
  }
  return duracion((x.fin ?? foto.ahora) - x.inicio)
}

const TIPO_TRABAJO = (x: Trabajo) => {
  const T = t()
  return { shell: T.tShell, monitor: T.tMonitor, workflow: T.tWorkflow, programada: T.programada, desconocido: T.desconocido }[x.tipo]
}

function filasTabla(amplia: boolean): Fila[] {
  const agentes = foto.agentes.map((a): Fila => {
    const ef = amplia ? esfuerzo(a.effort) : ''
    return { id: 'ag' + a.id, desc: a.description || a.label, tipo: a.type, estado: estado(estadoAgente(a)),
      modelo: nombreModelo(a.model) + (ef ? ' · ' + ef : ''), tokens: miles(a.tokenCount), tiempo: tiempoDe(a), coste: dolares(a.cost) }
  })
  const trabajos = foto.trabajos.map((x): Fila => ({
    id: 'tr' + x.id, desc: (x.agente ? '↳ ' : '') + x.desc, tipo: TIPO_TRABAJO(x), estado: estadoTrabajo(x),
    modelo: '', tokens: '', tiempo: tiempoTrabajo(x), coste: '',
  }))
  return [...agentes, ...trabajos]
}

const CI = {
  ok: { icono: '✓', tono: 'verde' },
  fallo: { icono: '✗', tono: 'magenta' },
  marcha: { icono: '●', tono: 'celeste' },
  cola: { icono: '◌', tono: 'ambar' },
} as const

// Lee modelo, uso, agentes y temperatura; redibuja solo si algo cambió.
async function refrescar($: EngineInterface) {
  try {
    foto.modelo = await $.session.model()
  } catch { /* sin modelo todavía */ }
  try {
    foto.usage = await $.session.usage()
  } catch { /* sin cifras todavía */ }
  // El tope de compactación sale del desglose local (sin peticiones); se relee cada 5 min.
  try {
    const ahora = await $.clock.now()
    if (ahora - ultimoTope > 300_000) {
      ultimoTope = ahora
      const bd = (await $.session.usage({ breakdown: 'summary' })).context.breakdown
      foto.tope = bd && bd.isAutoCompactEnabled && bd.autoCompactThreshold ? bd.autoCompactThreshold : null
    }
  } catch { /* sin desglose */ }
  let recien: AgentInfo[] = []
  try {
    const v = visibles(await $.agent.list(), await $.clock.now())
    foto.agentes = v.tabla
    recien = v.recien
  } catch { /* sin agentes */ }
  await refrescarTemp($)
  foto.ahora = await $.clock.now()
  const reg = await limpiarRegistro($, foto.ahora)
  foto.trabajos = reg.tabla
  for (const x of reg.recien) {
    if (x.tipo === 'programada') continue
    const e = estadoTrabajo(x)
    try {
      $.ui.toast(`${e.icono} ${x.desc} · ${e.texto} (${tiempoTrabajo(x)})`,
        { timeoutMs: x.estado === 'completed' || x.estado === 'ended' ? 6000 : 15000 })
    } catch { /* sin avisos */ }
  }
  for (const a of recien) {
    const e = estado(estadoAgente(a))
    try {
      $.ui.toast(`${e.icono} ${a.description || a.label} · ${e.texto} (${tiempoDe(a)}, ${dolares(a.cost)})`,
        { timeoutMs: estadoAgente(a) === 'completed' ? 6000 : 15000 })
    } catch { /* sin avisos */ }
  }
  // Lo que acaba de terminar se quita a los RESTO_MS justos, sin esperar al siguiente reloj de 10 s.
  if (recien.length > 0 || reg.recien.length > 0) $.clock.after(RESTO_MS + 100, () => { void refrescar($).catch(() => {}) })
  const u = foto.usage
  const nueva = JSON.stringify([
    idioma,
    foto.proyecto, foto.rama, foto.modelo, foto.tarea, foto.sinCommit, foto.sinSubir, foto.tope,
    Math.round(foto.temp.cpu ?? 0), Math.round(foto.temp.gpu ?? 0),
    u?.context.percent, u?.context.tokens, u?.cost?.usd.toFixed(2),
    u?.rateLimits.map(r => [r.kind, r.percentUsed, r.resetsAt]),
    u?.promptCache?.expiresAt ? Math.round((u.promptCache.expiresAt - foto.ahora) / 60000) : null,
    foto.agentes.map(a => [a.id, estadoAgente(a), a.model, a.effort, Math.round(a.tokenCount / 1000), a.cost?.usd.toFixed(2),
      Math.floor((foto.ahora - a.startTime) / 10_000)]),
    foto.trabajos.map(x => [x.id, x.estado, x.desc, x.fin, x.repite, x.salta && Math.floor(Math.max(0, x.salta - foto.ahora) / 60000),
      Math.floor((foto.ahora - x.inicio) / 10_000)]),
    foto.ci,
    Math.floor(foto.ahora / 60000),
  ])
  avisar($)
  if (nueva !== firma) {
    firma = nueva
    $.ui.invalidate('ui.render')
  }
  await ajustarPanel($)
}

// Cifras ya calculadas que comparten el pie y el panel.
function cifras() {
  const u = foto.usage
  const ctx = u?.context
  const ctxPct = !ctx
    ? undefined
    : foto.tope && ctx.tokens !== undefined
      ? (ctx.tokens / foto.tope) * 100
      : ctx.percent ?? (ctx.tokens !== undefined ? (ctx.tokens / ctx.window) * 100 : undefined)
  const limites = (u?.rateLimits ?? []).map(r => {
    const ms = r.resetsAt ? Date.parse(r.resetsAt) - foto.ahora : NaN
    return { nombre: ventana(r.kind), pct: r.percentUsed, reinicio: Number.isFinite(ms) ? falta(ms) : '' }
  })
  const cache = u?.promptCache?.expiresAt
  return { u, ctx, ctxPct, limites, cache }
}

// ── Panel y comandos ────────────────────────────────────────────────────────────────────

const PANEL = 'gvterm'

// Ancho del último dibujo del panel y filas pedidas la última vez que se abrió.
let anchoVisto = 0
let filasPedidas = 0

// Columnas de arriba por línea: cuatro, dos o una.
const porLineaDe = (ancho: number) => ancho >= 96 ? 4 : ancho >= 62 ? 2 : 1
const anchoColumna = (ancho: number) => Math.floor((ancho - 2) / porLineaDe(ancho))

// Filas que necesita el panel: las columnas (que bajan de línea con poco ancho) y la tabla de segundo plano (subagentes y registro).
// Sin pedirlas, la terminal recorta por abajo y las filas de los agentes no se ven.
function filasPanel(): number {
  const ancho = anchoVisto || 120
  const porLinea = porLineaDe(ancho)
  // Alto de cada columna, con su título: sesión, uso, límites (una fila por ventana) y máquina.
  const altos = [6, 5, 1 + Math.max(1, foto.usage?.rateLimits.length ?? 0), 4]
  let filas = 0
  for (let i = 0; i < altos.length; i += porLinea) filas += Math.max(...altos.slice(i, i + porLinea))
  const n = foto.agentes.length + foto.trabajos.length
  if (n > 0) filas += 2 + n // separador, cabecera y una por agente
  return Math.min(255, Math.max(6, filas))
}

async function abrirPanel($: EngineInterface) {
  filasPedidas = filasPanel()
  return $.ui.open({ id: PANEL, title: t().tituloPanel, rows: filasPedidas })
}

// Con el panel abierto, lo vuelve a pedir cuando cambia lo que ocupa.
async function ajustarPanel($: EngineInterface) {
  try {
    if (filasPanel() === filasPedidas) return
    if ((await $.ui.panes()).some(p => p.id === PANEL)) await abrirPanel($)
  } catch { /* sin panel */ }
}

async function alternarPanel($: EngineInterface): Promise<string> {
  const abierto = (await $.ui.panes()).some(p => p.id === PANEL)
  if (abierto) {
    await $.ui.close({ id: PANEL })
    $.ui.invalidate('ui.render')
    return t().panelCerrado
  }
  const r = await abrirPanel($)
  $.ui.invalidate('ui.render')
  return r.isPlaced ? t().panelAbierto : t().panelEspera
}

async function registrarComandos($: EngineInterface) {
  await $.command.register({ name: 'gvterm', description: t().descPanel })
  await $.command.register({ name: 'gvterm-lang', description: t().descIdioma })
}

async function cambiarIdioma($: EngineInterface, args: string): Promise<string> {
  if (!args.trim()) return t().idiomaActual
  const nuevo = leerIdioma(args)
  if (!nuevo) return t().idiomaMal(args.trim())
  idioma = nuevo
  try { await $.store.set('lang', nuevo) } catch { /* solo esta sesión */ }
  await registrarComandos($)
  // Un panel abierto cambia de título; uno cerrado se queda cerrado.
  if ((await $.ui.panes()).some(p => p.id === PANEL)) {
    await abrirPanel($)
  }
  firma = ''
  await refrescar($)
  return t().idiomaPuesto
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await cargarIdioma($)
    await cargarTema($)
    await registrarComandos($)
    await refrescarGit($)
    await refrescar($)
    $.clock.every(10_000, () => { void refrescar($) })
    $.clock.every(30_000, () => { void refrescarGit($).then(() => refrescar($)) })
    void refrescarCI($).then(() => refrescar($)).catch(() => {})
    $.clock.every(300_000, () => { void refrescarCI($).then(() => refrescar($)) })
    return next(e)
  })

  // El tema cambiado desde /config cambia la paleta en el acto.
  on('config.set', { key: 'theme' }, async ($, e, next) => {
    const r = await next(e)
    if (r.deny === undefined) {
      ponerTema(r.value)
      $.ui.invalidate('ui.render')
    }
    return r
  })

  on('command.run', { command: 'gvterm' }, async $ => ({ text: await alternarPanel($) }))
  on('command.run', { command: 'gvterm-lang' }, async ($, e) => ({ text: await cambiarIdioma($, e.args) }))

  // La sesión (o un subagente) para y dice qué sigue en vuelo: lo que falta del registro ha acabado.
  on('classic.Stop', async ($, e, next) => {
    try {
      await conciliar($, e.background_tasks, undefined)
      await refrescar($)
    } catch { /* sin registro */ }
    return next(e)
  })
  on('classic.SubagentStop', async ($, e, next) => {
    try {
      await conciliar($, e.background_tasks, e.agent_id)
      await refrescar($)
    } catch { /* sin registro */ }
    return next(e)
  })

  // El informe de un subagente: su estado ya cambió, la tabla no espera al reloj.
  on('agent.report', async ($, e, next) => {
    const r = await next(e)
    void refrescar($).catch(() => {})
    return r
  })

  on('turn.complete', async ($, e, next) => {
    await oirFinDeAgente($, e.agentId)
    await refrescarGit($)
    await refrescar($)
    return next(e)
  })

  // Un subagente recién lanzado aparece sin esperar al reloj.
  on('agent.spawn', async ($, e, next) => {
    const r = await next(e)
    void refrescar($).catch(() => {})
    return r
  })

  // Altas y bajas del Trabajo en segundo plano: se oye la salida de la herramienta sin cambiarla.
  on('tool.call', async ($, e, next) => {
    const r = await next(e)
    try {
      if (await oirHerramienta($, e as Record<string, any>, r.result)) void refrescar($).catch(() => {})
    } catch { /* sin registro */ }
    return r
  })

  // Aviso de fin de un trabajo en segundo plano: llega como entrada de la sesión.
  on('prompt.submit', async ($, e, next) => {
    if (e.origin?.kind === 'task-notification') {
      try {
        await oirAviso($, e.text)
        void refrescar($).catch(() => {})
      } catch { /* sin registro */ }
    }
    return next(e)
  })

  // Segundo canal del aviso de fin: la fila de la sesión que lo guarda (origin `task-notification`), con su texto.
  // Se oye sin cambiarla; aplicar un mismo aviso dos veces no cambia nada la segunda.
  on('session.append', async ($, e, next) => {
    if (e.origin.kind === 'task-notification') {
      try {
        const texto = e.message.content.map(b => b.type === 'text' && typeof b.text === 'string' ? b.text : '').join('\n')
        await oirAviso($, texto)
        void refrescar($).catch(() => {})
      } catch { /* sin registro */ }
    }
    return next(e)
  })

  on('session.measure', async ($, e, next) => {
    await refrescar($)
    return next(e)
  })

  // Pie bajo el prompt: una línea de resumen; el detalle, en el panel (/gvterm).
  on('ui.render', { component: 'StatusLine' }, async ($, e, next) => {
    if (!foto.proyecto) {
      return next(e)
    }
    const { Box, Text } = $.ui.resolve(e)
    const { ctxPct, limites } = cifras()
    const sep = <Text color={C.alga}> │ </Text>
    const n = activos().length
    return (
      <Box flexDirection="row" height={1} overflow="hidden">
        <Text bold color={C.acento}>◆ {foto.proyecto}</Text>
        {foto.rama ? <Text color={C.tinta}> ⎇ {foto.rama}</Text> : null}
        {sep}
        {e.props.isWorking ? <Text color={C.celeste}>{t().trabajando}</Text> : <Text color={C.verde}>{t().listo}</Text>}
        {sep}
        <Text color={C.acento}>{nombreModelo(foto.modelo)}</Text>
        {n > 0 ? <Text color={C.celeste}>{t().subagentes(n)}</Text> : null}
        {ctxPct !== undefined ? sep : null}
        {ctxPct !== undefined ? <Text color={colorPorciento(ctxPct)}>ctx {Math.round(ctxPct)}%</Text> : null}
        {limites.map(l => (
          <Text key={'l' + l.nombre} color={colorPorciento(l.pct)}>  {l.nombre} {Math.round(l.pct)}%</Text>
        ))}
        {foto.temp.cpu !== null ? sep : null}
        {foto.temp.cpu !== null ? <Text color={colorTemp(foto.temp.cpu)}>CPU {Math.round(foto.temp.cpu)}°</Text> : null}
        {foto.temp.gpu !== null ? <Text color={colorTemp(foto.temp.gpu)}> GPU {Math.round(foto.temp.gpu)}°</Text> : null}
        {foto.sinSubir ? <Text color={C.ambar}>  {t().sinSubir(foto.sinSubir)}</Text> : null}
        <Text color={C.alga}>   /gvterm</Text>
      </Box>
    )
  })

  // Panel: cuatro columnas (sesión, uso, límites, máquina) y, debajo, la tabla de subagentes.
  // Con poco ancho, las columnas pasan a la línea siguiente en vez de apretarse.
  on('ui.render', { component: 'Pane', requestId: PANEL }, async ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    const { u, ctx, ctxPct, limites, cache } = cifras()
    const T = t()
    const ancho = e.props.bodyColumns || e.viewport?.columns || 120
    const anchoCol = anchoColumna(ancho)
    anchoVisto = ancho
    const ETIQ = 9
    const nada = <Text color={C.alga}>—</Text>

    const fila = (etiqueta: string, valor: RenderChildren, clave = etiqueta) => (
      <Box key={'f' + clave} flexDirection="row">
        <Box width={ETIQ} flexShrink={0}><Text color={C.alga}>{etiqueta}</Text></Box>
        <Box flexShrink={1}>{valor}</Box>
      </Box>
    )
    const columna = (titulo: string, filas: RenderChildren[]) => (
      <Box key={'c' + titulo} flexDirection="column" width={anchoCol} flexShrink={0} paddingRight={1}>
        <Text bold color={C.acento}>{titulo}</Text>
        {filas}
      </Box>
    )

    let repo: RenderChildren = nada
    if (foto.sinSubir) {
      repo = <Text color={C.ambar}>{T.sinSubir(foto.sinSubir)}{foto.sinCommit ? ` ✚${foto.sinCommit}` : ''}</Text>
    } else if (foto.sinCommit > 0) {
      repo = <Text color={C.ambar}>{T.sinCommit(foto.sinCommit)}</Text>
    } else if (foto.sinSubir === 0) {
      repo = <Text color={C.verde}>{T.alDia}</Text>
    }

    const sesion = columna(T.sesion, [
      fila(T.proyecto, <Text bold color={C.tinta} wrap="truncate-end">{foto.proyecto}</Text>),
      fila(T.rama, <Text color={C.tinta} wrap="truncate-middle">{foto.rama || '—'}</Text>),
      fila(T.tarea, (
        <Box flexDirection="row">
          <Text color={C.tinta}>{foto.tarea || '—'}</Text>
          {foto.ci ? <Text color={foto.ci.actual ? C[CI[foto.ci.estado].tono] : C.alga}> CI {CI[foto.ci.estado].icono}</Text> : null}
        </Box>
      )),
      fila(T.repo, repo),
      fila(T.modelo, <Text bold color={C.acento}>{nombreModelo(foto.modelo)}</Text>),
    ])

    const uso = columna(T.uso, [
      fila(T.contexto, ctxPct !== undefined
        ? <Text color={colorPorciento(ctxPct)}>{barra(ctxPct, 6)} {Math.round(ctxPct)}%</Text>
        : nada),
      fila(T.tokens, ctx?.tokens !== undefined
        ? <Text color={C.tinta}>{miles(ctx.tokens)}/{miles(foto.tope ?? ctx.window)}</Text>
        : nada),
      fila(T.coste, u?.cost
        ? <Text color={C.tinta}>${u.cost.usd.toFixed(2)}{u.cost.hasUnknownPrice ? '+' : ''}</Text>
        : nada),
      fila(T.cache, cache === undefined
        ? nada
        : cache > foto.ahora
          ? <Text color={C.verde}>✓ {falta(cache - foto.ahora)}</Text>
          : <Text color={C.ambar}>{T.fria}</Text>),
    ])

    const lim = columna(T.limites, limites.length === 0
      ? [<Text key="sd" color={C.alga}>{T.sinDatos}</Text>]
      : limites.map(l => fila(l.nombre, (
        <Box flexDirection="row">
          <Text color={colorPorciento(l.pct)}>{barra(l.pct, 4)} {Math.round(l.pct)}%</Text>
          {l.reinicio ? <Text color={C.alga} wrap="truncate-end"> ↻{l.reinicio}</Text> : null}
        </Box>
      ))))

    const n = activos().length
    const maquina = columna(T.maquina, [
      fila('CPU', foto.temp.cpu !== null ? <Text color={colorTemp(foto.temp.cpu)}>{Math.round(foto.temp.cpu)} °C</Text> : nada),
      fila('GPU', foto.temp.gpu !== null ? <Text color={colorTemp(foto.temp.gpu)}>{Math.round(foto.temp.gpu)} °C</Text> : nada),
      fila(T.agentes, n > 0
        ? <Text color={C.celeste}>{T.enMarcha(n)}</Text>
        : <Text color={C.alga}>{T.ninguno}</Text>),
    ])

    const partes: RenderChildren[] = [
      <Box key="cols" flexDirection="row" flexWrap="wrap">{[sesion, uso, lim, maquina]}</Box>,
    ]

    const tabla = filasTabla(ancho >= 96)
    if (tabla.length > 0) {
      // Con ancho, la tabla cae bajo las columnas de arriba (cada cuarto); con poco, sin tipo
      // y con el estado reducido a su icono.
      const dentro = ancho - 2
      const q = Math.floor(dentro / 4)
      const amplia = ancho >= 96
      // Tipo, solo lo que ocupa su texto más largo (con un cuarto como tope): el resto es para la descripción.
      const tipoAncho = Math.min(q, Math.max(...[T.tipo, ...tabla.map(f => f.tipo)].map(s => [...(s ?? '')].length)) + 1)
      const w = amplia
        ? { desc: 0, tipo: tipoAncho, modelo: q - 7, tokens: 7, estado: 14, tiempo: 11, coste: Math.max(7, q - 25) }
        : { desc: 0, tipo: 0, modelo: 11, tokens: 6, estado: 3, tiempo: 10, coste: 7 }
      // Tiempo y Estado caben «↻ in 1h05» y «◌ programada»; la descripción se queda con el resto.
      w.desc = Math.max(12, dentro - (w.tipo + w.modelo + w.tokens + w.estado + w.tiempo + w.coste))
      const col = (key: string, ancha: number, hijo: RenderChildren) => ancha > 0
        ? <Box key={key} width={ancha} flexShrink={0} paddingRight={1}>{hijo}</Box>
        : null
      const celda = (key: string, ancha: number, texto: string, color: string, bold = false) =>
        col(key, ancha, <Text color={color} bold={bold} wrap="truncate-end">{texto}</Text>)
      // El separador lleva la leyenda de colores: no gasta una fila más.
      const leyenda = (['running', 'waiting', 'completed', 'failed'] as const).map(estado)
      const usado = leyenda.reduce((n, e) => n + e.texto.length + 4, 2)
      partes.push(
        <Box key="sep" flexDirection="row" height={1} overflow="hidden">
          <Text color={C.alga}>──</Text>
          {leyenda.map(e => <Text key={'ly' + e.texto} color={e.color}> {e.icono} {e.texto} </Text>)}
          <Text color={C.alga}>{'─'.repeat(Math.max(0, dentro - usado))}</Text>
        </Box>,
        <Box key="cab" flexDirection="row">
          {celda('h0', w.desc, T.subagentesT, C.acento, true)}
          {celda('h1', w.tipo, T.tipo, C.alga)}
          {celda('h2', w.modelo, amplia ? T.modeloT : T.modelo, C.alga)}
          {celda('h3', w.tokens, T.tokens, C.alga)}
          {celda('h4', w.estado, amplia ? T.estado : '', C.alga)}
          {celda('h5', w.tiempo, T.tiempo, C.alga)}
          {celda('h6', w.coste, T.coste, C.alga)}
        </Box>,
      )
      for (const f of tabla) {
        partes.push(
          <Box key={f.id} flexDirection="row">
            {celda('c0', w.desc, f.desc, C.tinta)}
            {celda('c1', w.tipo, f.tipo, C.alga)}
            {celda('c2', w.modelo, f.modelo, C.acento)}
            {celda('c3', w.tokens, f.tokens, C.tinta)}
            {celda('c4', w.estado, amplia ? `${f.estado.icono} ${f.estado.texto}` : f.estado.icono, f.estado.color)}
            {celda('c5', w.tiempo, f.tiempo, C.tinta)}
            {celda('c6', w.coste, f.coste, C.tinta)}
          </Box>,
        )
      }
    }

    return <Box flexDirection="column" paddingX={1}>{partes}</Box>
  })

  // Cada herramienta lleva delante su Etiqueta de herramienta; la que falla, en magenta con ✗.
  on('ui.render', { component: 'ToolUse' }, async ($, e, next) => {
    if (e.surface !== 'terminal') {
      return next(e)
    }
    const { Box, Text } = $.ui.resolve(e)
    const etiqueta = tipo(e.props.tool)
    const mal = e.props.isErrored
    const fila = await next(e)
    return (
      <Box flexDirection="row">
        <Text bold color={mal ? C.magenta : C.alga}>{(mal ? `${etiqueta} ✗` : etiqueta).padEnd(9)}</Text>
        <Box flexDirection="column" flexShrink={1}>{fila}</Box>
      </Box>
    )
  })

  // Confirmaciones de permisos: recuadro ámbar que no se pasa por alto.
  on('ui.render', { component: 'Ask' }, async ($, e, next) => {
    const { Box, Text } = $.ui.resolve(e)
    return (
      <Box flexDirection="column" borderStyle="round" borderColor={C.ambar}>
        <Text bold color={C.ambar}>{t().confirmacion(e.props.tool)}</Text>
        {await next(e)}
      </Box>
    )
  })

  // Preguntas a la persona: recuadro ámbar.
  on('ui.render', { component: 'AskUserQuestion' }, async ($, e, next) => {
    if (e.surface !== 'terminal') {
      return next(e)
    }
    const { Box, Text } = $.ui.resolve(e)
    return (
      <Box flexDirection="column" borderStyle="round" borderColor={C.ambar}>
        <Text bold color={C.ambar}>{t().preguntas(e.props.questions.length)}</Text>
        {await next(e)}
      </Box>
    )
  })
}
