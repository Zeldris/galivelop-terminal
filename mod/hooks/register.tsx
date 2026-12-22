// GVTerm (Galivelop Terminal): barra de estado, panel en tabla, etiquetas de herramienta
// y preguntas y confirmaciones destacadas, en castellano o en inglés (/gvterm-lang es|en).
import { atom, update } from 'claude-code'
import type { AgentInfo, CommandPresentation, EngineInterface, Register, RenderChildren, SessionUsage } from 'claude-code'
import type { AccionIA, Trabajo } from '../types'

// ── Idioma ──────────────────────────────────────────────────────────────────────────────

type Idioma = 'es' | 'en'

const TXT = {
  es: {
    leer: 'LEE', editar: 'EDITA', shell: 'SHELL', agente: 'AGENTE', web: 'WEB', skill: 'SKILL', mcp: 'MCP', otra: 'OTRA',
    ya: 'ya',
    v5h: '5 h', vSemana: 'semana', vGasto: 'gasto',
    trabajando: '● trabajando', listo: '✓ lista',
    esperaPide: {
      'permission prompt': '◌ espera: permiso', 'input needed': '◌ espera: pregunta', 'dialog open': '◌ espera: diálogo',
      'goal proposal': '◌ espera: objetivo', 'sandbox request': '◌ espera: sandbox', 'worker request': '◌ espera: compañero',
    } as Record<string, string>,
    esperaPermiso: (tool: string) => `◌ espera: permiso ${tool}`,
    esperaLimite: '◌ espera: límite',
    esperaLimiteDe: (v: string) => `◌ espera: límite ${v}`,
    esperaPlano: (n: number) => `● espera: 2.º plano (${n})`,
    dias: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'],
    sinSubir: (n: number) => `◌ ↑${n} sin subir`,
    sinCommit: (n: number) => `◌ ✚${n} sin commit`,
    alDia: '✓ al día',
    atrasado: (n: number) => `↓${n} atrás de origin`, sinRemota: 'sin rama remota',
    faltanF: 'Faltan', aCompactar: (x: string) => `${x} a compactar`,
    ritmoSi: (en: string) => `ritmo: 100% en ${en}, antes del reinicio`, ritmoNo: 'ritmo: no llegas',
    haceDias: (d: number) => d === 0 ? 'hoy' : `hace ${d} d`,
    gastoHoy: 'hoy', gastoMedia: 'media',
    sesion: 'SESIÓN', uso: 'USO', limites: 'LÍMITES', maquina: 'MÁQUINA', subagentesT: 'SEGUNDO PLANO',
    ecosistemaT: 'ECOSISTEMA', iaLocal: (n: number) => `IA local: ${n}`,
    buzonResumen: (n: number) => `Buzón: ${n}`,
    grunResumen: (n: number, e: number) => `grun: ${n} ${n === 1 ? 'fila' : 'filas'}${e > 0 ? `, ${e} esperando` : ''}`,
    proyecto: 'Proyecto', rama: 'Rama', tarea: 'Tarea', repo: 'Repo', modelo: 'Modelo',
    contexto: 'Contexto', tokens: 'Tokens', coste: 'Coste', cache: 'Caché', fria: '◌ fría',
    modeloT: 'Modelo · esfuerzo', tiempo: 'Tiempo', sinDatos: 'tras la 1.ª respuesta',
    memoria: 'Memoria', cargado: 'Cargado', descarga: 'Descarga', nunca: 'nunca',
    mIA: 'IA local', nCargados: (n: number) => `${n} ${n === 1 ? 'cargado' : 'cargados'}`,
    nTrabajan: (m: number) => `${m} ${m === 1 ? 'trabaja' : 'trabajan'}`, lineaIA: (n: number) => `IA ${n}`,
    agentes: 'Agentes', enMarcha: (n: number) => `● ${n} en marcha`, ninguno: 'ninguno',
    tipo: 'Tipo', estado: 'Estado', trabaja: 'trabaja', espera: 'espera', enCola: 'en cola',
    hecho: 'terminado', fallo: 'falló', parado: 'detenido', acabo: 'acabó', reposo: 'reposo',
    programada: 'programada', desconocido: 'desconocido', dentroDe: (x: string) => `en ${x}`, diasCortos: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], tShell: 'shell', tMonitor: 'monitor', tWorkflow: 'workflow', tOllama: 'ollama', tLlama: 'llama.cpp', tLmStudio: 'lm studio',
    tGrun: 'grun', tCola: 'Cola', tPeticion: 'Petición', tServicio: 'Servicio', svMarcha: 'en marcha', svParado: 'parado', tVigilancia: 'Vigilancia', vgUltimo: 'último', vgBien: 'acabó bien', vgCortado: 'cortado', vgInterrumpido: 'interrumpido', vgMax: 'máx', vgPausa: 'pausa', vgTope: 'al tope', vgMenos: '<1 min', vgHace: (x: string) => `hace ${x}`, tAviso: 'Aviso', sinTurno: '⚠ sin turno de GPU', pico: 'pico', de: 'de',
    mRam: 'RAM', mSwap: 'Swap', mHome: 'Disco ~', mTmp: '/tmp', mBateria: 'Batería', mRed: 'Red', mCpuC: 'CPU °C', mCpuPct: 'CPU %', mGpuUso: 'Uso GPU', mVram: 'VRAM',
    libres: 'libres', cargando: 'cargando', sinCargar: 'sin cargar', sinRed: 'sin red',
    confirmacion: (tool: string) => `◌ CONFIRMACIÓN · Claude quiere usar ${tool}`,
    preguntas: (n: number) => n === 1 ? '◌ PREGUNTA PARA TI' : `◌ ${n} PREGUNTAS PARA TI`,
    avisoContexto: (pct: number, tope: string) =>
      `Contexto al ${pct} % del tope de compactación (${tope}): buen momento para subir y pedir /clear`,
    avisoLimite: (v: string, pct: number, en: string) => `Límite ${v} al ${pct} %` + (en ? `; se reinicia en ${en}` : ''),
    avisoRam: (pct: number, mayor: string) =>
      `✗ RAM al ${pct} %` + (mayor ? ` (lo que más usa: ${mayor})` : '') + ': cierra lo que no uses',
    avisoDisco: (disco: string, pct: number, libre: string) => `✗ ${disco} al ${pct} %, ${libre} libres: libera espacio`,
    avisoTemp: (sensor: string, c: number) => `✗ ${sensor} a ${c} °C: para o aligera lo que carga la máquina`,
    avisoBateria: (pct: number) => `✗ Batería al ${pct} % sin cargar: enchufa el cargador`,
    tituloPanel: 'GVTerm · estado de la sesión',
    panelCerrado: 'Panel de GVTerm cerrado.',
    panelAbierto: 'Panel de GVTerm abierto.',
    panelEspera: 'El panel se abrirá cuando la terminal sea más ancha.',
    descPanel: 'GVTerm: abre o cierra el panel de estado (full: a ventana entera; mini: una fila sobre el prompt)',
    panelLleno: 'Panel de GVTerm a ventana entera (Esc lo devuelve a su sitio).',
    panelSinLleno: 'La ventana entera pide la pantalla completa de Claude Code: Panel de GVTerm abierto donde cabe.',
    descFull: 'GVTerm: abre el panel de estado a ventana entera',
    descMini: 'GVTerm: pone o quita el resumen de una fila sobre el prompt',
    miniPuesto: 'Resumen de GVTerm sobre el prompt.',
    miniNoPuesto: 'No se pudo cerrar el Panel de GVTerm (otro mod lo impide): el resumen no se ha puesto.',
    miniQuitado: 'Resumen de GVTerm quitado.',
    argPanelMal: (a: string) => `No conozco «${a}». Usa /gvterm, /gvterm full, /gvterm mini, /gvterm right, /gvterm bottom o /gvterm <vista> (general, sesion, maquina, procesos, ecosistema).`,
    argHint: '[full|mini|right|bottom|general|sesion|maquina|procesos|ecosistema]',
    panelDerecha: 'Panel de GVTerm a la derecha del chat.',
    panelAbajo: 'Panel de GVTerm encima del prompt.',
    panelParaDerecha: 'Panel de GVTerm abierto encima del prompt. Para verlo a la derecha, activa la pantalla completa de Claude Code: /tui fullscreen.',
    panelParaAbajo: 'Panel de GVTerm abierto a la derecha. Para verlo encima del prompt, quita la pantalla completa de Claude Code: /tui default.',
    panelEstrecho: (min: number) => `Panel de GVTerm abierto; a la derecha solo cabe con ${min} columnas o más: ensancha la ventana.`,
    panelVista: (n: string) => `Panel de GVTerm: vista ${n}.`,
    vistaNombre: { general: 'General', sesion: 'Sesión', maquina: 'Máquina', procesos: 'Procesos', ecosistema: 'Ecosistema' } as Record<string, string>,
    vacioMaquina: 'Sin datos de la máquina: hacen falta sensores de temperatura (k10temp, coretemp, amdgpu) o un servidor de IA local (Ollama, llama.cpp, LM Studio) en marcha.',
    vacioProcesos: 'Nada en segundo plano: lanza un subagente, un shell o un monitor en segundo plano y saldrá aquí.',
    sistema: 'Procesos de la sesión y servicios',
    sistemaCols: ['Proceso', 'RAM', 'CPU', 'Tiempo'],
    sistemaMas: (n: number) => `+${n} más`,
    buzonVacio: 'Buzón de gvsd: nada pendiente.',
    vacioEcosistema: 'Sin filas de grun: instala `grun` y lanza un trabajo con él, y saldrá aquí.',
    miniSubagentes: (n: number) => `${n} subagente${n === 1 ? '' : 's'}`,
    miniShells: (n: number) => `${n} shell${n === 1 ? '' : 's'}`,
    miniMonitores: (n: number) => `${n} monitor${n === 1 ? '' : 'es'}`,
    miniWorkflows: (n: number) => `${n} workflow${n === 1 ? '' : 's'}`,
    miniProgramadas: (n: number) => `${n} programada${n === 1 ? '' : 's'}`,
    descIdioma: 'GVTerm: idioma de la interfaz (es | en)',
    idiomaPuesto: 'GVTerm en castellano.',
    idiomaActual: 'GVTerm está en castellano. Cambia con /gvterm-lang en (inglés) o /gvterm-lang es (castellano).',
    idiomaMal: (a: string) => `No conozco el idioma «${a}». Usa /gvterm-lang es o /gvterm-lang en.`,
    flujo: 'FLUJO', siguiente: 'Siguiente', preguntasF: 'Preguntas', compactF: 'Compact.', revision: 'Revisión',
    marca: 'marca', lineasU: 'l.', modoPreguntas: 'preguntas', restrictivo: 'restrictivo', guia: 'guía',
  },
  en: {
    leer: 'READ', editar: 'EDIT', shell: 'SHELL', agente: 'AGENT', web: 'WEB', skill: 'SKILL', mcp: 'MCP', otra: 'OTHER',
    ya: 'now',
    v5h: '5 h', vSemana: 'week', vGasto: 'spend',
    trabajando: '● working', listo: '✓ ready',
    esperaPide: {
      'permission prompt': '◌ waiting: permission', 'input needed': '◌ waiting: question', 'dialog open': '◌ waiting: dialog',
      'goal proposal': '◌ waiting: goal', 'sandbox request': '◌ waiting: sandbox', 'worker request': '◌ waiting: teammate',
    } as Record<string, string>,
    esperaPermiso: (tool: string) => `◌ waiting: ${tool} permission`,
    esperaLimite: '◌ waiting: limit',
    esperaLimiteDe: (v: string) => `◌ waiting: ${v} limit`,
    esperaPlano: (n: number) => `● waiting: background (${n})`,
    dias: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    sinSubir: (n: number) => `◌ ↑${n} unpushed`,
    sinCommit: (n: number) => `◌ ✚${n} uncommitted`,
    alDia: '✓ up to date',
    atrasado: (n: number) => `↓${n} behind origin`, sinRemota: 'no remote branch',
    faltanF: 'Left', aCompactar: (x: string) => `${x} to compact`,
    ritmoSi: (en: string) => `pace: 100% in ${en}, before the reset`, ritmoNo: 'pace: you will not reach it',
    haceDias: (d: number) => d === 0 ? 'today' : `${d} d ago`,
    gastoHoy: 'today', gastoMedia: 'avg',
    sesion: 'SESSION', uso: 'USAGE', limites: 'LIMITS', maquina: 'MACHINE', subagentesT: 'BACKGROUND',
    ecosistemaT: 'ECOSYSTEM', iaLocal: (n: number) => `Local AI: ${n}`,
    buzonResumen: (n: number) => `Inbox: ${n}`,
    grunResumen: (n: number, e: number) => `grun: ${n} ${n === 1 ? 'row' : 'rows'}${e > 0 ? `, ${e} waiting` : ''}`,
    proyecto: 'Project', rama: 'Branch', tarea: 'Task', repo: 'Repo', modelo: 'Model',
    contexto: 'Context', tokens: 'Tokens', coste: 'Cost', cache: 'Cache', fria: '◌ cold',
    modeloT: 'Model · effort', tiempo: 'Time', sinDatos: 'after the 1st reply',
    memoria: 'Memory', cargado: 'Loaded', descarga: 'Unloads', nunca: 'never',
    mIA: 'Local AI', nCargados: (n: number) => `${n} loaded`,
    nTrabajan: (m: number) => `${m} working`, lineaIA: (n: number) => `AI ${n}`,
    agentes: 'Agents', enMarcha: (n: number) => `● ${n} running`, ninguno: 'none',
    tipo: 'Type', estado: 'Status', trabaja: 'working', espera: 'waiting', enCola: 'queued',
    hecho: 'done', fallo: 'failed', parado: 'stopped', acabo: 'ended', reposo: 'idle',
    programada: 'scheduled', desconocido: 'unknown', dentroDe: (x: string) => `in ${x}`, diasCortos: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], tShell: 'shell', tMonitor: 'monitor', tWorkflow: 'workflow', tOllama: 'ollama', tLlama: 'llama.cpp', tLmStudio: 'lm studio',
    tGrun: 'grun', tCola: 'Queue', tPeticion: 'Request', tServicio: 'Service', svMarcha: 'running', svParado: 'stopped', tVigilancia: 'Watch', vgUltimo: 'last', vgBien: 'ended ok', vgCortado: 'cut', vgInterrumpido: 'interrupted', vgMax: 'max', vgPausa: 'pause', vgTope: 'at cap', vgMenos: '<1 min', vgHace: (x: string) => `${x} ago`, tAviso: 'Notice', sinTurno: '⚠ no GPU turn', pico: 'peak', de: 'of',
    mRam: 'RAM', mSwap: 'Swap', mHome: 'Disk ~', mTmp: '/tmp', mBateria: 'Battery', mRed: 'Network', mCpuC: 'CPU °C', mCpuPct: 'CPU %', mGpuUso: 'GPU use', mVram: 'VRAM',
    libres: 'free', cargando: 'charging', sinCargar: 'not charging', sinRed: 'no network',
    confirmacion: (tool: string) => `◌ CONFIRM · Claude wants to use ${tool}`,
    preguntas: (n: number) => n === 1 ? '◌ A QUESTION FOR YOU' : `◌ ${n} QUESTIONS FOR YOU`,
    avisoContexto: (pct: number, tope: string) =>
      `Context at ${pct} % of the compaction limit (${tope}): a good time to push and /clear`,
    avisoLimite: (v: string, pct: number, en: string) => `${v} limit at ${pct} %` + (en ? `; resets in ${en}` : ''),
    avisoRam: (pct: number, mayor: string) =>
      `✗ RAM at ${pct} %` + (mayor ? ` (top user: ${mayor})` : '') + ': close what you do not need',
    avisoDisco: (disco: string, pct: number, libre: string) => `✗ ${disco} at ${pct} %, ${libre} free: free up space`,
    avisoTemp: (sensor: string, c: number) => `✗ ${sensor} at ${c} °C: stop or lighten what is loading the machine`,
    avisoBateria: (pct: number) => `✗ Battery at ${pct} % and not charging: plug in the charger`,
    tituloPanel: 'GVTerm · session status',
    panelCerrado: 'GVTerm panel closed.',
    panelAbierto: 'GVTerm panel opened.',
    panelEspera: 'The panel opens once the terminal is wider.',
    descPanel: 'GVTerm: open or close the status panel (full: whole window; mini: one row above the prompt)',
    panelLleno: 'GVTerm panel in the whole window (Esc puts it back).',
    panelSinLleno: "The whole window needs Claude Code's fullscreen layout: GVTerm panel opened where it fits.",
    descFull: 'GVTerm: open the status panel in the whole window',
    descMini: 'GVTerm: show or hide the one-row summary above the prompt',
    miniPuesto: 'GVTerm summary above the prompt.',
    miniNoPuesto: "Couldn't close the GVTerm panel (another mod is blocking it): summary not set.",
    miniQuitado: 'GVTerm summary removed.',
    argPanelMal: (a: string) => `Unknown "${a}". Use /gvterm, /gvterm full, /gvterm mini, /gvterm right, /gvterm bottom or /gvterm <view> (overview, session, machine, processes, ecosystem).`,
    argHint: '[full|mini|right|bottom|overview|session|machine|processes|ecosystem]',
    panelDerecha: 'GVTerm panel to the right of the chat.',
    panelAbajo: 'GVTerm panel above the prompt.',
    panelParaDerecha: "GVTerm panel opened above the prompt. To see it on the right, turn on Claude Code's fullscreen layout: /tui fullscreen.",
    panelParaAbajo: "GVTerm panel opened on the right. To see it above the prompt, turn off Claude Code's fullscreen layout: /tui default.",
    panelEstrecho: (min: number) => `GVTerm panel opened; it only docks on the right from ${min} columns: widen the window.`,
    panelVista: (n: string) => `GVTerm panel: ${n} view.`,
    vistaNombre: { general: 'Overview', sesion: 'Session', maquina: 'Machine', procesos: 'Processes', ecosistema: 'Ecosystem' } as Record<string, string>,
    vacioMaquina: 'No machine data: needs temperature sensors (k10temp, coretemp, amdgpu) or a local AI server (Ollama, llama.cpp, LM Studio) running.',
    vacioProcesos: 'Nothing in the background: start a subagent, a shell or a monitor in the background and it will show here.',
    sistema: 'Session processes and services',
    sistemaCols: ['Process', 'RAM', 'CPU', 'Time'],
    sistemaMas: (n: number) => `+${n} more`,
    buzonVacio: 'gvsd Inbox: nothing pending.',
    vacioEcosistema: 'No grun rows: install `grun` and start a job with it, and it will show here.',
    miniSubagentes: (n: number) => `${n} subagent${n === 1 ? '' : 's'}`,
    miniShells: (n: number) => `${n} shell${n === 1 ? '' : 's'}`,
    miniMonitores: (n: number) => `${n} monitor${n === 1 ? '' : 's'}`,
    miniWorkflows: (n: number) => `${n} workflow${n === 1 ? '' : 's'}`,
    miniProgramadas: (n: number) => `${n} scheduled`,
    descIdioma: 'GVTerm: interface language (es | en)',
    idiomaPuesto: 'GVTerm in English.',
    idiomaActual: 'GVTerm is in English. Switch with /gvterm-lang es (Spanish) or /gvterm-lang en (English).',
    idiomaMal: (a: string) => `Unknown language "${a}". Use /gvterm-lang es or /gvterm-lang en.`,
    flujo: 'WORKFLOW', siguiente: 'Next step', preguntasF: 'Questions', compactF: 'Compact.', revision: 'Review',
    marca: 'mark', lineasU: 'l.', modoPreguntas: 'questions', restrictivo: 'restrictive', guia: 'guide',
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

// Umbrales de color de los porcentajes (contexto, límites) y de las temperaturas; `peorEstado` usa los mismos.
export const PORCIENTO_AMBAR = 60
export const UMBRAL_MAGENTA = 85
// T68: las temperaturas llevan sus umbrales (ámbar, magenta): la Deck pasa de 85 °C con carga normal.
export const TEMP_AMBAR = 85
export const TEMP_MAGENTA = 95
// T58: umbrales de la Máquina (ámbar, magenta); `peorEstado` y el color de cada fila usan los mismos.
const RAM_PCT = [85, 95] as const
const DISCO_PCT = [90, 97] as const
const DISCO_LIBRE = [2 * 1024 ** 3, 512 * 1024 ** 2] as const // libre por debajo de
const BATERIA_PCT = [20, 10] as const // sin cargar, en o por debajo de
// El Estado de cada dato: de él salen el color, la fila y los Avisos (T68). null es verde.
const nivel = (magenta: boolean, ambar: boolean): PeorEstado => magenta ? 'fallo' : ambar ? 'atencion' : null
const nivelRam = (pct: number) => nivel(pct >= RAM_PCT[1], pct >= RAM_PCT[0])
const nivelDisco = (d: Disco) =>
  nivel(d.pct >= DISCO_PCT[1] || d.libre < DISCO_LIBRE[1], d.pct >= DISCO_PCT[0] || d.libre < DISCO_LIBRE[0])
const nivelBateria = (b: { pct: number; carga: boolean }) =>
  nivel(!b.carga && b.pct <= BATERIA_PCT[1], !b.carga && b.pct <= BATERIA_PCT[0])
const nivelTemp = (c: number) => nivel(c >= TEMP_MAGENTA, c >= TEMP_AMBAR)

function colorPorciento(p: number): string {
  return p < PORCIENTO_AMBAR ? C.verde : p < UMBRAL_MAGENTA ? C.ambar : C.magenta
}

function colorTemp(c: number): string {
  return c < TEMP_AMBAR ? C.verde : c < TEMP_MAGENTA ? C.ambar : C.magenta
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
  // T23: los Modelos de IA locales cargados, de lo último que contestaron los servidores. No son Trabajo en segundo plano.
  ia: ModeloIA[]
  acciones: AccionIA[]
  // T41: lo que dijo el último `grun status` que se entendió.
  grun: Grun
  cola: FilaCola[]
  // T62: lo que dijo el último `gvsd inbox` que se entendió; null si no hay `gvsd` o no se entiende.
  buzon: Buzon | null
  // T64/T88: lo que dijo el último `serve --status` de `gvig` (o `gimg`); null si ninguno está o se entiende.
  gimg: ServicioGimg | null
  // T65: lo último que se leyó de los archivos de vigilancia de `gvc`; null si no hay carpeta, archivos o `sh`.
  vigilancia: Vigilancia | null
  tarea: string
  sinCommit: number
  sinSubir: number | null
  // T28 (G4): commits que `origin` tiene y la rama no, y si la rama no tiene rama remota.
  atrasado: number | null
  sinRemota: boolean
  tope: number | null
  temp: { cpu: number | null; gpu: number | null }
  maquina: Maquina
  // T60: procesos de la Sesión y servicios conocidos (solo Linux); vacío si no se pudo leer.
  procesos: ProcesoSis[]
  check: FilaCheck | null
  ci: { estado: EstadoCI; actual: boolean; sha?: string } | null
  // T12: lo leído de los archivos del flujo; null si el repo no usa Galivelop-workflow.
  flujo: LecturaFlujo | null
}

type EstadoCI = 'ok' | 'fallo' | 'marcha' | 'cola'

// T58: lo leído de la Máquina en este ciclo (solo Linux). Lo que no se pudo leer es null y no sale. Tamaños en bytes.
type Disco = { libre: number; pct: number }
type Maquina = {
  ram: { usada: number; total: number } | null
  swap: { usada: number; total: number } | null
  home: Disco | null
  tmp: Disco | null
  bateria: { pct: number; carga: boolean } | null
  red: { sin: true } | { sin: false; bajada: number; subida: number } | null
  gpu: { uso: number | null; vramUsada: number | null; vramTotal: number } | null
}
const SIN_MAQUINA: Maquina = { ram: null, swap: null, home: null, tmp: null, bateria: null, red: null, gpu: null }

const foto: Foto = {
  proyecto: '', rama: '', modelo: '', usage: null, agentes: [], trabajos: [], ia: [], acciones: [], grun: { filas: [], sinGpu: [] }, cola: [], buzon: null, gimg: null, vigilancia: null, ahora: 0,
  tarea: '', sinCommit: 0, sinSubir: null, atrasado: null, sinRemota: false, tope: null,
  temp: { cpu: null, gpu: null }, maquina: SIN_MAQUINA, procesos: [], check: null, ci: null, flujo: null,
}
let firma = ''
let ultimoTope = 0
// Avisos ya dados, para no repetirlos: «compactar» y cada ventana de límite con su reinicio.
const avisados = new Set<string>()

// T68: los Avisos de la Máquina. Cada clave (dato) avisa y se rearma por separado.
export type ClaveAlerta = 'ram' | 'home' | 'tmp' | 'cpu' | 'gpu' | 'bateria'
// `desde`: la hora de la primera lectura en magenta de la racha. `avisada`: ya avisó y aún no ha vuelto a verde.
export type Alertas = Partial<Record<ClaveAlerta, { desde: number | null; avisada: boolean }>>
// La segunda lectura es la del siguiente reloj de 10 s: las ráfagas de `refrescar` de los eventos no cuentan.
const SEGUNDA_LECTURA_MS = 9_000

// Lectura de la Máquina y estado anterior → las claves que avisan ahora y el estado nuevo. Un dato que no se ha podido
// leer no avisa, no rearma y deja su racha como estaba.
export function alertasMaquina(m: Maquina, temp: Foto['temp'], antes: Alertas, ahora: number): { avisos: ClaveAlerta[]; estado: Alertas } {
  const lectura: [ClaveAlerta, PeorEstado | undefined][] = [
    ['ram', m.ram ? nivelRam((m.ram.usada / m.ram.total) * 100) : undefined],
    ['home', m.home ? nivelDisco(m.home) : undefined],
    ['tmp', m.tmp ? nivelDisco(m.tmp) : undefined],
    ['cpu', temp.cpu !== null ? nivelTemp(temp.cpu) : undefined],
    ['gpu', temp.gpu !== null ? nivelTemp(temp.gpu) : undefined],
    ['bateria', m.bateria ? nivelBateria(m.bateria) : undefined],
  ]
  const avisos: ClaveAlerta[] = []
  const estado: Alertas = { ...antes }
  for (const [clave, n] of lectura) {
    if (n === undefined) continue
    let avisada = antes[clave]?.avisada ?? false
    const desde = n === 'fallo' ? antes[clave]?.desde ?? ahora : null
    if (n === null) avisada = false
    if (desde !== null && !avisada && ahora - desde >= SEGUNDA_LECTURA_MS) {
      avisos.push(clave)
      avisada = true
    }
    estado[clave] = { desde, avisada }
  }
  return { avisos, estado }
}
let alertas: Alertas = {}

// El proceso que más RAM usa de toda la máquina, para el aviso de RAM: ni solo los de la Sesión ni solo con la Vista
// Procesos a la vista. Es una lectura suelta, que no toca lo que esa Vista guarda. Sin lectura, vacío.
async function procesoMayor($: EngineInterface): Promise<string> {
  try {
    const r = await $.process.run(['sh', '-c', LEER_PROCESOS], { timeoutMs: 3000 })
    if (r.exitCode !== 0) return ''
    const [p] = parsearProcesos(r.stdout).procs.sort((a, b) => b.rss - a.rss)
    return p && p.rss > 0 ? `${base(nombreDe(p))}, ${tamano(p.rss)}` : ''
  } catch {
    return ''
  }
}

// Qué pasa, cuánto y una pista. Solo se pide de un dato que se acaba de leer (`m`); `mayor`, solo para la RAM.
function textoAlerta(clave: ClaveAlerta, m: Maquina, temp: Foto['temp'], mayor: string): string {
  const T = t()
  const { ram, home, tmp, bateria } = m
  if (clave === 'ram') return T.avisoRam(Math.floor((ram!.usada / ram!.total) * 100), mayor)
  if (clave === 'home') return T.avisoDisco(T.mHome, home!.pct, tamano(home!.libre))
  if (clave === 'tmp') return T.avisoDisco(T.mTmp, tmp!.pct, tamano(tmp!.libre))
  if (clave === 'bateria') return T.avisoBateria(bateria!.pct)
  return T.avisoTemp(clave.toUpperCase(), Math.round(temp[clave]!))
}

// Avisa una vez del contexto cerca de la compactación, de los límites cerca del 90 % y de la Máquina en magenta.
// Todo lo que se apunta como avisado se apunta antes del primer `await`: dos refrescos a la vez no avisan dos veces.
async function avisar($: EngineInterface, temp: Foto['temp']) {
  const m = foto.maquina
  const maquina = alertasMaquina(m, temp, alertas, foto.ahora)
  alertas = maquina.estado
  avisarUso($)
  for (const clave of maquina.avisos) {
    const mayor = clave === 'ram' ? await procesoMayor($) : ''
    $.ui.toast(textoAlerta(clave, m, temp, mayor), { timeoutMs: AVISO_MAL_MS })
  }
}

function avisarUso($: EngineInterface) {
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
  const deRama = soloId(/^agent\/([^-]+)/.exec(rama)?.[1])
  if (deRama) return deRama
  const ruta = await $.process.run(['git', 'rev-parse', '--git-path', 'gw/current-task'], { timeoutMs: 3000 })
  if (ruta.exitCode === 0) {
    const marca = await $.process.run(['cat', ruta.stdout.trim()], { timeoutMs: 3000 })
    const id = marca.exitCode === 0 ? soloId(marca.stdout.trim().split('\n')[0]?.trim()) : ''
    if (id) return id
  }
  const log = await $.process.run(['git', 'log', '-1', '--format=%s'], { timeoutMs: 3000 })
  // Con varios ids en el ámbito («docs(T4,T6,T7): …»), el primero.
  const ambito = log.exitCode === 0 ? /^\w+\(([^)]+)\)!?:/.exec(log.stdout.trim())?.[1] : ''
  return soloId(ambito?.split(/[,\s]+/).find(Boolean))
}

// Lo que se añade a la fila Repo: atrasado respecto a `origin` o sin rama remota. Vacío si no hay nada que decir.
export function sufijoRepo(atrasado: number | null, sinRemota: boolean, lang: Idioma): string {
  const T = TXT[lang]
  if (atrasado !== null && atrasado > 0) return T.atrasado(atrasado)
  return sinRemota ? T.sinRemota : ''
}

// T28 (G7): tokens que faltan para que salte la compactación; null sin uno de los dos datos.
export function faltanParaCompactar(tokens: number | undefined, tope: number | null): number | null {
  if (tokens === undefined || !tope || tope <= 0) return null
  return Math.max(0, tope - tokens)
}

// T28 (G6): duración de cada ventana de límite, en ms. Sin duración conocida (gasto), no hay ritmo.
const DURACION_VENTANA: Record<string, number> = { five_hour: 5 * 3_600_000, seven_day: 7 * 86_400_000 }

// Al ritmo de la ventana (uso / tiempo transcurrido), cuánto falta para el 100 % y si llega antes del reinicio.
// transcurrido = duración − lo que falta para el reinicio; el 100 % cae a transcurrido × 100 / uso desde el comienzo.
export function ritmoLimite(kind: string, pct: number, resetsAt: number, ahora: number): { enMs: number; llega: boolean } | null {
  const dur = DURACION_VENTANA[kind]
  if (!dur || !Number.isFinite(resetsAt) || !(pct > 0) || pct >= 100) return null
  const resta = resetsAt - ahora
  const pasado = dur - resta
  if (resta <= 0 || pasado <= 0 || pasado > dur) return null
  const enMs = (pasado * 100) / pct - pasado
  return { enMs, llega: enMs < resta }
}

export function textoRitmo(r: { enMs: number; llega: boolean }, lang: Idioma): string {
  const T = TXT[lang]
  return r.llega ? T.ritmoSi(falta(r.enMs)) : T.ritmoNo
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
    foto.ci = { estado: estadoCI, actual: head.stdout.trim() === runs[0]?.headSha, sha: (runs[0]?.headSha ?? '').slice(0, 7) || undefined }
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
    // T28 (G4): sin rama remota (`@{upstream}` no existe) o cuántos commits lleva `origin` de más.
    const at = ad.exitCode === 0 ? await $.process.run(['git', 'rev-list', '--count', 'HEAD..@{upstream}'], { timeoutMs: 3000 }) : null
    foto.atrasado = at && at.exitCode === 0 && /^\d+$/.test(at.stdout.trim()) ? Number(at.stdout.trim()) : null
    foto.sinRemota = ad.exitCode !== 0 && foto.rama !== ''
    await refrescarFlujo($, raiz.exitCode === 0 ? raiz.stdout.trim() : '')
  } catch {
    // Sin git: se queda lo último que hubo.
  }
}

// La más alta de cada sensor, en °C: CPU de k10temp (AMD) o coretemp (Intel); GPU de amdgpu o radeon (AMD antiguas).
const LEER_TEMP = 'for h in /sys/class/hwmon/hwmon*; do n=$(cat "$h/name" 2>/dev/null); ' +
  'case "$n" in k10temp|coretemp|amdgpu|radeon) m=0; for t in "$h"/temp*_input; do [ -r "$t" ] && v=$(cat "$t") && [ "$v" -gt "$m" ] && m=$v; done; ' +
  'echo "$n $m";; esac; done'

// Devuelve lo que ha leído esta vez (null lo que no), para los Avisos; `foto.temp` conserva lo último leído.
async function refrescarTemp($: EngineInterface): Promise<Foto['temp']> {
  const nada = { cpu: null, gpu: null }
  try {
    const r = await $.process.run(['sh', '-c', LEER_TEMP], { timeoutMs: 3000 })
    if (r.exitCode !== 0) return nada
    let cpu: number | undefined, gpu: number | undefined
    for (const linea of r.stdout.split('\n')) {
      const [n, v] = linea.trim().split(' ')
      const c = Number(v) / 1000
      if (!Number.isFinite(c) || c <= 0) continue
      if (n === 'k10temp' || n === 'coretemp') cpu = Math.max(cpu ?? 0, c)
      if (n === 'amdgpu' || n === 'radeon') gpu = Math.max(gpu ?? 0, c)
    }
    if (cpu !== undefined) foto.temp.cpu = cpu
    if (gpu !== undefined) foto.temp.gpu = gpu
    return { cpu: cpu ?? null, gpu: gpu ?? null }
  } catch {
    return nada
  }
}

// T58: un solo proceso para todo lo demás de la Máquina. Fuera de Linux no dice nada. Cada línea lleva delante su dato.
// Batería: la del equipo (`scope` = Device es la de un ratón o un mando). Red: solo interfaces con `device` (ni `lo` ni
// virtuales) y activas; `red` marca que se pudo mirar, para distinguir «sin red» de «no se sabe».
// Se lee con `read` y no con `cat`, para no lanzar un proceso por archivo. Cada variable se vacía antes: si el archivo
// falta, `read` no la toca y quedaría la anterior. `[ -n ]` salva el archivo sin salto final, que `read` da por fallido.
const LEER_MAQUINA = '[ "$(uname -s)" = Linux ] || exit 0; ' +
  'while read -r k v _; do case "$k" in MemTotal:|MemAvailable:|SwapTotal:|SwapFree:) echo "mem ${k%:} $v";; esac; done < /proc/meminfo; ' +
  '[ -n "$HOME" ] && timeout 1 df -Pk "$HOME" 2>/dev/null | { read -r _; read -r l && echo "home $l"; }; ' +
  'timeout 1 df -Pk /tmp 2>/dev/null | { read -r _; read -r l && echo "tmp $l"; }; ' +
  'for p in /sys/class/power_supply/*; do t=; read -r t 2>/dev/null < "$p/type"; [ "$t" = Battery ] || continue; ' +
  's=; read -r s 2>/dev/null < "$p/scope"; [ "$s" = Device ] && continue; ' +
  'v=; read -r v 2>/dev/null < "$p/capacity" || [ -n "$v" ] || continue; ' +
  's=; read -r s 2>/dev/null < "$p/status"; echo "bat $v $s"; done; ' +
  'for d in /sys/class/drm/card*/device; do v=; read -r v 2>/dev/null < "$d/mem_info_vram_total" || [ -n "$v" ] || continue; ' +
  'u=; read -r u 2>/dev/null < "$d/mem_info_vram_used" || [ -n "$u" ] || u=-; ' +
  'b=; read -r b 2>/dev/null < "$d/gpu_busy_percent" || [ -n "$b" ] || b=-; echo "gpu $v $u $b"; done; ' +
  'if [ -r /proc/net/dev ] && [ -e /sys/class/net/lo ]; then echo red; for i in /sys/class/net/*; do [ -e "$i/device" ] || continue; ' +
  's=; read -r s 2>/dev/null < "$i/operstate"; [ "$s" = up ] || { [ "$s" = unknown ] && c= && { read -r c 2>/dev/null < "$i/carrier"; [ "$c" = 1 ]; }; } || continue; ' +
  'echo "iface ${i##*/}"; done; while read -r l; do case "$l" in *:*) echo "dev $l";; esac; done < /proc/net/dev; fi'

// La lectura anterior de los contadores de red: la bajada y la subida salen de dos.
let redAntes: { t: number; bytes: Map<string, [number, number]> } | null = null

async function refrescarMaquina($: EngineInterface) {
  try {
    const r = await $.process.run(['sh', '-c', LEER_MAQUINA], { timeoutMs: 3000 })
    if (r.exitCode !== 0) {
      foto.maquina = SIN_MAQUINA
      return
    }
    const ahora = await $.clock.now()
    const mem: Record<string, number> = {}
    const m: Maquina = { ...SIN_MAQUINA }
    let hayRed = false
    const activas: string[] = []
    const bytes = new Map<string, [number, number]>()
    for (const linea of r.stdout.split('\n')) {
      const [clave, ...resto] = linea.trim().split(/\s+/)
      if (clave === 'mem') mem[resto[0] ?? ''] = Number(resto[1]) * 1024
      if (clave === 'home' || clave === 'tmp') {
        const d = /\s\d+\s+\d+\s+(-?\d+)\s+(\d+)%\s/.exec(linea)
        if (d) m[clave] = { libre: Math.max(0, Number(d[1])) * 1024, pct: Number(d[2]) }
      }
      if (clave === 'bat' && /^\d+$/.test(resto[0] ?? '')) {
        const b = { pct: Number(resto[0]), carga: resto.slice(1).join(' ') === 'Charging' }
        // Con varias, la de menos carga.
        if (!m.bateria || b.pct < m.bateria.pct) m.bateria = b
      }
      if (clave === 'gpu') {
        const [total, usada, uso] = resto.map(x => /^\d+$/.test(x) ? Number(x) : null)
        // Con varias, la de más VRAM.
        if (total && total > (m.gpu?.vramTotal ?? 0)) m.gpu = { vramTotal: total, vramUsada: usada ?? null, uso: uso ?? null }
      }
      if (clave === 'red') hayRed = true
      if (clave === 'iface' && resto[0]) activas.push(resto[0])
      if (clave === 'dev') {
        const d = /^dev\s+([^:\s]+):\s*(.*)$/.exec(linea.trim())
        const n = d?.[2]?.split(/\s+/).map(Number) ?? []
        const [rx, tx] = [n[0] ?? NaN, n[8] ?? NaN]
        if (d?.[1] && Number.isFinite(rx) && Number.isFinite(tx)) bytes.set(d[1], [rx, tx])
      }
    }
    const usado = (total: number | undefined, libre: number | undefined) =>
      total && libre !== undefined && Number.isFinite(total) && Number.isFinite(libre) ? { usada: Math.max(0, total - libre), total } : null
    m.ram = usado(mem.MemTotal, mem.MemAvailable)
    m.swap = usado(mem.SwapTotal, mem.SwapFree)
    if (!hayRed) redAntes = null
    else if (activas.length === 0) {
      redAntes = null
      m.red = { sin: true }
    } else if (redAntes && ahora - redAntes.t < 1000) {
      // Dos lecturas casi seguidas no dan una tasa fiable: se queda la anterior.
      m.red = foto.maquina.red?.sin === false ? foto.maquina.red : null
    } else {
      let bajada = 0, subida = 0, comunes = 0
      for (const i of activas) {
        const a = redAntes?.bytes.get(i), b = bytes.get(i)
        if (!a || !b || b[0] < a[0] || b[1] < a[1]) continue
        comunes++
        bajada += b[0] - a[0]
        subida += b[1] - a[1]
      }
      if (redAntes && comunes > 0) {
        const s = (ahora - redAntes.t) / 1000
        m.red = { sin: false, bajada: bajada / s, subida: subida / s }
      }
      redAntes = { t: ahora, bytes }
    }
    foto.maquina = m
  } catch {
    foto.maquina = SIN_MAQUINA
  }
}

// T60: un Proceso del sistema: de la Sesión (cuelga de Claude Code) o un servicio conocido que no cuelga de ella.
// `ram` en bytes, `cpu` en % de un núcleo (null sin dos lecturas), `tiempo` en ms desde que arrancó.
// `corto` es el nombre sin argumentos (`comm`, o el módulo de `python -m`): el único que se guarda en disco, porque `nombre` puede
// llevar pegada la línea de órdenes, con rutas, URLs y credenciales.
type ProcesoSis = { pid: number; nombre: string; corto?: string; ram: number; cpu: number | null; tiempo: number; servicio: boolean }

// Los servicios conocidos aunque no cuelguen de la Sesión: se reconocen por el nombre del programa o de su primer argumento.
const SERVICIOS_SIS = ['ollama', 'llama-server', 'grun', 'gvig', 'gimg', 'gvoice']
const TOPE_PROCESOS = 12
const TICKS = 100 // CLK_TCK en Linux

// T60: un solo proceso. Por cada pid, su /proc/<pid>/stat y su cmdline, con `read` (sin `cat`, `ps` ni `-d`, que dash no tiene).
// `IFS= read -r` sin `-d`: bash descarta los NUL y dash también (o corta en el primero), así que llega o bien los argumentos
// pegados sin separador ("python3/x/grun") o bien con NUL entre ellos. Limitación: pegados no se puede saber dónde acaba un
// argumento; el TS (`argsDe`) parte por NUL o espacios y, si queda un solo trozo, el basename del último "/" es el script.
// `root` es el padre de este `sh`: el proceso que lo lanzó, Claude Code. Fuera de Linux no dice nada.
// Cada línea de `read` acaba en el primer salto de línea y los datos de otro proceso salen con `printf "%s"`, nunca con `echo`
// (dash interpreta un `\n` literal): un argumento no puede colar líneas falsas.
// `page` es el tamaño de página (`getconf PAGESIZE`, una vez); `ctr <pid>` son los procesos de un contenedor que no cuelgan de
// Claude Code pero conservan `CLAUDE_PID=<root>` en su entorno: `grep -l` solo imprime rutas, el entorno (con secretos) no sale.
// T61: `hwm <pid> <kB>` es el VmHWM de /proc/<pid>/status (solo esa línea, nunca environ) y `task <pid> <id>`, para cada proceso
// cuyo fd/1 (el TS solo acepta hijos directos de Claude Code) es `…/tasks/<id>.output`, el id de la tarea, solo con caracteres seguros.
export const LEER_PROCESOS = '[ "$(uname -s)" = Linux ] || exit 0; ' +
  'u=; read -r u _ 2>/dev/null < /proc/uptime; printf "up %s\\n" "$u"; printf "root %s self %s\\n" "$PPID" "$$"; ' +
  'g=$(getconf PAGESIZE 2>/dev/null); printf "page %s\\n" "${g:-4096}"; ' +
  'grep -lzx "CLAUDE_PID=$PPID" /proc/[0-9]*/environ 2>/dev/null | sed "s|^/proc/|ctr |; s|/environ$||"; ' +
  'grep -H "^VmHWM:" /proc/[0-9]*/status 2>/dev/null | sed -n "s|^/proc/\\([0-9][0-9]*\\)/status:VmHWM:[[:space:]]*\\([0-9][0-9]*\\) kB.*|hwm \\1 \\2|p"; ' +
  'ls -l /proc/[0-9]*/fd/1 2>/dev/null | sed -n "s|^.* /proc/\\([0-9][0-9]*\\)/fd/1 -> .*/tasks/\\([A-Za-z0-9_.-][A-Za-z0-9_.-]*\\)\\.output$|task \\1 \\2|p"; ' +
  'for d in /proc/[0-9]*; do p=${d#/proc/}; s=; read -r s 2>/dev/null < "$d/stat" || [ -n "$s" ] || continue; ' +
  'a=; IFS= read -r a 2>/dev/null < "$d/cmdline"; printf "ps %s %s\\n" "$p" "$s"; printf "cmd %s %s\\n" "$p" "$a"; done'

export type LecturaProc = { pid: number; ppid: number; nombre: string; args: string; rss: number; ticks: number; inicio: number }

// Parte la salida de LEER_PROCESOS. Un stat ilegible o raro se salta; `comm` va entre paréntesis y puede llevar espacios.
// `up`, `root` y `page` solo valen una vez y en las primeras líneas, y `ctr` antes del primer `ps`: lo que venga después
// de ahí es contenido de otro proceso, no del script.
export function parsearProcesos(salida: string): { up: number; root: number | null; self: number | null; pagina: number; contenedor: number[]; tareas: Map<number, string>; hwm: Map<number, number>; procs: LecturaProc[] } {
  let up = NaN, root: number | null = null, self: number | null = null, pagina = 4096
  const contenedor: number[] = []
  const tareas = new Map<number, string>()
  const hwm = new Map<number, number>()
  const cmds = new Map<number, string>()
  const stats: [number, string][] = []
  const lineas = salida.split('\n')
  let cabecera = true
  for (let n = 0; n < lineas.length; n++) {
    const l = lineas[n]!
    if (l.startsWith('ps ')) cabecera = false
    if (cabecera && n === 0 && l.startsWith('up ')) up = Number(l.slice(3))
    else if (cabecera && n === 1 && l.startsWith('root ')) {
      const m = /^root (\d+) self (\d+)$/.exec(l)
      if (m) { root = Number(m[1]); self = Number(m[2]) }
    } else if (cabecera && n === 2 && l.startsWith('page ')) {
      const v = Number(l.slice(5))
      if (Number.isInteger(v) && v >= 1024 && v <= 1 << 22) pagina = v
    } else if (cabecera && n > 2 && /^ctr \d+$/.test(l)) contenedor.push(Number(l.slice(4)))
    else if (cabecera && l.startsWith('hwm ')) {
      const m = /^hwm (\d+) (\d+)$/.exec(l)
      if (m) hwm.set(Number(m[1]), Number(m[2]) * 1024)
    } else if (l.startsWith('task ')) {
      const m = /^task (\d+) ([A-Za-z0-9_.-]+)$/.exec(l)
      if (m) tareas.set(Number(m[1]), m[2]!)
    } else if (l.startsWith('cmd ')) {
      const i = l.indexOf(' ', 4)
      if (i > 0) cmds.set(Number(l.slice(4, i)), l.slice(i + 1).trim())
    } else if (l.startsWith('ps ')) {
      const i = l.indexOf(' ', 3)
      if (i > 0) stats.push([Number(l.slice(3, i)), l.slice(i + 1)])
    }
  }
  const procs: LecturaProc[] = []
  for (const [pid, st] of stats) {
    const a = st.indexOf('('), z = st.lastIndexOf(')')
    if (a < 0 || z < a) continue
    const f = st.slice(z + 2).split(' ') // desde el campo 3 (estado)
    const ppid = Number(f[1]), ticks = Number(f[11]) + Number(f[12]), inicio = Number(f[19]), rss = Number(f[21])
    if (![ppid, ticks, inicio, rss].every(Number.isFinite) || !Number.isFinite(pid)) continue
    procs.push({ pid, ppid, nombre: st.slice(a + 1, z), args: cmds.get(pid) ?? '', rss: rss * pagina, ticks, inicio })
  }
  return { up, root, self, pagina, contenedor, tareas, hwm, procs }
}

// Los argumentos: con NUL (dash o la lectura entera) se parte solo por NUL, así `/opt/My App/foo` queda entero; sin NUL (bash
// los descarta y pega) no se puede saber dónde acaba cada uno y se parte por espacios.
const partesArgs = (a: string) => (a.includes('\0') ? a.split('\0') : a.split(/\s+/)).filter(Boolean)
const INTERPRETES = /^(python[0-9.]*|node|bash|sh|dash)$/
const base = (x: string) => x.slice(x.lastIndexOf('/') + 1)
// El script de un intérprete: el basename del segundo argumento; con los argumentos pegados (un solo trozo), lo que sigue al último "/".
const scriptDe = (p: LecturaProc): string => {
  const t = partesArgs(p.args)
  return t.length > 1 ? base(t[1]) : t.length === 1 && t[0].includes('/') ? base(t[0]) : ''
}
// T88: `python -m gvig` (o `gimg`), o la orden instalada, `python -c BOOT gvig` (BOOT acaba en la llamada a `runpy`): el
// módulo es el servicio. Con NUL, el argumento que toca; pegados (bash), tras el módulo va `serve`, `work`, una opción o nada.
const FIN_BOOT = 'runpy.run_module(sys.argv.pop(1),run_name=__name__,alter_sys=True)'
const moduloDe = (p: LecturaProc): string => {
  const t = partesArgs(p.args)
  if (t.length > 2 && /^python[0-9.]*$/.test(base(t[0]))) {
    const m = t[1] === '-m' ? t[2] : t[1] === '-c' && t[2].endsWith(FIN_BOOT) ? t[3] : ''
    if (m === 'gvig' || m === 'gimg') return m
  }
  const g = /^(?:[^\0 ]*\/)?python[0-9.]*-(m|c[^\0]*?runpy\.run_module\(sys\.argv\.pop\(1\),run_name=__name__,alter_sys=True\))(gvig|gimg)(?=serve|work|--|$)/.exec(p.args)
  if (g) return g[2]!
  return esGrun(t, p.args) ? 'grun' : ''
}
// T91: la `grun` instalada (`python3 -c BOOT <raíz>`) lleva el módulo dentro de BOOT, y detrás la raíz (absoluta) y la orden.
// `python3 -m grun` también vale; pegados, tras el módulo va una orden suya, una opción o nada.
const BOOT_GRUN = "runpy.run_module('grun', run_name='__main__', alter_sys=True)"
const GRUN_PEGADA = /^(?:[^\0 ]*\/)?python[0-9.]*-(?:m *grun(?=serve|work|hold|status|quota|vendor|install|--|$)|c[^\0]*?runpy\.run_module\('grun', run_name='__main__', alter_sys=True\)(?=\/|$))/
const esGrun = (t: string[], args: string) =>
  (t.length > 2 && /^python[0-9.]*$/.test(base(t[0]!)) && ((t[1] === '-m' && t[2] === 'grun') || (t[1] === '-c' && t[2]!.endsWith(BOOT_GRUN)))) ||
  GRUN_PEGADA.test(args)
// El nombre a la vista: el primer argumento que no es un intérprete, o su script. Con los argumentos pegados (sin NUL),
// uno que empieza por el nombre del proceso (`python3-cimport…`, `podmanexec--…`) lleva detrás los demás: queda el nombre.
// `comm` se corta a 15 caracteres: con 15 puede ser un nombre largo y no argumentos pegados.
// T91: si tras el nombre hay una ruta o una URL, el último "/" es de un argumento: queda el nombre. Salvo que el último trozo
// empiece por él (es la ruta del programa) o que un intérprete lleve pegado su script.
const esScript = (x: string) => /\.(sh|py|js|mjs|cjs)$|\/bin\/[^/]+$/.test(x) || SERVICIOS_SIS.includes(base(x))
const nombreDe = (p: LecturaProc): string => {
  const modulo = moduloDe(p)
  if (modulo) return modulo
  const partes = partesArgs(p.args)
  const x = partes.find(y => !INTERPRETES.test(base(y)))
  if (x && x === partes[0] && !p.args.includes('\0')) {
    // Un hilo con otro nombre (`node` como `MainThread`): `comm` no está en la línea; queda el script pegado al intérprete.
    const pegado = /^(?:node|bun|deno|python[0-9.]*|(?:ba)?sh)(?=\/)/.exec(x)
    if (pegado && !x.includes(p.nombre)) {
      const s = /^[^]*?\.(?:sh|py|js|mjs|cjs)(?=-|$)/.exec(x.slice(pegado[0].length))
      return s ? base(s[0]) : p.nombre
    }
    const i = x.indexOf(p.nombre), resto = x.slice(i + p.nombre.length)
    if ((i === 0 || x[i - 1] === '/') && resto !== '') {
      if (resto.includes('/')) {
        if (!base(x).startsWith(p.nombre) && !(INTERPRETES.test(p.nombre) && esScript(x))) return p.nombre
      } else if (p.nombre.length < 15) return p.nombre
    }
  }
  return x || (INTERPRETES.test(p.nombre) ? scriptDe(p) : '') || p.nombre
}
// Otra lectura de este Mod en marcha a la vez (LEER_CHECK, LEER_MAQUINA…): un `sh -c` con su misma guarda, o
// LEER_VIGILANCIA, que no la lleva (T91) y se reconoce por su principio.
const esLectura = (p: LecturaProc) => {
  const m = /^(?:[^\0 ]*\/)?(?:ba)?sh[\0 ]?-c[\0 ]?/.exec(p.args)
  if (!m) return false
  const guion = p.args.slice(m[0].length)
  return guion.startsWith('[ "$(uname -s)" = Linux ] || exit 0;') || guion.startsWith(LEER_VIGILANCIA.slice(0, 60))
}
const esServicio = (p: LecturaProc) => {
  if (moduloDe(p)) return true
  const t = partesArgs(p.args)
  if (SERVICIOS_SIS.includes(p.nombre) || (t.length > 0 && SERVICIOS_SIS.includes(base(t[0])))) return true
  if (!INTERPRETES.test(p.nombre) && !(t.length > 0 && INTERPRETES.test(base(t[0])))) return false
  const sc = scriptDe(p).replace(/\.(js|mjs|cjs|py|sh)$/, '')
  return SERVICIOS_SIS.includes(sc)
}

// Los descendientes de `root` (menos este mismo `sh`), los procesos de contenedor con su `CLAUDE_PID` (y sus descendientes,
// solo si arrancaron después que Claude Code) y los servicios conocidos, con la CPU contra la lectura anterior
// (`antes`: pid -> ticks e inicio, y el momento; un pid con otro inicio es un pid reutilizado). Ordenados por RAM, sin tope.
// Con `root` <= 1 (Claude Code murió y el `sh` pasó a init) no hay Sesión: solo los servicios.
export type ProcAntes = { t: number; ticks: Map<number, { ticks: number; inicio: number }> }
export function elegirProcesos(l: ReturnType<typeof parsearProcesos>, ahora: number, antes: ProcAntes | null): ProcesoSis[] {
  if (!Number.isFinite(l.up) || l.root === null) return []
  const hijos = new Map<number, number[]>()
  for (const p of l.procs) hijos.set(p.ppid, [...(hijos.get(p.ppid) ?? []), p.pid])
  const cuelgan = new Set<number>()
  const claude = l.procs.find(p => p.pid === l.root)
  const salida = l.root <= 1 ? [] : [
    ...(hijos.get(l.root) ?? []),
    ...(claude ? l.contenedor.filter(c => l.procs.some(p => p.pid === c && p.inicio > claude.inicio)) : []),
  ]
  // T87: a cualquier profundidad, y con ella el intermediario que la lanzó (su línea de órdenes lleva la de la lectura).
  const lecturas = new Set(l.procs.filter(esLectura).map(p => p.pid))
  const orden = (p: LecturaProc) => partesArgs(p.args).join(' ')
  const porPid = new Map(l.procs.map(p => [p.pid, p]))
  for (const x of [...lecturas]) {
    const hijo = porPid.get(x)!
    for (let p = porPid.get(hijo.ppid); p && p.pid !== l.root && !lecturas.has(p.pid) && orden(p).includes(orden(hijo)); p = porPid.get(p.ppid)) lecturas.add(p.pid)
  }
  const pila = salida.filter(x => x !== l.root)
  while (pila.length > 0) {
    const x = pila.pop()!
    if (cuelgan.has(x) || x === l.self || lecturas.has(x)) continue
    cuelgan.add(x)
    pila.push(...(hijos.get(x) ?? []))
  }
  const dt = antes ? (ahora - antes.t) / 1000 : 0
  return l.procs.filter(p => p.pid !== l.self && (cuelgan.has(p.pid) || esServicio(p))).map((p): ProcesoSis => {
    const a = antes?.ticks.get(p.pid)
    const mismo = a !== undefined && a.inicio === p.inicio
    return {
      pid: p.pid, nombre: nombreDe(p), corto: moduloDe(p) || p.nombre, ram: p.rss,
      cpu: mismo && dt >= 1 && p.ticks >= a.ticks ? (p.ticks - a.ticks) / TICKS / dt * 100 : null,
      tiempo: Math.max(0, l.up - p.inicio / TICKS) * 1000, servicio: !cuelgan.has(p.pid),
    }
  }).sort((a, b) => b.ram - a.ram)
}

// T61: la memoria de cada tarea en segundo plano. `ram` es la suma de su árbol ahora; `pico`, el mayor entre esa suma y el mayor
// VmHWM de un proceso suyo. El árbol de la tarea `<id>` cuelga del hijo directo de Claude Code cuyo fd/1 es `<id>.output`; un proceso de
// contenedor (`podman exec`, `docker exec` en el árbol) va a la tarea de arranque anterior más cercano a él, con sus descendientes.
const esExec = (p: LecturaProc) => {
  const t = partesArgs(p.args)
  if (t.length > 1 && /^(podman|docker)$/.test(base(t[0]!)) && t.includes('exec')) return true
  return /^(podman|docker)$/.test(p.nombre) && /^(\S*\/)?(podman|docker)exec/.test(p.args) // pegados (bash): `docker exec c sh` llega como `dockerexeccsh`
}
export function medirTareas(l: ReturnType<typeof parsearProcesos>): Map<string, { ram: number; pico: number }> {
  const hijos = new Map<number, number[]>()
  const porPid = new Map<number, LecturaProc>()
  for (const p of l.procs) { porPid.set(p.pid, p); hijos.set(p.ppid, [...(hijos.get(p.ppid) ?? []), p.pid]) }
  const arbol = (raiz: number, dentro: Set<number>) => {
    const pila = [raiz]
    while (pila.length > 0) {
      const x = pila.pop()!
      if (dentro.has(x) || x === l.self || !porPid.has(x)) continue
      dentro.add(x)
      pila.push(...(hijos.get(x) ?? []))
    }
  }
  const arboles = new Map<string, Set<number>>()
  if (l.root !== null && l.root > 1) for (const [pid, id] of l.tareas) {
    if (porPid.get(pid)?.ppid !== l.root) continue
    if (!arboles.has(id)) arboles.set(id, new Set())
    arbol(pid, arboles.get(id)!)
  }
  const claude = l.procs.find(p => p.pid === l.root)
  if (claude) for (const c of l.contenedor) {
    const pc = porPid.get(c)
    if (!pc || pc.inicio <= claude.inicio) continue
    let mejor: string | null = null, arranque = -1
    for (const [id, pids] of arboles) for (const x of pids) {
      const e = porPid.get(x)!
      if (esExec(e) && e.inicio <= pc.inicio && e.inicio > arranque) { mejor = id; arranque = e.inicio }
    }
    if (mejor !== null) arbol(c, arboles.get(mejor)!)
  }
  const r = new Map<string, { ram: number; pico: number }>()
  for (const [id, pids] of arboles) {
    let ram = 0, hwm = 0
    for (const x of pids) { ram += porPid.get(x)!.rss; hwm = Math.max(hwm, l.hwm.get(x) ?? 0) }
    r.set(id, { ram, pico: Math.max(ram, hwm) })
  }
  return r
}

let procAntes: ProcAntes | null = null
// T61: pico por id de tarea (en memoria; se borra al ocultarse su fila), RAM de ahora y si la última lectura fue válida (Linux).
const picos = new Map<string, number>()
let ramTareas = new Map<string, number>()
let lecturaOk = false
// T82: si ya se intentó alguna lectura. Un shell que acaba antes de la primera provoca una sola de sondeo (`lecturaOk` dice si es Linux
// y se lee: `—`; fuera de Linux o con la lectura fallida, la celda sigue vacía).
let hubolectura = false

// Solo se lee con la Vista Procesos o con un shell en marcha (T61: lo pedirá su RAM); si no, ni se lee ni se guarda base.
const hayShellEnMarcha = () => foto.trabajos.some(x => x.tipo === 'shell' && x.estado === 'running' && !x.oculto)
// Una sola lectura a la vez: si el reloj y un cambio de Vista coinciden, el segundo espera la lectura en curso.
let leyendoProcesos: Promise<void> | null = null
function refrescarProcesos($: EngineInterface): Promise<void> {
  if (!leyendoProcesos) leyendoProcesos = leerProcesos($).finally(() => { leyendoProcesos = null })
  return leyendoProcesos
}
async function leerProcesos($: EngineInterface) {
  const sonda = vista !== 'procesos' && !hayShellEnMarcha() && !hubolectura && foto.trabajos.some(x => x.tipo === 'shell' && !x.oculto)
  if (vista !== 'procesos' && !hayShellEnMarcha() && !sonda) {
    foto.procesos = []
    procAntes = null
    ramTareas = new Map() // `lecturaOk` se queda: el pico de lo ya leído se sigue enseñando al terminar
    return
  }
  try {
    // El momento de la lectura es el de antes de lanzarla: lo que tarda `process.run` no cuenta como tiempo entre muestras.
    const ahora = await $.clock.now()
    if (procAntes && ahora - procAntes.t < 1000) return // dos refrescos casi seguidos: sin tasa fiable, se queda la lectura anterior
    hubolectura = true
    const r = await $.process.run(['sh', '-c', LEER_PROCESOS], { timeoutMs: 3000 })
    if (r.exitCode !== 0) {
      foto.procesos = []
      procAntes = null
      ramTareas = new Map()
      lecturaOk = false
      return
    }
    const l = parsearProcesos(r.stdout)
    if (sonda) { lecturaOk = Number.isFinite(l.up) && l.root !== null; return } // solo para saber si se lee
    foto.procesos = elegirProcesos(l, ahora, procAntes)
    lecturaOk = Number.isFinite(l.up) && l.root !== null
    ramTareas = new Map()
    for (const [id, m] of medirTareas(l)) {
      ramTareas.set(id, m.ram)
      picos.set(id, Math.max(picos.get(id) ?? 0, m.pico))
    }
    procAntes = { t: ahora, ticks: new Map(l.procs.map(p => [p.pid, { ticks: p.ticks, inicio: p.inicio }])) }
  } catch {
    foto.procesos = []
    procAntes = null
    ramTareas = new Map()
    lecturaOk = false
  }
}

// T61: el check en curso. `check.sh` y el `pre-push` toman `<git common dir>/gw/check.lock`, un enlace simbólico cuyo destino es
// `<pid>|<arranque>|<sha>|<registro>`; el arranque es el `proc_start` de check-green.sh (`ps -o lstart=` normalizado). Sin enlace,
// con su pid muerto o con otro arranque (pid reutilizado), no sale nada. De los hijos directos de ese pid se dice su tiempo
// (`etimes`), su directorio y su línea de órdenes con `tr` (nunca /proc/<pid>/environ): sin NUL ni saltos de línea, que no
// pueden colar líneas falsas. Fuera de Linux no dice nada.
export const LEER_CHECK = '[ "$(uname -s)" = Linux ] || exit 0; ' +
  'c=$(git rev-parse --path-format=absolute --git-common-dir 2>/dev/null) || exit 0; ' +
  'l=$(readlink "$c/gw/check.lock" 2>/dev/null) || exit 0; p=${l%%|*}; case "$p" in ""|*[!0-9]*) exit 0;; esac; ' +
  's=$(LC_ALL=C ps -o lstart= -p "$p" 2>/dev/null | sed "s/^ *//; s/ *$//; s/  */ /g"); [ -n "$s" ] || exit 0; ' +
  'printf "lock %s\\n" "$(printf %s "$l" | tr "\\n" " ")"; printf "start %s\\n" "$s"; printf "et %s\\n" "$(ps -o etimes= -p "$p" 2>/dev/null | tr -d " ")"; ' +
  'for h in $(ps -o pid= --ppid "$p" 2>/dev/null); do ' +
  'printf "child %s %s\\n" "$h" "$(ps -o etimes= -p "$h" 2>/dev/null | tr -d " ")"; ' +
  'printf "cwd %s %s\\n" "$h" "$(readlink "/proc/$h/cwd" 2>/dev/null | tr "\\n" " ")"; ' +
  'printf "cmd %s %s\\n" "$h" "$(tr "\\0\\n" "  " < "/proc/$h/cmdline" 2>/dev/null)"; done'

// El tamaño de la carpeta del paso: la raíz de git de `$1` y su `du -sk`; con `exec`, el tope de tiempo mata al `du`, no solo al `sh`.
export const LEER_CARPETA = 'd=$(git -C "$1" rev-parse --show-toplevel 2>/dev/null) && [ -n "$d" ] && exec du -sk "$d"'

export type HijoCheck = { pid: number; seg: number | null; cwd: string; cmd: string }
export type LecturaCheck = { pid: number; arranque: string; seg: number | null; hijos: HijoCheck[] }

// Parte la salida de LEER_CHECK; null si no hay cerrojo, o el arranque que dice no es el del proceso vivo.
export function parsearCheck(salida: string): LecturaCheck | null {
  const l = salida.split('\n')
  const m = /^lock (\d+)\|([^|]*)(?:\||$)/.exec(l[0] ?? '')
  if (!m || l[1] !== `start ${m[2]}`) return null
  const num = (x: string | undefined) => x ? Number(x) : null
  const seg = /^et (\d*)$/.exec(l[2] ?? '')
  const hijos = new Map<number, HijoCheck>()
  for (const x of l.slice(3)) {
    let r: RegExpExecArray | null
    if ((r = /^child (\d+) (\d*)$/.exec(x))) hijos.set(Number(r[1]), { pid: Number(r[1]), seg: num(r[2]), cwd: '', cmd: '' })
    else if ((r = /^cwd (\d+) (.*)$/.exec(x))) { const h = hijos.get(Number(r[1])); if (h) h.cwd = r[2]!.trim() }
    else if ((r = /^cmd (\d+) (.*)$/.exec(x))) { const h = hijos.get(Number(r[1])); if (h) h.cmd = r[2]!.trim() }
  }
  return { pid: Number(m[1]), arranque: m[2]!, seg: num(seg?.[1]), hijos: [...hijos.values()] }
}

const palabrasCmd = (c: string) => c.trim().split(/\s+/).filter(Boolean)
// Palabras finales que comparten dos líneas de órdenes.
function sufijoComun(a: string[], b: string[]): number {
  let n = 0
  while (n < a.length && n < b.length && a[a.length - 1 - n] === b[b.length - 1 - n]) n++
  return n
}

// El paso en curso: el hijo cuya línea comparte más palabras finales (dos como mínimo) con una orden de `check`. Empate o ninguna: null.
export function pasoDe(hijos: HijoCheck[], pasos: string[]): { i: number; hijo: HijoCheck } | null {
  const lista: { i: number; hijo: HijoCheck; n: number }[] = []
  for (const hijo of hijos) {
    const w = palabrasCmd(hijo.cmd)
    pasos.forEach((p, i) => lista.push({ i, hijo, n: sufijoComun(w, palabrasCmd(p)) }))
  }
  const max = Math.max(0, ...lista.map(x => x.n))
  if (max < 2) return null
  const mejores = lista.filter(x => x.n === max)
  return mejores.length === 1 ? mejores[0]! : null
}

// El nombre corto de un paso: `bash installer/cargo.sh clippy -q …` es «cargo clippy»; sin intérprete y con el script sin ruta.
export function nombrePaso(orden: string): string {
  let w = palabrasCmd(orden)
  if (w[0] === 'bash' || w[0] === 'sh' || w[0] === 'python3') w = w.slice(1)
  if (w[0] === '-m') w = w.slice(1)
  const base = (w[0] ?? '').split('/').pop() ?? ''
  if (base === 'cargo.sh') return ['cargo', w[1]].filter(Boolean).join(' ')
  return [base, ...w.slice(1, 4)].filter(Boolean).join(' ')
}

export type FilaCheck = { n: number | null; de: number; nombre: string | null; paso: number | null; tiempo: number | null; bytes: number | null }

// «Check 9/11 · cargo clippy · 40s de 2m10 · 3.6 GiB»; lo que no se sabe no sale. `corta` (poco ancho): sin nombre ni carpeta.
export function textoCheck(c: FilaCheck, corta: boolean, dice: { de: string } = t()): string {
  const partes = [c.n !== null ? `Check ${c.n}/${c.de}` : 'Check']
  if (!corta && c.nombre) partes.push(c.nombre)
  if (c.tiempo !== null) partes.push(c.paso !== null ? `${duracion(c.paso)} ${dice.de} ${duracion(c.tiempo)}` : duracion(c.tiempo))
  if (!corta && c.bytes !== null) partes.push(tamano(c.bytes))
  return partes.join(' · ')
}

let pasosCheck: string[] = []
let checkNumerado = true // con `branchCheck: related` no corren todos los pasos: `n/N` no vale
let pasoCheck: { clave: string; i: number; cwd: string } | null = null
let claveCheck = ''
let generacionCheck = 0 // sube al vaciar los mapas: un `du` en marcha de la clave anterior no los vuelve a llenar
const kbCarpeta = new Map<string, number>()
const duIntento = new Map<string, number>()
const raicesCheck = new Map<string, string>() // cwd del hijo -> raíz de git ('' si no hay): un `git` por cwd nuevo, no uno por tic
let duEnCurso: number | null = null // la generación del `du` en marcha: uno de un cerrojo anterior no bloquea al del nuevo

function vaciarCheck(clave: string) {
  claveCheck = clave
  generacionCheck++
  kbCarpeta.clear()
  duIntento.clear()
  raicesCheck.clear()
}

async function raizDe($: EngineInterface, cwd: string): Promise<string> {
  const conocida = raicesCheck.get(cwd)
  if (conocida !== undefined) return conocida
  try {
    const r = await $.process.run(['git', '-C', cwd, 'rev-parse', '--show-toplevel'], { timeoutMs: 3000 })
    // Solo se guarda lo cierto: la raíz (0) o «no es un repo» (128). Un tope vencido u otro fallo se reintenta en el tic siguiente.
    if (r.exitCode === 0) { const raiz = r.stdout.trim(); raicesCheck.set(cwd, raiz); return raiz }
    if (r.exitCode === 128) raicesCheck.set(cwd, '')
  } catch { /* sin git o tope vencido: sin carpeta por ahora */ }
  return ''
}

async function refrescarCheck($: EngineInterface) {
  if (vista !== 'procesos' && vista !== 'general') { foto.check = null; return }
  try {
    const ahora = await $.clock.now()
    const r = await $.process.run(['sh', '-c', LEER_CHECK], { timeoutMs: 3000 })
    const l = r.exitCode === 0 ? parsearCheck(r.stdout) : null
    if (!l) { foto.check = null; pasoCheck = null; vaciarCheck(''); return }
    const clave = `${l.pid}|${l.arranque}`
    if (clave !== claveCheck) vaciarCheck(clave)
    if (pasoCheck && pasoCheck.clave !== clave) pasoCheck = null
    if (pasoCheck && pasoCheck.i >= pasosCheck.length) pasoCheck = null // la lista de pasos cambió (otro `gw.json`)
    const p = pasoDe(l.hijos, pasosCheck)
    if (p) pasoCheck = { clave, i: p.i, cwd: p.hijo.cwd }
    else if (l.hijos.length > 0) pasoCheck = null // un paso que no casa con ninguna orden no hereda el del anterior; sin hijos (entre pasos) se conserva
    const gen = generacionCheck
    // La carpeta es la raíz de git del cwd del hijo: pasos en la raíz y en una subcarpeta comparten `du` y celda.
    const dir = pasoCheck?.cwd ? await raizDe($, pasoCheck.cwd) : ''
    if (gen !== generacionCheck) return // otra lectura cambió de cerrojo mientras esperaba
    // El `du` va aparte, sin esperarlo: tope de 5 s, una vez por minuto y carpeta como mucho; si falla se queda el valor anterior.
    if (dir && duEnCurso !== gen && ahora - (duIntento.get(dir) ?? -Infinity) >= 60_000) {
      duEnCurso = gen
      duIntento.set(dir, ahora)
      void Promise.resolve().then(() => $.process.run(['sh', '-c', LEER_CARPETA, 'sh', dir], { timeoutMs: 5000 })).then(d => {
        const kb = d.exitCode === 0 ? /^(\d+)\s/m.exec(d.stdout)?.[1] : undefined
        if (kb && gen === generacionCheck) kbCarpeta.set(dir, Number(kb))
      }).catch(() => {}).finally(() => { if (duEnCurso === gen) duEnCurso = null })
    }
    const kb = dir ? kbCarpeta.get(dir) : undefined
    foto.check = {
      n: pasoCheck && checkNumerado ? pasoCheck.i + 1 : null, de: pasosCheck.length, nombre: pasoCheck ? nombrePaso(pasosCheck[pasoCheck.i]!) : null,
      paso: p && p.hijo.seg !== null ? p.hijo.seg * 1000 : null, tiempo: l.seg !== null ? l.seg * 1000 : null,
      bytes: kb === undefined ? null : kb * 1024,
    }
  } catch {
    foto.check = null
    pasoCheck = null
  }
}

// T61: la celda Tokens de un shell: la RAM de ahora, o al terminar su pico; `—` si se lee y no hay dato, vacía si no se lee (fuera de Linux).
function memoriaShell(x: Trabajo): { tokens: string; corta: string } {
  if (x.tipo !== 'shell' || !lecturaOk) return { tokens: '', corta: '' }
  const marcha = x.fin === null && x.estado === 'running'
  const v = marcha ? ramTareas.get(x.id) : picos.get(x.id)
  if (v === undefined) return { tokens: '—', corta: '—' }
  const g = tamano(v)
  return { tokens: marcha ? g : `${t().pico} ${g}`, corta: g }
}

const gib = (b: number) => (b / 1024 ** 3).toFixed(1)
const tamano = (b: number) => b >= 1024 ** 3 ? gib(b) + ' GiB' : b >= 1024 ** 2 ? Math.round(b / 1024 ** 2) + ' MiB' : Math.round(b / 1024) + ' KiB'

// T58: una fila por dato leído, con su Estado. La Vista, su altura, `peorEstado` y la firma de redibujo salen de aquí.
// `pieza`: cómo va en la fila compacta de la General y en el mini, donde sale si lleva Estado (`siempre`: en la General, también sin él).
type FilaMaquina = { etiqueta: string; texto: string; estado: PeorEstado; color: string; pieza: string; siempre: boolean }
function filasMaquina(): FilaMaquina[] {
  const T = t()
  const { ram, swap, home, tmp, bateria, red, gpu } = foto.maquina
  const filas: FilaMaquina[] = []
  // `bien`: el color sin Estado; verde en los datos que tienen umbral, tinta en los que no.
  const fila = (etiqueta: string, texto: string, estado: PeorEstado = null, bien: string = C.tinta, corto = texto, siempre = false) => {
    const marca = estado === 'fallo' ? '✗ ' : estado === 'atencion' ? '◌ ' : ''
    filas.push({
      etiqueta, estado, siempre,
      texto: marca + texto,
      pieza: `${etiqueta} ${marca}${corto}`,
      color: estado === 'fallo' ? C.magenta : estado === 'atencion' ? C.ambar : bien,
    })
  }
  if (ram) {
    const pct = (ram.usada / ram.total) * 100
    fila(T.mRam, `${Math.floor(pct)}% · ${gib(ram.usada)}/${gib(ram.total)} GiB`, nivelRam(pct), C.verde, `${Math.floor(pct)}%`, true)
  }
  if (swap) fila(T.mSwap, `${gib(swap.usada)}/${gib(swap.total)} GiB`)
  for (const [etiqueta, d] of [[T.mHome, home], [T.mTmp, tmp]] as const) {
    if (d) fila(etiqueta, `${d.pct}% · ${tamano(d.libre)} ${T.libres}`, nivelDisco(d), C.verde)
  }
  if (bateria) {
    fila(T.mBateria, `${bateria.pct}% ${bateria.carga ? T.cargando : T.sinCargar}`, nivelBateria(bateria), C.verde, `${bateria.pct}%`)
  }
  if (red) {
    if (red.sin) fila(T.mRed, T.sinRed, 'atencion')
    else fila(T.mRed, `↓ ${tamano(red.bajada)}/s ↑ ${tamano(red.subida)}/s`)
  }
  if (gpu) {
    if (gpu.uso !== null) fila(T.mGpuUso, `${gpu.uso}%`)
    if (gpu.vramUsada !== null) fila(T.mVram, `${gib(gpu.vramUsada)}/${gib(gpu.vramTotal)} GiB`)
  }
  return filas
}

// La fila compacta de la General: temperaturas, RAM, lo que lleve Estado y los Modelos de IA local.
function piezasMaquina(): { texto: string; color: string; aviso: boolean }[] {
  const { cpu, gpu } = foto.temp
  return [
    ...(cpu !== null ? [{ texto: `CPU ${Math.round(cpu)} °C`, color: colorTemp(cpu), aviso: colorTemp(cpu) !== C.verde }] : []),
    ...(gpu !== null ? [{ texto: `GPU ${Math.round(gpu)} °C`, color: colorTemp(gpu), aviso: colorTemp(gpu) !== C.verde }] : []),
    ...filasMaquina().filter(f => f.siempre || f.estado).map(f => ({ texto: f.pieza, color: f.color, aviso: f.estado !== null })),
    ...(foto.ia.length > 0 ? [{ texto: t().iaLocal(foto.ia.length), color: C.tinta, aviso: false }] : []),
  ]
}

// Las piezas que caben en `ancho` columnas (cada una con dos de separación): salen antes las que no avisan, desde el
// final; si ni así caben, también los avisos, y una «…» lo dice.
function piezasQueCaben(piezas: ReturnType<typeof piezasMaquina>, ancho: number) {
  const quedan = [...piezas]
  const mide = () => quedan.reduce((n, p) => n + 2 + anchoTexto(p.texto), 0)
  while (mide() > ancho) {
    const i = quedan.map(p => p.aviso).lastIndexOf(false)
    if (i < 0) break
    quedan.splice(i, 1)
  }
  if (mide() <= ancho) return quedan
  while (quedan.length > 0 && mide() + 3 > ancho) quedan.pop()
  return [...quedan, { texto: '…', color: C.alga, aviso: true }]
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

// ── T66: cuándo salta la próxima vez una tarea programada ─────────────────────────────
// Un campo cron: `*`, números, listas `a,b`, rangos `a-b` y pasos `*/n`, `a-b/n` y `a/n`. Devuelve los valores que casan,
// o `undefined` si no lo entiende (nombres, `?`, fuera de rango, paso 0).
function camposCron(campo: string, min: number, max: number): Set<number> | undefined {
  const res = new Set<number>()
  for (const parte of campo.split(',')) {
    const m = /^(\*|\d+(?:-\d+)?)(?:\/(\d+))?$/.exec(parte)
    if (!m) return undefined
    const paso = m[2] === undefined ? 1 : Number(m[2])
    if (paso < 1) return undefined
    let a: number, b: number
    if (m[1] === '*') { a = min; b = max } else {
      const [x, y] = m[1].split('-')
      a = Number(x); b = y === undefined ? (m[2] === undefined ? a : max) : Number(y)
    }
    if (a < min || b > max || a > b) return undefined
    for (let v = a; v <= b; v += paso) res.add(v)
  }
  return res
}

// T86: la zona en la que se leen los campos del cron. `partes` pasa de instante (ms) a la hora de pared (mes 1-12, `sem` 0 =
// domingo); `instante`, de hora de pared a ms, con desbordes como `new Date(año, mes - 1, día, hora, min)` (en la hora
// repetida de otoño, el primer instante). Por defecto, la zona local; los tests inyectan una fija.
export interface ZonaCron {
  partes(ms: number): { año: number; mes: number; dia: number; hora: number; min: number; sem: number }
  instante(año: number, mes: number, dia: number, hora: number, min: number): number
}
const zonaLocal: ZonaCron = {
  partes(ms) {
    const d = new Date(ms)
    return { año: d.getFullYear(), mes: d.getMonth() + 1, dia: d.getDate(), hora: d.getHours(), min: d.getMinutes(), sem: d.getDay() }
  },
  instante: (año, mes, dia, hora, min) => new Date(año, mes - 1, dia, hora, min).getTime(),
}

// El primer minuto (ms) > `desde` que casa con `expr` (5 campos, hora de `zona`, la local por defecto). Sin encaje en un año, o
// con una expresión que no se entiende, `undefined`. Con día del mes y de la semana restringidos a la vez, basta uno (regla de
// cron).
export function encajeCron(expr: string, desde: number, zona: ZonaCron = zonaLocal): number | undefined {
  const c = typeof expr === 'string' ? expr.trim().split(/\s+/) : []
  if (c.length !== 5) return undefined
  const min = camposCron(c[0], 0, 59), hora = camposCron(c[1], 0, 23), dia = camposCron(c[2], 1, 31)
  const mes = camposCron(c[3], 1, 12), sem7 = camposCron(c[4], 0, 7)
  if (!min || !hora || !dia || !mes || !sem7) return undefined
  const sem = new Set([...sem7].map(v => v % 7))
  const diaLibre = c[2].startsWith('*'), semLibre = c[4].startsWith('*')
  let t = Math.floor(desde / 60_000) * 60_000 + 60_000
  const tope = desde + 366 * 86_400_000
  // T86: los pasos de minuto y de hora se dan en tiempo absoluto: pasar por la hora de pared, en el retroceso de hora de
  // otoño, devuelve un instante anterior y el bucle devolvería uno <= `desde`. Los de día y mes, si no avanzan, dan una hora.
  const salto = (n: number) => { t = n > t ? n : t + 3_600_000 }
  while (t <= tope) {
    const p = zona.partes(t)
    if (!mes.has(p.mes)) { salto(zona.instante(p.año, p.mes + 1, 1, 0, 0)); continue }
    const okDia = diaLibre || semLibre ? dia.has(p.dia) && sem.has(p.sem) : dia.has(p.dia) || sem.has(p.sem)
    if (!okDia) { salto(zona.instante(p.año, p.mes, p.dia + 1, 0, 0)); continue }
    if (!hora.has(p.hora)) { t += (60 - p.min) * 60_000; continue }
    if (!min.has(p.min)) { t += 60_000; continue }
    return t
  }
  return undefined
}

// El desfase del planificador: lo que `nextFireAt` se aparta del encaje del cron (ms). Es el último encaje <= `nextFireAt`
// (hasta 30 min antes); si no hay, el primero hasta 90 s después (negativo). Sin cron entendido, `undefined`.
export function desfaseCron(cron: string | undefined, nextFireAt: number): number | undefined {
  if (cron === undefined) return undefined
  const base = Math.floor(nextFireAt / 60_000) * 60_000
  for (let m = base; m >= nextFireAt - 30 * 60_000; m -= 60_000) {
    const f = encajeCron(cron, m - 1)
    if (f === undefined) return undefined
    if (f === m) return nextFireAt - m
  }
  const f = encajeCron(cron, nextFireAt)
  return f !== undefined && f - nextFireAt <= 90_000 ? nextFireAt - f : undefined
}

// Pasada su hora, una que se repite salta en su siguiente encaje más su desfase (en bucle, por si pasaron varios saltos).
function avanzarSalta(x: Trabajo, ahora: number): number | undefined {
  if (x.cron === undefined || x.salta === undefined) return undefined
  let n = x.salta
  const d = x.desfase ?? 0
  for (let i = 0; n <= ahora && i < 100_000; i++) {
    const f = encajeCron(x.cron, n - d)
    if (f === undefined || f + d <= n) return undefined
    n = f + d
  }
  return n > ahora ? n : undefined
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

const primeraLinea = (x: unknown, tope = 80) => typeof x === 'string' ? grafemas(x.trim().split('\n')[0]).slice(0, tope).join('') : ''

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
      // Con `error` falló al validar el guion: no llegó a arrancar.
      if (texto(salida.taskId) && !texto(salida.error)) {
        await alta({ id: salida.taskId, tipo: 'workflow', estado: 'running',
          desc: primeraLinea(salida.workflowName) || primeraLinea(salida.summary) })
      }
      break
    case 'CronCreate':
      if (texto(salida.id)) {
        // `maxAgeMs` (0 = nunca): edad a la que una que se repite deja de saltar.
        const caduca = typeof salida.maxAgeMs === 'number' && salida.maxAgeMs > 0 ? ahora + salida.maxAgeMs : undefined
        await alta({ id: salida.id, tipo: 'programada', estado: 'scheduled', desc: primeraLinea(e.prompt),
          repite: salida.recurring === true, salta: typeof salida.nextFireAt === 'number' ? salida.nextFireAt : undefined,
          ...(texto(e.cron) ? { cron: e.cron } : {}),
          ...(typeof salida.nextFireAt === 'number' && desfaseCron(e.cron, salida.nextFireAt) !== undefined
            ? { desfase: desfaseCron(e.cron, salida.nextFireAt) } : {}),
          ...(caduca === undefined ? {} : { caduca }),
          ...(e.durable === true || salida.durable === true ? { durable: true } : {}) })
        // `otherOneShots` lista las de un salto de la sesión (no las durables) que aún no han saltado: las que no salen ya
        // saltaron. Se ocultan con `fin` en vez de quitarlas, para que un aviso tardío no cree una fila «desconocido».
        if (Array.isArray(salida.otherOneShots)) {
          const quedan = new Set(salida.otherOneShots.map((o: any) => o?.id))
          const salto = (x: Trabajo) => x.tipo === 'programada' && !x.despertar && !x.repite && x.fin === null
            && !x.durable && x.id !== salida.id && !quedan.has(x.id)
          cambio = (await anotar($, l => l.some(salto) ? l.map(x => salto(x) ? { ...x, fin: ahora, oculto: true } : x) : l)) || cambio
        }
      }
      break
    case 'CronList':
      // La lista entera de tareas programadas: lo que no sale ya no está.
      if (Array.isArray(salida.jobs)) {
        const hay = new Set(salida.jobs.map((j: any) => j?.id))
        const fuera = (x: Trabajo) => x.tipo === 'programada' && !x.despertar && x.fin === null && !hay.has(x.id)
        // T66: su `nextFireAt` manda sobre lo calculado; con él se recalcula el desfase.
        const viva = (x: Trabajo) => x.tipo === 'programada' && !x.despertar && x.fin === null && hay.has(x.id)
        const corrige = (x: Trabajo): Trabajo => {
          const j = salida.jobs.find((y: any) => y?.id === x.id)
          if (typeof j?.nextFireAt !== 'number') return x
          const cron = x.cron ?? (texto(j.cron) ? j.cron : undefined)
          const desfase = desfaseCron(cron, j.nextFireAt) ?? x.desfase
          if (x.salta === j.nextFireAt && x.cron === cron && x.desfase === desfase) return x
          return { ...x, salta: j.nextFireAt, ...(cron === undefined ? {} : { cron }), ...(desfase === undefined ? {} : { desfase }) }
        }
        cambio = (await anotar($, l => {
          const n = l.map(x => fuera(x) ? { ...x, fin: ahora, oculto: true } : viva(x) ? corrige(x) : x)
          return n.some((x, i) => x !== l[i]) ? n : l
        })) || cambio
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
      // `endedLoopWakeup`: borrar esa tarea terminó también el /loop dinámico, con sus despertares.
      if (texto(salida.id)) {
        // Los despertares se ocultan con `fin` en vez de quitarlos: un aviso tardío no crea una fila «desconocido».
        const despierta = (x: Trabajo) => salida.endedLoopWakeup === true && x.despertar === true && x.fin === null
        cambio = (await anotar($, l => {
          const nueva = l.filter(x => x.id !== salida.id).map(x => despierta(x) ? { ...x, fin: ahora, oculto: true } : x)
          return nueva.length === l.length && nueva.every((x, i) => x === l[i]) ? l : nueva
        })) || cambio
      }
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

// Lo que dura el aviso de fin: corto si acabó bien, largo si falló o se detuvo.
const AVISO_BIEN_MS = 6000
const AVISO_MAL_MS = 15000

const ESTADO_AVISO: Record<string, Trabajo['estado']> = {
  completed: 'completed', failed: 'failed', killed: 'killed', stopped: 'killed',
}

// El estado de un aviso: un `completed` con código de salida distinto de 0 («exit code -1»: el shell se cortó al
// reanudar la sesión) es un fallo, no un terminado.
export function estadoAviso(status: string, resumen: string): Trabajo['estado'] | undefined {
  const estado = ESTADO_AVISO[status]
  const codigo = /\(exit code (-?\d+)\)\s*$/i.exec(resumen)?.[1]
  return estado === 'completed' && codigo !== undefined && Number(codigo) !== 0 ? 'failed' : estado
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
    const resumen = campo(bloque, 'summary')
    const estado = estadoAviso(campo(bloque, 'status'), resumen)
    if (!id || !estado) continue
    if (agentes.some(a => a.id === id)) continue
    // Un subagente que ya no sale en la lista pero se vio: no es un trabajo desconocido.
    const noCrear = !sabeAgentes || vistos.has(id)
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

// Textos llegados por `session.receive` (relevos, disparadores): no son el aviso propio del motor.
const ajenos: string[] = []
function apuntarAjeno(texto: string) {
  ajenos.push(texto)
  if (ajenos.length > 50) ajenos.shift()
}
function esAjeno(texto: string): boolean {
  const i = ajenos.indexOf(texto)
  if (i < 0) return false
  ajenos.splice(i, 1)
  return true
}

// Los shells que acaban con la respuesta final de su subagente: lo dice la API, no se deduce.
// El motor los corta ahí, así que quedan detenidos, no terminados.
async function oirFinDeAgente($: EngineInterface, agentId: string | undefined) {
  if (!agentId) return
  const ahora = await $.clock.now()
  // También las que un SubagentStop ya cerró como `ended` (puede llegar antes que este fin); nunca una ya oculta.
  const corta = (x: Trabajo) => x.conAgente && x.agente === agentId
    && (x.estado === 'running' || (x.estado === 'ended' && !x.oculto))
  await anotar($, l => l.some(corta) ? l.map(x => corta(x) ? { ...x, estado: 'killed', fin: ahora } : x) : l)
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

// T66: `session_crons` de un Stop o SubagentStop lista todas las tareas programadas de la sesión (sin `nextFireAt`).
// Una fila de CronCreate que no sale se oculta; una que se repite y sale sin fila entra. Las de un salto sin fila no
// entran: no se distinguen de los despertares de ScheduleWakeup. Ausente (`undefined`), no se toca nada.
async function conciliarCrons($: EngineInterface, crons: readonly { id: string; schedule?: string; recurring?: boolean; prompt?: string }[] | undefined): Promise<boolean> {
  if (!Array.isArray(crons)) return false
  const ids = new Set(crons.map(c => c?.id))
  const ahora = await $.clock.now()
  const fuera = (x: Trabajo) => x.tipo === 'programada' && !x.despertar && x.fin === null && !ids.has(x.id)
  return anotar($, l => {
    const tengo = new Set(l.map(x => x.id))
    const nuevas: Trabajo[] = crons.filter(c => c && typeof c.id === 'string' && c.id !== '' && c.recurring === true && !tengo.has(c.id)).map(c => {
      const cron = typeof c.schedule === 'string' ? c.schedule : undefined
      const salta = cron === undefined ? undefined : encajeCron(cron, ahora)
      return { id: c.id, tipo: 'programada' as const, desc: primeraLinea(c.prompt), estado: 'scheduled' as const, inicio: ahora, fin: null,
        repite: true, ...(cron === undefined ? {} : { cron }), ...(salta === undefined ? {} : { salta }) }
    })
    if (nuevas.length === 0 && !l.some(fuera)) return l
    return [...l.map(x => fuera(x) ? { ...x, fin: ahora, oculto: true } : x), ...nuevas]
  })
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
        // Una de un salto desaparece cuando pasa su hora; una que se repite sigue hasta CronDelete o su `maxAgeMs`.
        const caduca = x.caduca
        if (x.estado === 'scheduled' && ((!x.repite && x.salta !== undefined && ahora >= x.salta)
          || (caduca !== undefined && ahora >= caduca))) return { ...x, fin: ahora, oculto: true }
        // T66: una que se repite y ya saltó pasa a su siguiente salto; sin cron entendido se queda como está.
        if (x.estado === 'scheduled' && x.repite && x.salta !== undefined && ahora >= x.salta) {
          const n = avanzarSalta(x, ahora)
          if (n !== undefined) return { ...x, salta: n }
        }
        return x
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
  // T59: `cola` va al final de la descripción y no se corta antes que ella; `corta`, la celda de tokens con poco ancho.
  cola?: string; corta?: string
  // T87: el Tiempo sin día de la semana, para la tabla estrecha.
  tiempoCorto?: string
}

function estadoTrabajo(x: Trabajo): { icono: string; texto: string; color: string } {
  if (x.estado === 'scheduled') return { icono: '◌', texto: t().programada, color: C.ambar }
  if (x.estado === 'ended') return { icono: '○', texto: t().acabo, color: C.alga }
  return estado(x.estado)
}

// «en 12m», «en 1h05», «en 30s» («in 12m» en inglés).
// Los minutos se redondean una vez y luego se parten: 3599 s es «en 1h00», no «en 60m».
function enTiempo(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const m = Math.ceil(s / 60)
  const x = s < 60 ? `${s}s` : m < 60 ? `${m}m` : `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`
  return t().dentroDe(x)
}

// T66 (Q-248): hasta 24 h, «en 12m»; desde 24 h, día corto y hora local («lun 09:03»); a más de 6 días, con el día del mes
// («jue 7 09:00», T86). `corto`, sin el día de la semana («7 09:00»), para cuando la tabla no cabe (T87).
export function cuandoSalta(salta: number, ahora: number, corto = false): string {
  if (salta - ahora < 86_400_000) return enTiempo(salta - ahora)
  const d = new Date(salta)
  const dia = salta - ahora > 6 * 86_400_000 ? ` ${d.getDate()}` : ''
  return `${corto && dia ? dia.trim() : t().diasCortos[d.getDay()] + dia} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

function tiempoTrabajo(x: Trabajo, corto = false): string {
  if (x.estado === 'scheduled') {
    const falta = x.salta === undefined ? '' : x.salta > foto.ahora ? cuandoSalta(x.salta, foto.ahora, corto) : ''
    return x.repite ? ('↻' + (falta ? ' ' + falta : '')) : falta
  }
  // Una fila desconocida nace con su aviso de fin: no se sabe cuándo empezó.
  if (x.tipo === 'desconocido') return '—'
  return duracion((x.fin ?? foto.ahora) - x.inicio)
}

const TIPO_TRABAJO = (x: Trabajo) => {
  const T = t()
  return { shell: T.tShell, monitor: T.tMonitor, workflow: T.tWorkflow, programada: T.programada, desconocido: T.desconocido }[x.tipo]
}

// ── Modelos de IA locales (T23, parte 1) ────────────────────────────────────────────────

export type ServidorIA = 'ollama' | 'llama.cpp' | 'lm studio'
// Lo que un servidor dice de un modelo cargado: bytes en total y en VRAM y cuándo lo descarga (ms); null si no lo dice.
export type ModeloLeido = { modelo: string; size: number | null; sizeVram: number | null; expira: number | null }
// `cargado`: cuándo lo vio aparecer el mod (ms); null si ya estaba la primera vez que su servidor contestó.
export type ModeloIA = { servidor: ServidorIA; modelo: string; cargado?: number | null } & Partial<Omit<ModeloLeido, 'modelo'>>
// Puertos y endpoints de cada servidor, según su documentación, mirada el 2026-12-14:
// Ollama, 11434 y /api/ps: https://github.com/ollama/ollama/blob/main/docs/api.md
// llama.cpp (llama-server), 8080 y /v1/models: https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md
// LM Studio, 1234 y /api/v0/models: https://lmstudio.ai/docs/developer/rest/endpoints
const ORDEN_IA: readonly ServidorIA[] = ['llama.cpp', 'lm studio', 'ollama']
// Un servidor que no contesta se vuelve a mirar a los 60 s (el reloj del Panel es de 10 s).
const REINTENTO_IA = 60_000
const PERIODO_IA = 10_000
const MARGEN_IA = 1_000

// La URL base de Ollama desde OLLAMA_HOST: «host:puerto», «http://host:puerto», «host» (puerto 11434), «:puerto» o
// IPv6 con o sin corchetes. «0.0.0.0» y host vacío son 127.0.0.1; «::», [::1]. Vacío o ausente: 127.0.0.1:11434.
export function hostOllama(valor: string | undefined): string {
  let v = (valor ?? '').trim().replace(/\/+$/, '')
  if (!v) return 'http://127.0.0.1:11434'
  const esquema = /^(https?):\/\//i.exec(v)?.[1].toLowerCase() ?? 'http'
  v = v.replace(/^https?:\/\//i, '')
  // Con dos o más «:» y sin corchetes es una IPv6 sin puerto.
  const m = /^\[([^\]]*)\](?::(\d+))?$/.exec(v) ?? (/:.*:/.test(v) ? [v, v] : /^(.*?)(?::(\d+))?$/.exec(v))
  const puerto = m?.[2]
  let host = m?.[1] ?? ''
  if (host === '' || host === '0.0.0.0') host = '127.0.0.1'
  else if (host.includes(':')) host = `[${host === '::' ? '::1' : host}]`
  return `${esquema}://${host}:${puerto ?? '11434'}`
}

// Los modelos cargados que dice la respuesta de un servidor; null si no se entiende (JSON roto o de otra forma).
export function modelosDe(servidor: ServidorIA, salida: string): ModeloLeido[] | null {
  let j: any
  try { j = JSON.parse(salida) } catch { return null }
  if (!j || typeof j !== 'object' || Array.isArray(j)) return null
  const lista = (x: unknown): any[] | null => Array.isArray(x) ? x : null
  const bytes = (x: unknown) => typeof x === 'number' && Number.isFinite(x) && x >= 0 ? x : null
  const fecha = (x: unknown) => {
    const ms = typeof x === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(x) ? Date.parse(x) : NaN
    return Number.isFinite(ms) ? ms : null
  }
  // Memoria y descarga solo las da Ollama.
  const leidos = (xs: any[], campo: string) => xs.flatMap((m): ModeloLeido[] => {
    const modelo = m?.[campo]
    if (typeof modelo !== 'string' || modelo === '') return []
    return [servidor === 'ollama'
      ? { modelo, size: bytes(m.size), sizeVram: bytes(m.size_vram), expira: fecha(m.expires_at) }
      : { modelo, size: null, sizeVram: null, expira: null }]
  })
  if (servidor === 'ollama') { const l = lista(j.models); return l && leidos(l, 'name') }
  const l = lista(j.data)
  if (!l) return null
  if (servidor === 'llama.cpp') return leidos(l.slice(0, 1), 'id')
  return leidos(l.filter(m => m?.state === 'loaded'), 'id')
}

const ultimoIA = new Map<ServidorIA, ModeloIA[]>()
const proximoIA = new Map<ServidorIA, number>()
// Sondeos fallidos seguidos: uno solo (un servidor ocupado que tarda más de 1 s) conserva las filas.
const fallosIA = new Map<ServidorIA, number>()
// Los servidores que ya contestaron alguna vez desde que se cargó el mod: hasta entonces no se sabe cuándo se cargó nada.
const contestoIA = new Set<ServidorIA>()

async function sondearIA($: EngineInterface, servidor: ServidorIA, ahora: number): Promise<void> {
  if (ahora < (proximoIA.get(servidor) ?? 0)) return
  // El turno se reserva antes del curl: refrescos a la vez no lanzan otro, ni una respuesta vieja pisa una nueva.
  // Con margen de 1 s por si el refresco anterior leyó el reloj más tarde que este.
  proximoIA.set(servidor, ahora + PERIODO_IA - MARGEN_IA)
  let modelos: ModeloLeido[] | null = null
  try {
    let url: string
    if (servidor === 'ollama') {
      let host: string | undefined
      try { host = await $.env.get('OLLAMA_HOST') } catch { /* sin entorno */ }
      url = hostOllama(host) + '/api/ps'
    } else {
      url = servidor === 'llama.cpp' ? 'http://127.0.0.1:8080/v1/models' : 'http://127.0.0.1:1234/api/v0/models'
    }
    const r = await $.process.run(['curl', '-s', '-m', '1', url], { timeoutMs: 2000 })
    if (r.exitCode === 0) modelos = modelosDe(servidor, r.stdout)
  } catch { /* sin curl */ }
  if (modelos === null) {
    proximoIA.set(servidor, ahora + REINTENTO_IA)
    const fallos = (fallosIA.get(servidor) ?? 0) + 1
    fallosIA.set(servidor, fallos)
    if (fallos < 2) return
  } else fallosIA.delete(servidor)
  const antes = ultimoIA.get(servidor)
  const primera = !contestoIA.has(servidor)
  if (modelos !== null) contestoIA.add(servidor)
  ultimoIA.set(servidor, (modelos ?? []).map(m => {
    const previo = antes?.find(x => x.modelo === m.modelo)
    return { servidor, ...m, cargado: previo ? previo.cargado : primera ? null : ahora }
  }))
}

// El sondeo no frena a `refrescar` (un puerto que no contesta tarda hasta 1 s): corre aparte y, si cambia lo que hay,
// refresca el Panel al acabar. Solo uno a la vez.
let sondeoIA: Promise<void> | null = null
function refrescarIA($: EngineInterface, ahora: number) {
  if (sondeoIA) return
  sondeoIA = (async () => {
    const antes = JSON.stringify(foto.ia)
    await Promise.all(ORDEN_IA.map(s => sondearIA($, s, ahora)))
    foto.ia = ORDEN_IA.flatMap(s => ultimoIA.get(s) ?? [])
    if (JSON.stringify(foto.ia) !== antes) await refrescar($)
  })().catch(() => {}).finally(() => { sondeoIA = null })
}

// ── `grun status` (T41): quién tiene la GPU y la CPU y quién espera ─────────────────────

// Una fila de grun: el titular o una espera de un recurso. `desde` en ms; null si no se sabe.
export type FilaGrun = { recurso: string; espera: boolean; desc: string; desde: number | null }
// `sinGpu`: los modelos de Ollama del aviso `status.ollama_without_gpu`.
export type Grun = { filas: FilaGrun[]; sinGpu: string[] }

// El informe `grun.status/0` de galivelop-runtime; null si no se entiende o es de otro `schema`. Lo que no conoce, se ignora.
export function leerGrun(salida: string): Grun | null {
  let j: any
  try { j = JSON.parse(salida) } catch { return null }
  const objeto = (x: any) => x !== null && typeof x === 'object' && !Array.isArray(x)
  if (!objeto(j) || j.schema !== 'grun.status/0' || !objeto(j.resources) || !objeto(j.resources.gpu)) return null
  const lista = (x: unknown): any[] => Array.isArray(x) ? x.filter(objeto) : []
  const fila = (recurso: string, espera: boolean, quien: any): FilaGrun => {
    const app = typeof quien?.app === 'string' ? primeraLinea(quien.app) : ''
    const desde = typeof quien?.since === 'string' ? Date.parse(quien.since) : NaN
    return { recurso: primeraLinea(recurso), espera, desde: Number.isNaN(desde) ? null : desde,
      desc: app || (Number.isInteger(quien?.pid) ? 'pid ' + quien.pid : '') }
  }
  const filas = Object.entries<any>(j.resources).flatMap(([recurso, r]) => {
    if (!objeto(r)) return []
    // La GPU dice su titular; los demás recursos, uno por cada slot ocupado. `busy` null (no se sabe) no da fila.
    const titulares = recurso === 'gpu' ? (r.busy === true ? [r.holder] : []) : lista(r.slots).filter(x => x.busy === true).map(x => x.holder)
    return [...titulares.map(h => fila(recurso, false, h)), ...lista(r.waits).map(w => fila(recurso, true, w))]
  })
  const sinGpu = lista(j.warnings).flatMap(w => w.code === 'status.ollama_without_gpu' && typeof w.params?.models === 'string'
    ? (w.params.models as string).split(', ') : [])
  return { filas, sinGpu }
}

// ── Cola de `grun` (T63): `<data>/queue.json`, esquema `grun.queue.0` ───────────────────
export type FilaCola = { id: string; espera: boolean; desc: string; paso: string; eta: number | null }
const TOPE_COLA = 1_048_576
const FILAS_COLA = 20
const RUTAS_COLA = 4

// Las rutas `data` (absolutas, sin repetir, como mucho 4) de las apps del informe de `grun status --json`.
export function rutasData(salida: string): string[] {
  let j: any
  try { j = JSON.parse(salida) } catch { return [] }
  if (!j || typeof j !== 'object' || !Array.isArray(j.apps)) return []
  const rutas = j.apps.map((a: any) => a?.data).filter((d: unknown): d is string => typeof d === 'string' && d.startsWith('/') && !/[\u0000-\u001f\u007f]/.test(d))
  return [...new Set<string>(rutas)].slice(0, RUTAS_COLA)
}

// La cola: solo `queued` y `running`; null si el JSON no se entiende. Lo que no conoce, se ignora.
export function leerCola(texto: string): FilaCola[] | null {
  let j: any
  try { j = JSON.parse(texto) } catch { return null }
  if (!j || typeof j !== 'object' || !Array.isArray(j.entries)) return null
  const num = (x: unknown) => typeof x === 'number' && Number.isFinite(x) && x >= 0 ? x : null
  const filas: FilaCola[] = []
  for (const e of j.entries) {
    if (!e || typeof e !== 'object' || (e.state !== 'running' && e.state !== 'queued')) continue
    const id = typeof e.id === 'number' || typeof e.id === 'string' ? limpiarBuzon(String(e.id), 20) : ''
    const p = e.progress && typeof e.progress === 'object' ? e.progress : null
    const step = num(p?.step), steps = num(p?.steps)
    filas.push({ id, espera: e.state === 'queued', desc: limpiarBuzon(e.project, 60) || (id ? '#' + id : ''),
      paso: step !== null && steps !== null && steps > 0 ? `${Math.floor(step)}/${Math.floor(steps)}` : '', eta: num(p?.etaS) })
    if (filas.length >= FILAS_COLA) break
  }
  return filas
}

// ── Buzón de `gvsd` (T62): Peticiones y Avisos pendientes del repo de la sesión ─────────
// Solo lectura: `--no-refresh` no toca la red y nunca se pasa `--ack`.
export type ItemBuzon = { corto: string; canal: string; de: string; titulo: string; estado: string }
export type Buzon = { items: ItemBuzon[] }

// Un campo de fuera: sin caracteres de control (los saltos de línea, también), espacios juntos y cortado.
const limpiarBuzon = (x: unknown, tope = 80): string => {
  if (typeof x !== 'string') return ''
  const t = x.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, ' ').split(/\s+/).filter(Boolean).join(' ')
  const g = grafemas(t)
  return g.length <= tope ? t : g.slice(0, tope - 1).join('') + '…'
}

// El informe `gvsd.inbox/1`; null si no se entiende o es de otro `kind`. Lo que no conoce, se ignora.
export function leerBuzon(salida: string): Buzon | null {
  let j: any
  try { j = JSON.parse(salida) } catch { return null }
  if (j === null || typeof j !== 'object' || Array.isArray(j) || j.kind !== 'gvsd.inbox/1' || !Array.isArray(j.items)) return null
  const items = j.items.filter((i: any) => i !== null && typeof i === 'object' && !Array.isArray(i)).map((i: any): ItemBuzon => ({
    corto: limpiarBuzon(i.short, 40), canal: limpiarBuzon(i.channel, 40), de: limpiarBuzon(i.from, 40),
    titulo: limpiarBuzon(i.title), estado: limpiarBuzon(i.status, 40),
  }))
  return { items }
}

// Aviso si el canal lo dice; todo lo demás es una Petición.
export const esAvisoBuzon = (canal: string) => /aviso|notice|notif|alert/i.test(canal)

const LIMITE_GVSD = 5_000
let proximoGvsd = 0
let fallosGvsd = 0
let sondeoGvsd: Promise<void> | null = null

// Como `refrescarGrun`: no frena a `refrescar`, no hay dos a la vez y un solo fallo conserva lo leído.
function refrescarBuzon($: EngineInterface, ahora: number) {
  if (sondeoGvsd || ahora < proximoGvsd) return
  proximoGvsd = ahora + PERIODO_IA - MARGEN_IA
  sondeoGvsd = (async () => {
    let leido: Buzon | null = null
    try {
      const r = await $.process.run(['gvsd', 'inbox', '--json', '--no-refresh'], { timeoutMs: LIMITE_GVSD })
      if (r.exitCode === 0) leido = leerBuzon(r.stdout)
    } catch { /* sin gvsd */ }
    if (!leido) {
      proximoGvsd = ahora + REINTENTO_IA
      if (++fallosGvsd < 2) return
    } else fallosGvsd = 0
    const antes = JSON.stringify(foto.buzon)
    foto.buzon = leido
    if (JSON.stringify(foto.buzon) !== antes) await refrescar($)
  })().catch(() => {}).finally(() => { sondeoGvsd = null })
}

// ── Servicios (T64): `gvig` si corre ────────────────────────────────────────────────────
// `gvig --json serve --status`: `{"running": false}` con código 1, o `{"running": true, "port", "url", "startedAt", …}` con 0.
// T88: `orden` es la que respondió; `gimg` es el nombre anterior del programa.
const ORDENES_GIMG = ['gvig', 'gimg'] as const
export type ServicioGimg = { enMarcha: boolean; puerto: string; desde: number | null; orden?: typeof ORDENES_GIMG[number] }

export function leerServicioGimg(salida: string, _exitCode?: number): ServicioGimg | null {
  let j: any
  try { j = JSON.parse(salida) } catch { return null }
  if (j === null || typeof j !== 'object' || Array.isArray(j) || typeof j.running !== 'boolean') return null
  if (!j.running) return { enMarcha: false, puerto: '', desde: null }
  let puerto = typeof j.port === 'number' || typeof j.port === 'string' ? limpiarBuzon(String(j.port), 6) : ''
  if (!/^\d+$/.test(puerto)) {
    puerto = ''
    const m = typeof j.url === 'string' ? /^[a-z]+:\/\/[^/?#]*:(\d{1,5})(?:[/?#]|$)/i.exec(j.url) : null
    if (m) puerto = m[1]
  }
  const ms = typeof j.startedAt === 'string' ? Date.parse(limpiarBuzon(j.startedAt, 40)) : typeof j.startedAt === 'number' ? j.startedAt * (j.startedAt < 1e11 ? 1000 : 1) : NaN
  return { enMarcha: true, puerto, desde: Number.isFinite(ms) ? ms : null }
}

// La fila del servicio: en la Ecosistema, en marcha o parada; en la General, solo si corre. Sin `gvig` ni `gimg`, ninguna.
export function filaServicio(s: ServicioGimg | null, ahora: number, v: Vista): Fila | null {
  if (!s || (!s.enMarcha && v !== 'ecosistema')) return null
  return {
    id: 'sv0', desc: s.orden ?? 'gvig', tipo: t().tServicio, modelo: s.puerto ? ':' + s.puerto : '', tokens: '', coste: '',
    estado: { icono: s.enMarcha ? '●' : '○', texto: s.enMarcha ? t().svMarcha : t().svParado, color: s.enMarcha ? C.verde : C.alga },
    tiempo: s.enMarcha && s.desde !== null && ahora >= s.desde ? duracion(ahora - s.desde) : '',
  }
}

const LIMITE_GIMG = 5_000
let proximoGimg = 0
let fallosGimg = 0
let sondeoGimg: Promise<void> | null = null

// Como `refrescarBuzon`; solo con la Vista Ecosistema o la General a la vista. Orden inexistente: no instalado.
function refrescarGimg($: EngineInterface, ahora: number) {
  if (sondeoGimg || ahora < proximoGimg || (vista !== 'ecosistema' && vista !== 'general')) return
  proximoGimg = ahora + PERIODO_IA - MARGEN_IA
  sondeoGimg = (async () => {
    let leido: ServicioGimg | null = null
    for (const orden of ORDENES_GIMG) {
      try {
        const r = await $.process.run([orden, '--json', 'serve', '--status'], { timeoutMs: LIMITE_GIMG })
        const s = leerServicioGimg(r.stdout, r.exitCode)
        if (s) { leido = { ...s, orden }; break }
      } catch { /* sin esa orden */ }
    }
    if (!leido) {
      proximoGimg = ahora + REINTENTO_IA
      if (++fallosGimg < 2) return
    } else fallosGimg = 0
    const antes = JSON.stringify(foto.gimg)
    foto.gimg = leido
    if (JSON.stringify(foto.gimg) !== antes) await refrescar($)
  })().catch(() => {}).finally(() => { sondeoGimg = null })
}

// ── Vigilancia de `gvc` (T65): el Bloque vigilado en curso y el último ──────────────────
// `gvc` escribe `$GVC_STATE_HOME/watch/<AAAAMMDDTHHMMSSZ>-<pid>.jsonl`, un objeto por línea (`start`, `sample`, `cooldown`,
// `cut`, `end`). Un archivo puede llevar varios bloques. Se lee con una orden `sh -c` y solo lo nuevo de cada archivo.
export type BloqueVig = {
  engine: string; model: string; boot: string; pid: number | null; inicio: number; ultimo: number; fin: number | null
  tempMax: number | null; swapMax: number | null; pausa: PausaVig | null; corte: string | null; tripped: boolean
}
export type PausaVig = { ts: number; seconds: number; capped: boolean }
export type EstadoVig = { bloques: BloqueVig[]; pausa: PausaVig | null; ajeno: boolean }
export type ArchivoVig = { nombre: string; offset: number; est: EstadoVig }
export type Vigilancia = { boot: string; vivos: number[]; archivos: ArchivoVig[] }

const MAX_BLOQUES_VIG = 8
const PAUSA_ANTES_MS = 10_000
const ULTIMO_MAX_MS = 24 * 3_600_000
export const vigVacia = (): EstadoVig => ({ bloques: [], pausa: null, ajeno: false })

const numeroVig = (x: unknown): number | null => typeof x === 'number' && Number.isFinite(x) ? x : null

// Aplica líneas JSONL (completas) al estado previo y devuelve el nuevo; no toca el previo. Lo que no se entiende, se ignora.
// Con un `schema` de mayor distinto de 1, el estado queda `ajeno` y no se enseña nada (T65; apuntado en `pending.md`).
export function leerVigilancia(lineas: string[], previo: EstadoVig | null = null): EstadoVig {
  const est: EstadoVig = previo ? { ...previo, bloques: previo.bloques.map(b => ({ ...b })) } : vigVacia()
  for (const linea of lineas) {
    if (est.ajeno) break
    let j: any
    try { j = JSON.parse(linea) } catch { continue }
    if (j === null || typeof j !== 'object' || Array.isArray(j)) continue
    const mayor = typeof j.schema === 'number' ? j.schema : typeof j.schema === 'string' ? Number(/\/(\d+)/.exec(j.schema)?.[1]) : NaN
    if (Number.isFinite(mayor) && Math.floor(mayor) !== 1) { est.ajeno = true; break }
    const ts = typeof j.ts === 'string' ? Date.parse(j.ts) : NaN
    if (typeof j.event !== 'string' || !Number.isFinite(ts)) continue
    const abierto = () => { for (let i = est.bloques.length - 1; i >= 0; i--) if (est.bloques[i].fin === null) return est.bloques[i]; return undefined }
    if (j.event === 'start') {
      const p = est.pausa
      est.bloques.push({
        engine: limpiarBuzon(j.engine, 40), model: limpiarBuzon(j.model, 60), boot: limpiarBuzon(j.boot_id, 64),
        pid: typeof j.pid === 'number' && Number.isInteger(j.pid) && j.pid > 0 ? j.pid : null, inicio: ts, ultimo: ts, fin: null,
        tempMax: null, swapMax: null, pausa: p && p.ts <= ts && ts - p.ts < PAUSA_ANTES_MS ? p : null, corte: null, tripped: false,
      })
      est.pausa = null
      if (est.bloques.length > MAX_BLOQUES_VIG) est.bloques.shift()
    } else if (j.event === 'sample') {
      const b = abierto()
      if (!b) continue
      b.ultimo = Math.max(b.ultimo, ts)
      const t = j.temps && typeof j.temps === 'object' ? j.temps : {}
      for (const c of [numeroVig(t.k10temp), numeroVig(t.amdgpu)]) if (c !== null && (b.tempMax === null || c > b.tempMax)) b.tempMax = c
      const sw = numeroVig(j.swap_used)
      if (sw !== null && (b.swapMax === null || sw > b.swapMax)) b.swapMax = sw
    } else if (j.event === 'cooldown') {
      const p: PausaVig = { ts, seconds: Math.max(0, numeroVig(j.seconds) ?? 0), capped: j.capped === true }
      const b = abierto()
      if (b && ts >= b.inicio) { b.pausa = p; b.ultimo = Math.max(b.ultimo, ts) } else est.pausa = p
    } else if (j.event === 'cut') {
      const b = abierto()
      if (!b) continue
      b.corte = limpiarBuzon(j.reason, 60)
      b.ultimo = Math.max(b.ultimo, ts)
    } else if (j.event === 'end') {
      const engine = limpiarBuzon(j.engine, 40), model = limpiarBuzon(j.model, 60)
      let b: BloqueVig | undefined
      for (let i = est.bloques.length - 1; i >= 0 && !b; i--) if (est.bloques[i].fin === null && est.bloques[i].engine === engine && est.bloques[i].model === model) b = est.bloques[i]
      if (!b) continue
      b.fin = ts
      b.ultimo = Math.max(b.ultimo, ts)
      b.tripped = j.tripped === true
    }
  }
  return est
}

// Lo nuevo de un archivo: `texto` son los bytes leídos desde `start`; `fin` dice si el último termina en salto de línea. Una
// línea cortada al final se deja para la siguiente vuelta (el desplazamiento no la cuenta). Si no sigue a la lectura anterior
// (otro archivo, otro desplazamiento: encogió o se saltó datos), se empieza de nuevo y, si se empezó a mitad, se salta la
// primera línea (puede venir cortada).
// `cabeza` son las líneas que no son `sample` de la parte saltada (la orden las antepone si empezó a mitad): no cuentan en el
// desplazamiento y dejan llegar `start`, `cut`, `end` y `cooldown`.
// `tam` son los bytes del archivo hasta donde se leyó, según la orden: el desplazamiento no se cuenta sobre el texto decodificado
// (T87). De él solo se resta la línea cortada; un U+FFFD ahí cuenta por 3, como mucho de más hacia atrás: se relee la cola de
// la línea anterior, que no se entiende y se ignora.
export function avanzarArchivo(previo: ArchivoVig | null, nombre: string, start: number, texto: string, fin: boolean, cabeza: string[] = [],
  tam: number = start + new TextEncoder().encode(texto).length): ArchivoVig {
  const sigue = !!previo && previo.nombre === nombre && previo.offset === start
  const lineas = texto.split('\n')
  const resto = fin ? (lineas.pop(), '') : lineas.pop()!
  if (!sigue && start > 0) lineas.shift()
  return { nombre, offset: Math.max(start, tam - new TextEncoder().encode(resto).length), est: leerVigilancia(sigue ? lineas : [...cabeza, ...lineas], sigue ? previo!.est : null) }
}

// Una orden `sh -c nombre f:<archivo>:<desplazamiento>…`: `boot <id>`; y de los dos `watch/*.jsonl` más recientes `vivo <pid>`
// (el pid del nombre `<fecha>-<pid>.jsonl`, si en su `/proc/<pid>/cmdline` `argv[0]` es `gvc` o `gdev`, o lleva `-m gdev`: un pid reutilizado por otro proceso no vale), `file <nombre> <tamaño> <desde>`, sus líneas nuevas con `L `
// delante y `fin 1|0` (acaba en salto de línea o no). La primera vez, como mucho 4 MiB del más reciente y 64 KiB del anterior;
// si empieza a mitad, antepone con `H ` las líneas que no son `sample` de lo saltado, con entera la que cruza el corte.
export const LEER_VIGILANCIA = 'd=${GVC_STATE_HOME:-}; if [ -z "$d" ]; then case "${XDG_STATE_HOME:-}" in /*) d=$XDG_STATE_HOME/galivelop-code;; ' +
  '*) d=${HOME:-}/.local/state/galivelop-code;; esac; fi; ' +
  'b=; read -r b 2>/dev/null < /proc/sys/kernel/random/boot_id; [ -n "$b" ] && echo "boot $b"; ' +
  'a1=; a2=; for f in "$d"/watch/*.jsonl; do [ -f "$f" ] || continue; a1=$a2; a2=$f; done; ' +
  'for i in 1 2; do if [ $i = 1 ]; then f=$a1; m=65536; else f=$a2; m=4194304; fi; [ -n "$f" ] || continue; ' +
  'n=${f##*/}; q=${n%.jsonl}; q=${q##*-}; case "$q" in ""|*[!0-9]*) ;; *) tr "\\000" "\\n" 2>/dev/null < "/proc/$q/cmdline" | { z=0; p=; while IFS= read -r x; do if [ $z = 0 ]; then z=1; case "${x##*/}" in gvc|gdev) exit 0;; esac; fi; case "$p $x" in "-m gdev"|*" -mgdev") exit 0;; esac; p=$x; done; exit 1; } && echo "vivo $q";; esac; s=$(wc -c < "$f" 2>/dev/null) || continue; s=$((s)); o=; ' +
  'for a in "$@"; do case "$a" in "f:$n:"*) o=${a#"f:$n:"};; esac; done; case "$o" in ""|*[!0-9]*) o=;; esac; ' +
  'if [ -z "$o" ] || [ "$o" -gt "$s" ]; then o=0; fi; c=0; if [ $((s-o)) -gt $m ]; then o=$((s-m)); c=1; fi; ' +
  'echo "file $n $s $o"; if [ $c = 1 ]; then { head -c $o "$f" 2>/dev/null; tail -c +$((o+1)) "$f" 2>/dev/null | head -n 1; } | grep -v "event.: *.sample" | sed "s/^/H /"; fi; tail -c +$((o+1)) "$f" 2>/dev/null | head -c $((s-o)) | sed "s/^/L /"; echo; ' +
  'if [ "$s" -eq 0 ] || [ -z "$(tail -c +$s "$f" 2>/dev/null | head -c 1)" ]; then echo "fin 1"; else echo "fin 0"; fi; done'

// La salida de esa orden, con lo leído antes para seguir donde se quedó. Archivos sin `fin` (cortados) no cuentan.
export function leerSalidaVigilancia(salida: string, previos: ArchivoVig[] = []): Vigilancia {
  const v: Vigilancia = { boot: '', vivos: [], archivos: [] }
  let cur: { nombre: string; tam: number; start: number; lineas: string[]; cabeza: string[] } | null = null
  for (const linea of salida.split('\n')) {
    const m = /^(boot|vivo|file|fin) ?(.*)$/.exec(linea)
    if (linea === 'L' || linea.startsWith('L ')) cur?.lineas.push(linea.slice(2))
    else if (linea.startsWith('H ')) cur?.cabeza.push(linea.slice(2))
    else if (m && m[1] === 'boot') v.boot = limpiarBuzon(m[2], 64)
    else if (m && m[1] === 'vivo' && /^\d+$/.test(m[2])) v.vivos.push(Number(m[2]))
    else if (m && m[1] === 'file') {
      const [nombre, tam, desde] = m[2].split(' ')
      cur = nombre && /^\d+$/.test(tam ?? '') && /^\d+$/.test(desde ?? '') ? { nombre, tam: Number(tam), start: Number(desde), lineas: [], cabeza: [] } : null
    } else if (m && m[1] === 'fin' && cur) {
      const fin = m[2] === '1'
      const texto = cur.lineas.length === 0 ? '' : cur.lineas.join('\n') + (fin ? '\n' : '')
      v.archivos.push(avanzarArchivo(previos.find(a => a.nombre === cur!.nombre) ?? null, cur.nombre, cur.start, texto, fin, cur.cabeza, cur.tam))
      cur = null
    }
  }
  return v
}

// Qué bloque está vivo (abierto, de este arranque y con su proceso en `/proc`) y cuál fue el último (el que acabó hace menos de
// 24 h; si estaba abierto y ya no está vivo, `interrumpido`, con la hora de su última línea como fin).
export function bloquesVigilancia(v: Vigilancia | null, ahora: number): { vivo: BloqueVig | null; ultimo: BloqueVig | null } {
  if (!v || v.archivos.some(a => a.est.ajeno)) return { vivo: null, ultimo: null }
  const todos = v.archivos.flatMap(a => a.est.bloques)
  let vivo: BloqueVig | null = null
  for (const b of todos) if (b.fin === null && b.boot !== '' && b.boot === v.boot && b.pid !== null && v.vivos.includes(b.pid) && (!vivo || b.inicio >= vivo.inicio)) vivo = b
  let ultimo: BloqueVig | null = null
  for (const b of todos) if (b !== vivo && (!ultimo || (b.fin ?? b.ultimo) >= (ultimo.fin ?? ultimo.ultimo))) ultimo = b
  if (ultimo && ahora - (ultimo.fin ?? ultimo.ultimo) >= ULTIMO_MAX_MS) ultimo = null
  return { vivo, ultimo }
}

const lleva = (ms: number) => ms < 60_000 ? t().vgMenos : falta(ms)

// Las filas: la del bloque vivo y, solo en la Ecosistema, la del último. Sin nada que decir, ninguna.
export function filasVigilancia(v: Vigilancia | null, ahora: number, vista: Vista): Fila[] {
  const { vivo, ultimo } = bloquesVigilancia(v, ahora)
  const datos = (b: BloqueVig) => [
    b.tempMax !== null && `${t().vgMax} ${Math.round(b.tempMax)} °C`,
    b.swapMax !== null && `swap ${tamano(b.swapMax)}`,
  ].filter(Boolean) as string[]
  const filas: Fila[] = []
  if (vivo) {
    const p = vivo.pausa
    const pausa = p ? `${t().vgPausa} ${Math.floor(p.seconds / 60)}:${String(Math.floor(p.seconds % 60)).padStart(2, '0')}${p.capped ? ' ' + t().vgTope : ''}` : ''
    filas.push({
      id: 'vg0', desc: ['gvc', vivo.model, ...datos(vivo), pausa, vivo.corte && `${t().vgCortado}: ${vivo.corte}`].filter(Boolean).join(' · '),
      tipo: t().tVigilancia, modelo: '', tokens: '', coste: '',
      estado: { icono: '●', texto: t().svMarcha, color: C.verde }, tiempo: lleva(ahora - vivo.inicio),
    })
  }
  if (ultimo && vista === 'ecosistema') {
    const cortado = ultimo.corte !== null || ultimo.tripped
    const fin = ultimo.fin ?? ultimo.ultimo
    const e = ultimo.fin === null ? { icono: '◌', texto: t().vgInterrumpido, color: C.ambar }
      : cortado ? { icono: '✗', texto: t().vgCortado, color: C.magenta } : { icono: '✓', texto: t().vgBien, color: C.verde }
    filas.push({
      id: 'vg1', desc: [`${t().vgUltimo}: ${ultimo.model}`, lleva(fin - ultimo.inicio), ...datos(ultimo), cortado && ultimo.corte && `${t().vgCortado}: ${ultimo.corte}`].filter(Boolean).join(' · '),
      tipo: t().tVigilancia, modelo: '', tokens: '', coste: '',
      estado: e, tiempo: t().vgHace(lleva(ahora - fin)),
    })
  }
  return filas
}

const LIMITE_VIGILANCIA = 3_000
const MAX_FALLOS_VIG = 5
const REINTENTO_LARGO_VIG = 600_000
let proximoVig = 0
let fallosVig = 0
let sondeoVig: Promise<void> | null = null

// Como `refrescarGimg`: no frena a `refrescar`, no hay dos a la vez, un solo fallo conserva lo leído y solo con la Vista
// Ecosistema o la General a la vista. Sin carpeta o sin archivos, `archivos` queda vacío y no sale nada.
function refrescarVigilancia($: EngineInterface, ahora: number) {
  if (sondeoVig || ahora < proximoVig || (vista !== 'ecosistema' && vista !== 'general')) return
  proximoVig = ahora + PERIODO_IA - MARGEN_IA
  sondeoVig = (async () => {
    let leido: Vigilancia | null = null
    try {
      const antes = foto.vigilancia
      const args = (antes?.archivos ?? []).map(a => `f:${a.nombre}:${a.offset}`)
      const r = await $.process.run(['sh', '-c', LEER_VIGILANCIA, 'sh', ...args], { timeoutMs: LIMITE_VIGILANCIA })
      if (r.exitCode === 0) leido = leerSalidaVigilancia(r.stdout, antes?.archivos ?? [])
    } catch { /* sin sh */ }
    if (!leido) {
      // Sin `sh` o sin `/proc` se espacia; no se apaga: un plazo vencido por carga o tras suspender se recupera (T87).
      proximoVig = ahora + (++fallosVig >= MAX_FALLOS_VIG ? REINTENTO_LARGO_VIG : REINTENTO_IA)
      if (fallosVig < 2) return
    } else fallosVig = 0
    const antes = JSON.stringify(foto.vigilancia)
    foto.vigilancia = leido
    if (JSON.stringify(foto.vigilancia) !== antes) await refrescar($)
  })().catch(() => {}).finally(() => { sondeoVig = null })
}

// grun espera hasta 2 s a Ollama: una sola petición `GET /api/ps` por `grun status`, sin reintento
// (`TIMEOUT_S = 2.0`, grun/status.py:18 de galivelop-runtime, commit 60109b3 del 2026-12-09).
const LIMITE_GRUN = 5_000
let proximoGrun = 0
let fallosGrun = 0
let sondeoGrun: Promise<void> | null = null

// Las direcciones de Ollama que `grun` admite en GRUN_OLLAMA_URL: http(s) en esta máquina (galivelop-runtime,
// grun/ollama.py `check_local`, leído el 2026-12-11).
const OLLAMA_PARA_GRUN = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\]):\d+$/i

// `grun` mira el Ollama de esta máquina. Con OLLAMA_HOST en otra y sin GRUN_OLLAMA_URL, su aviso
// `ollama_without_gpu` hablaría de otro Ollama: no se usa.
export function grunMiraOtroOllama(ollamaHost: string | undefined, grunUrl: string | undefined): boolean {
  return !grunUrl?.trim() && !!ollamaHost?.trim() && !OLLAMA_PARA_GRUN.test(hostOllama(ollamaHost))
}

// Para que `grun` mire el mismo Ollama que el Mod: GRUN_OLLAMA_URL sacada de OLLAMA_HOST, salvo que la persona ya
// la haya puesto o `grun` no admita esa dirección (con otro host fallaría y no habría filas).
// `otro`: grun mira un Ollama que no es el de OLLAMA_HOST (`grunMiraOtroOllama`).
async function entornoGrun($: EngineInterface): Promise<{ env?: Record<string, string>; otro: boolean }> {
  try {
    const propia = await $.env.get('GRUN_OLLAMA_URL')
    if (propia?.trim()) return { otro: false }
    const host = await $.env.get('OLLAMA_HOST')
    if (!host?.trim()) return { otro: false }
    const url = hostOllama(host)
    if (OLLAMA_PARA_GRUN.test(url)) return { env: { GRUN_OLLAMA_URL: url }, otro: false }
    return { otro: grunMiraOtroOllama(host, propia) }
  } catch { return { otro: false } /* sin entorno */ }
}

// Lee `queue.json` de cada ruta `data`: sin pasar de 1 MiB; lo que falla o no se entiende es «sin dato».
async function leerColas($: EngineInterface, rutas: string[]): Promise<FilaCola[]> {
  const filas: FilaCola[] = []
  for (const dir of rutas) {
    try {
      const ruta = dir.replace(/\/+$/, '') + '/queue.json'
      const { size } = await $.fs.stat(ruta)
      if (size > TOPE_COLA) continue
      filas.push(...(leerCola(await $.fs.read(ruta)) ?? []))
    } catch { /* sin cola */ }
  }
  return filas.slice(0, FILAS_COLA)
}

// Como `refrescarIA`: no frena a `refrescar`, no hay dos a la vez y un solo fallo conserva las filas.
function refrescarGrun($: EngineInterface, ahora: number) {
  if (sondeoGrun || ahora < proximoGrun) return
  proximoGrun = ahora + PERIODO_IA - MARGEN_IA
  sondeoGrun = (async () => {
    let leido: Grun | null = null
    let cola: FilaCola[] = []
    let otro = false
    try {
      const entorno = await entornoGrun($)
      const env = entorno.env
      otro = entorno.otro
      const r = await $.process.run(['grun', 'status', '--json'], { timeoutMs: LIMITE_GRUN, ...(env && { env }) })
      if (r.exitCode === 0) {
        leido = leerGrun(r.stdout)
        if (leido) cola = await leerColas($, rutasData(r.stdout))
      }
    } catch { /* sin grun */ }
    if (leido === null) {
      proximoGrun = ahora + REINTENTO_IA
      if (++fallosGrun < 2) return
    } else fallosGrun = 0
    if (leido && otro) leido = { ...leido, sinGpu: [] }
    const antes = JSON.stringify([foto.grun, foto.cola])
    foto.grun = leido ?? { filas: [], sinGpu: [] }
    foto.cola = cola
    if (JSON.stringify([foto.grun, foto.cola]) !== antes) await refrescar($)
  })().catch(() => {}).finally(() => { sondeoGrun = null })
}

// ── La acción de la sesión sobre un modelo (T23, parte 2) ───────────────────────────────

// Lo que el comando Bash pide a un servidor de IA local. `modelo` null si no se ve (llama-server sirve uno solo).
export type UsoIA = { servidor: ServidorIA; modelo: string | null; prompt: string | null }

// Una palabra de un trozo; `citada` si empieza entre comillas o escapada (entonces no es una redirección).
type Palabra = { texto: string; citada: boolean }

// El delimitador de un heredoc, desde justo después de «<<» o «<<-»: la palabra siguiente sin comillas.
function delimitador(comando: string, desde: number): string {
  const m = /^[ \t]*((?:'[^'\n]*'|"[^"\n]*"|\\.|[^\s;|&<>()'"\\])*)/.exec(comando.slice(desde))
  return (m?.[1] ?? '').replace(/'([^']*)'|"([^"]*)"|\\(.)/g, '$1$2$3')
}

// Desde el salto de línea `i`, salta los cuerpos de los heredoc pendientes; devuelve el salto que cierra el último
// (o el final del comando si alguno no se cierra).
function saltarHeredocs(comando: string, i: number, pendientes: { fin: string; tabs: boolean }[]): number {
  for (const h of pendientes) {
    for (let cerrado = false; !cerrado && i < comando.length;) {
      const f = comando.indexOf('\n', i + 1)
      const linea = comando.slice(i + 1, f < 0 ? undefined : f)
      cerrado = (h.tabs ? linea.replace(/^\t+/, '') : linea) === h.fin
      i = f < 0 ? comando.length : f
    }
  }
  return i
}

// El índice del «))» que cierra el «((» de `desde`; -1 si no lo cierra así (son dos subshells o no se cierra).
function finAritmetica(comando: string, desde: number): number {
  for (let i = desde + 2, hondo = 0; i < comando.length; i++) {
    if (comando[i] === '(') hondo++
    else if (comando[i] === ')') {
      if (hondo === 0) return comando[i + 1] === ')' ? i : -1
      hondo--
    }
  }
  return -1
}

// El índice del «)» que cierra el «$(» que empieza en `desde`, o el final del comando si no se cierra. Mira las comillas,
// los «$(» anidados y los heredoc (su cuerpo, con comillas sueltas, no cuenta), para que un «"$(cat <<'EOF' … EOF)"» no
// termine la comilla doble en una comilla del cuerpo.
function finSustitucion(comando: string, desde: number): number {
  let hondo = 1
  let heredocs: { fin: string; tabs: boolean }[] = []
  for (let i = desde + 2; i < comando.length; i++) {
    const c = comando[i]
    if (c === "'") { const f = comando.indexOf("'", i + 1); i = f < 0 ? comando.length : f }
    else if (c === '#' && (i === desde + 2 || /[\s;|&(]/.test(comando[i - 1]))) { const f = comando.indexOf('\n', i); i = f < 0 ? comando.length : f - 1 }
    else if (c === '"') {
      for (i++; i < comando.length && comando[i] !== '"'; i++) {
        if (comando[i] === '\\') i++
        else if (comando[i] === '$' && comando[i + 1] === '(') i = finSustitucion(comando, i)
      }
    } else if (c === '\\') i++
    else if (c === '$' && comando[i + 1] === '(') i = finSustitucion(comando, i)
    else if (c === '(') hondo++
    else if (c === ')') { if (--hondo === 0) return i }
    else if (c === '\n') { if (heredocs.length) { i = saltarHeredocs(comando, i, heredocs); heredocs = [] } }
    else if (c === '<' && comando[i + 1] === '<') {
      if (comando[i + 2] === '<') { i += 2; continue }
      const largo = comando[i + 2] === '-' ? 3 : 2
      const fin = delimitador(comando, i + largo)
      if (fin) heredocs.push({ fin, tabs: largo === 3 })
      i += largo - 1
    }
  }
  return comando.length
}

// Trozos de un comando de shell: parte en `&&`, `||`, `;`, `|`, `&` y saltos de línea, quita comillas y salta el cuerpo
// de los heredoc. Sin expansiones: no es un parser de shell completo, solo lo que hace falta para ver `ollama run` y `curl`.
function trocear(comando: string): Palabra[][] {
  const trozos: Palabra[][] = []
  let pal: Palabra[] = []
  let cur = ''
  let hay = false
  let citada = false
  let heredocs: { fin: string; tabs: boolean }[] = []
  // En «((…))» y en un comentario, «<<» no abre un heredoc.
  let finArit = -1
  let comentario = false
  const cita = () => { if (!cur) citada = true; hay = true }
  const cierraPal = () => { if (hay) pal.push({ texto: cur, citada }); cur = ''; hay = false; citada = false }
  const cierraTrozo = () => { cierraPal(); if (pal.length) trozos.push(pal); pal = [] }
  for (let i = 0; i < comando.length; i++) {
    const c = comando[i]
    if (c === "'") {
      cita()
      const f = comando.indexOf("'", i + 1)
      cur += comando.slice(i + 1, f < 0 ? undefined : f)
      i = f < 0 ? comando.length : f
    } else if (c === '"') {
      cita()
      for (i++; i < comando.length && comando[i] !== '"'; i++) {
        if (comando[i] === '$' && comando[i + 1] === '(') {
          const f = finSustitucion(comando, i)
          cur += comando.slice(i, f + 1)
          i = f
          continue
        }
        if (comando[i] === '\\' && '"\\$`'.includes(comando[i + 1] ?? '')) i++
        cur += comando[i]
      }
    } else if (c === '\\') {
      if (comando[i + 1] === '\n') { hay = true; i++ }
      else { cita(); cur += comando[i + 1] ?? ''; i++ }
    } else if (c === ' ' || c === '\t') cierraPal()
    else if (c === '\n') {
      cierraTrozo()
      comentario = false
      if (heredocs.length) { i = saltarHeredocs(comando, i, heredocs); heredocs = [] }
    } else if (c === ';' || c === '|' || c === '&') cierraTrozo()
    else if (c === '<' && comando[i + 1] === '<') {
      const largo = comando[i + 2] === '<' ? 3 : comando[i + 2] === '-' ? 3 : 2
      if (comando[i + 2] !== '<' && i > finArit && !comentario) {
        const fin = delimitador(comando, i + largo)
        if (fin) heredocs.push({ fin, tabs: largo === 3 })
      }
      cur += comando.slice(i, i + largo)
      hay = true
      i += largo - 1
    } else {
      if (c === '#' && !hay) comentario = true
      if (c === '(' && comando[i + 1] === '(' && !comentario) finArit = Math.max(finArit, finAritmetica(comando, i))
      cur += c; hay = true
    }
  }
  cierraTrozo()
  return trozos
}

export function palabrasDe(comando: string): string[][] {
  return trocear(comando).map(t => t.map(p => p.texto))
}

// Envoltorios que `usoIA` salta. `cortas` (por letra) y `largas`: sus opciones cuyo valor puede ir en la palabra
// siguiente; `args`: los argumentos propios antes de la orden; `noEjecuta`: opciones con las que no la ejecuta;
// `trocea`: la opción larga (con su corta `-S`) cuyo valor se parte en palabras que siguen la orden (`env -S`).
// Fuente: `--help` de GNU coreutils 9.11 (timeout, env, nice) y de sudo 1.9.17p2, mirado el 2026-12-05.
type Envoltorio = { cortas: string; largas: string[]; args?: number; noEjecuta?: string[]; trocea?: string }
const AYUDA = ['--help', '--version']
const ENVOLTORIOS = new Map<string, Envoltorio>([
  ['timeout', { cortas: 'ks', largas: ['--kill-after', '--signal'], args: 1, noEjecuta: AYUDA }],
  ['env', { cortas: 'uCa', largas: ['--unset', '--chdir', '--argv0'], noEjecuta: AYUDA, trocea: '--split-string' }],
  ['nice', { cortas: 'n', largas: ['--adjustment'], noEjecuta: AYUDA }],
  ['sudo', { cortas: 'CDghprRtTUu', largas: ['--close-from', '--chdir', '--group', '--host', '--prompt', '--role', '--type',
    '--chroot', '--command-timeout', '--other-user', '--user'],
  noEjecuta: ['-e', '-l', '-V', '-K', '-v', '--edit', '--list', '--validate', '--remove-timestamp', ...AYUDA] }],
])
const SIN_OPCIONES = ['time', 'nohup', 'exec', 'command']

// Dónde empieza la orden de verdad en `p`: tras las asignaciones y los envoltorios con sus opciones. -1 si no ejecuta nada.
// Cambia `p`: el valor de `env -S` queda partido en sus palabras.
function inicioOrden(p: string[]): number {
  let i = 0
  while (i < p.length) {
    const w = p[i] ?? ''
    if (/^\w+=/.test(w) || SIN_OPCIONES.includes(w)) { i++; continue }
    const env = ENVOLTORIOS.get(w.split('/').pop() ?? '')
    if (!env) break
    for (i++; (p[i] ?? '').startsWith('-'); i++) {
      const o = p[i] ?? ''
      if (o === '--') { i++; break }
      if (env.noEjecuta?.includes(o)) return -1
      if (env.trocea) {
        // «-S v», «-Sv», «--split-string v» o «--split-string=v»: el valor se parte y sus palabras van en su sitio.
        const v = o === '-S' || o === env.trocea ? p[i + 1] : o.startsWith(env.trocea + '=') ? o.slice(env.trocea.length + 1)
          : o.startsWith('-S') ? o.slice(2) : undefined
        if (v !== undefined) {
          p.splice(i, o === '-S' || o === env.trocea ? 2 : 1, ...v.split(/\s+/).filter(Boolean))
          i--
          continue
        }
      }
      if (o.startsWith('--')) { if (env.largas.includes(o)) i++; continue }
      for (let k = 1; k < o.length; k++) {
        if (env.noEjecuta?.includes('-' + o[k])) return -1
        // El valor va pegado («-uX») o, si la letra es la última, en la palabra siguiente.
        if (env.cortas.includes(o[k] ?? '')) { if (k === o.length - 1) i++; break }
      }
    }
    i += env.args ?? 0
  }
  return i
}

// Opciones de `ollama run` cuyo valor es la palabra siguiente. `--think` no: su valor es opcional («--think=…»).
const CON_VALOR_OLLAMA = new Set(['--keepalive', '--format', '--dimensions'])
// Hosts de esta máquina: solo a ellos (y al de OLLAMA_HOST) cuenta un `curl`.
const LOCALES = ['localhost', '127.0.0.1', '::1', '[::1]', '[::]', '0.0.0.0']
// Opciones de curl cuyo valor es la palabra siguiente (no es la URL).
const CON_VALOR_CURL = new Set(['-x', '--proxy', '-u', '--user', '-o', '--output', '-H', '--header', '-e', '--referer', '-A',
  '--user-agent', '-X', '--request', '-b', '--cookie', '-c', '--cookie-jar', '-w', '--write-out', '-m', '--max-time',
  '--connect-timeout', '-T', '--upload-file', '-F', '--form', '-K', '--config', '--resolve', '--cacert', '--cert', '--key'])
const DATOS_CURL = new Set(['-d', '--data', '--data-raw', '--data-binary', '--data-ascii', '--json'])

// El prompt de un cuerpo JSON de la API: `prompt`, o el último `content` de `messages` (texto o partes con `text`).
function promptDeJson(j: any): string | null {
  if (typeof j?.prompt === 'string') return j.prompt
  if (Array.isArray(j?.messages)) {
    for (let i = j.messages.length - 1; i >= 0; i--) {
      const c = j.messages[i]?.content
      if (typeof c === 'string') return c
      if (Array.isArray(c)) {
        const x = c.map((p: any) => typeof p === 'string' ? p : typeof p?.text === 'string' ? p.text : '').join(' ').trim()
        if (x) return x
      }
    }
  }
  return null
}

// Reconoce, en un comando Bash, `ollama run|generate <modelo> [prompt]` y `curl` a un puerto de servidor de IA con un
// cuerpo `-d`/`--data…`/`--json` en JSON. `ollama` es la URL y el puerto de OLLAMA_HOST; el `curl` solo cuenta a esta máquina o a ese host. Otra cosa (`echo ollama run`, otro puerto): null.
export function usoIA(comando: string, ollama: { url: string; puerto: number } = { url: 'http://127.0.0.1:11434', puerto: 11434 }): UsoIA | null {
  for (const bruto of trocear(comando)) {
    // Fuera las redirecciones («< f», «>f», «2>&1»): no son argumentos.
    const p: string[] = []
    for (let k = 0; k < bruto.length; k++) {
      const { texto = '', citada = false } = bruto[k] ?? {}
      const m = citada ? null : /^\d*[<>]+-?(.*)$/.exec(texto)
      if (!m) p.push(texto)
      else if (m[1] === '') k++
    }
    const i = inicioOrden(p)
    if (i < 0) continue
    const cmd = (p[i] ?? '').split('/').pop()
    const resto = p.slice(i + 1)
    if (cmd === 'ollama' && (resto[0] === 'run' || resto[0] === 'generate')) {
      const pos: string[] = []
      for (let k = 1; k < resto.length; k++) {
        const w = resto[k] ?? ''
        if (w === '--') { pos.push(...resto.slice(k + 1)); break }
        if (w.startsWith('-')) { if (CON_VALOR_OLLAMA.has(w)) k++; continue }
        pos.push(w)
      }
      if (pos.length === 0) continue
      return { servidor: 'ollama', modelo: pos[0] ?? '', prompt: pos.length > 1 ? pos.slice(1).join(' ') : null }
    }
    if (cmd === 'curl') {
      let url: { host: string; puerto: number } | null = null
      let cuerpo: string | null = null
      const dirOllama = /^https?:\/\/(\[[^\]]*\]|[^\/:]+):\d+$/.exec(ollama.url)?.[1] ?? '127.0.0.1'
      for (let k = 0; k < resto.length; k++) {
        const a = resto[k] ?? ''
        if (DATOS_CURL.has(a)) cuerpo = resto[++k] ?? null
        else if (/^--(data|data-raw|data-binary|data-ascii|json)=/.test(a)) cuerpo = a.slice(a.indexOf('=') + 1)
        else if (/^-d./.test(a)) cuerpo = a.slice(2)
        else if (a === '--url' || !a.startsWith('-')) {
          const u = /^(?:\w+:\/\/)?(\[[^\]]*\]|[^\/:\s]+):(\d+)(?:[\/?]|$)/.exec(a === '--url' ? (resto[++k] ?? '') : a)
          if (u) url = { host: (u[1] ?? '').toLowerCase(), puerto: Number(u[2] ?? 0) }
        } else if (CON_VALOR_CURL.has(a)) k++
      }
      if (!url) continue
      const puerto = url.puerto
      const local = LOCALES.includes(url.host)
      const servidor: ServidorIA | null = puerto === ollama.puerto && (local || url.host === dirOllama.toLowerCase()) ? 'ollama'
        : !local ? null : puerto === 8080 ? 'llama.cpp' : puerto === 1234 ? 'lm studio' : null
      if (!servidor) continue
      let j: any = null
      try { j = cuerpo === null ? null : JSON.parse(cuerpo) } catch { /* cuerpo que no es JSON */ }
      const modelo = typeof j?.model === 'string' && j.model ? j.model : null
      return { servidor, modelo, prompt: promptDeJson(j) }
    }
  }
  return null
}

// La misma clave para el modelo de la acción y el del sondeo: Ollama llama «x» a «x:latest».
const claveIA = (servidor: ServidorIA, modelo: string) =>
  servidor + '/' + (servidor === 'ollama' && !modelo.includes(':') ? modelo + ':latest' : modelo)

const accionesIA = atom({ plugin: 'gvterm', key: 'accionesIA' } as const, [], { shape: 'accionesIA-1' })

async function anotarAccion($: EngineInterface, cambio: (l: AccionIA[]) => AccionIA[]): Promise<void> {
  try { await update($, accionesIA, cambio) } catch { /* sin estado */ }
}

// Al empezar una llamada Bash: si usa un modelo conocido, se apunta como acción en curso. Devuelve su inicio y clave.
async function empezarAccion($: EngineInterface, e: Record<string, any>): Promise<{ clave: string; inicio: number } | null> {
  if (e.tool !== 'Bash' || typeof e.command !== 'string') return null
  let url = 'http://127.0.0.1:11434'
  try { url = hostOllama(await $.env.get('OLLAMA_HOST')) } catch { /* sin entorno */ }
  const uso = usoIA(e.command, { url, puerto: Number(/:(\d+)$/.exec(url)?.[1]) || 11434 })
  if (!uso) return null
  // llama-server sirve un solo modelo y ignora el «model» que mande el cliente: basta el puerto (Q-120).
  let modelo = uso.modelo
  if (uso.servidor === 'llama.cpp') {
    const unico = foto.ia.filter(m => m.servidor === 'llama.cpp')
    modelo = unico.length === 1 ? (unico[0]?.modelo ?? null) : null
  }
  if (modelo === null) return null
  const inicio = await $.clock.now()
  const agente = typeof e.agentId === 'string' && e.agentId ? e.agentId : undefined
  const clave = claveIA(uso.servidor, modelo)
  const accion: AccionIA = { servidor: uso.servidor, modelo, inicio, fin: null, agente,
    desc: primeraLinea(uso.prompt?.trim() || e.command) }
  vivasIA.add(clave + '@' + inicio)
  await anotarAccion($, l => [...l.filter(x => claveIA(x.servidor, x.modelo) !== clave), accion])
  return { clave, inicio }
}

// Al volver la llamada: en primer plano acaba; en segundo plano sigue mientras viva su fila del registro.
async function terminarAccion($: EngineInterface, a: { clave: string; inicio: number }, salida: any): Promise<void> {
  vivasIA.delete(a.clave + '@' + a.inicio)
  const ahora = await $.clock.now()
  const tarea = typeof salida?.backgroundTaskId === 'string' && salida.backgroundTaskId ? salida.backgroundTaskId : undefined
  await anotarAccion($, l => l.map(x => claveIA(x.servidor, x.modelo) === a.clave && x.inicio === a.inicio && x.fin === null
    ? (tarea ? { ...x, tarea } : { ...x, fin: ahora }) : x))
}

// Las llamadas en primer plano de esta instancia del mod; si se recarga a mitad, las que quedaron abiertas en $.state no
// tienen quién las cierre y se cierran al leerlas (las de segundo plano dependen de su fila del registro).
const vivasIA = new Set<string>()
// Cierra las acciones de primer plano abiertas que no son de ninguna llamada viva (`vivas`: clave@inicio).
export function cerrarHuerfanas(l: AccionIA[], vivas: ReadonlySet<string>, ahora: number): AccionIA[] {
  const huerfana = (x: AccionIA) => x.fin === null && !x.tarea && !vivas.has(claveIA(x.servidor, x.modelo) + '@' + x.inicio)
  return l.some(huerfana) ? l.map(x => huerfana(x) ? { ...x, fin: ahora } : x) : l
}

async function leerAcciones($: EngineInterface, ahora: number) {
  try { foto.acciones = await update($, accionesIA, l => cerrarHuerfanas(l, vivasIA, ahora)) } catch { /* sin estado */ }
}

const hora = (ms: number) => {
  const f = new Date(ms)
  return `${String(f.getHours()).padStart(2, '0')}:${String(f.getMinutes()).padStart(2, '0')}`
}
// La hora, con el día de la semana delante si faltan más de 24 h.
const horaConDia = (ms: number, ahora: number) => (ms - ahora > 86_400_000 ? `${t().dias[new Date(ms).getDay()]} ` : '') + hora(ms)

// T59: las columnas de un modelo en la Vista Máquina. La RAM es lo que no está en la VRAM; una parte a 0 no sale.
function memoriaIA(m: ModeloIA): string {
  const vram = m.sizeVram ?? null
  if (vram === null) return ''
  const ram = m.size == null ? 0 : m.size - vram
  return [vram > 0 ? 'VRAM ' + tamano(vram) : '', ram > 0 ? 'RAM ' + tamano(ram) : ''].filter(Boolean).join(' · ')
}

// La Memoria con poco ancho: «4.8+1.2 GiB»; con una sola parte, como la larga.
function memoriaCorta(m: ModeloIA): string {
  const partes = memoriaIA(m).split(' · ')
  if (partes.length < 2) return partes[0] ?? ''
  const [vram, ram] = partes.map(x => x.replace(/^V?RAM /, ''))
  const unidad = ram!.slice(ram!.indexOf(' '))
  return (vram!.endsWith(unidad) ? vram!.slice(0, -unidad.length) : vram) + '+' + ram
}

// «en 4 min» con menos de 1 h, la hora con más y «nunca» a más de un año (`keep_alive -1`).
export function descargaIA(expira: number | null | undefined, ahora: number): string {
  if (expira == null || expira <= ahora) return ''
  if (expira - ahora > 365 * 86_400_000) return t().nunca
  if (expira - ahora >= 3_600_000) return horaConDia(expira, ahora)
  return t().dentroDe(`${Math.min(59, Math.ceil((expira - ahora) / 60_000))} min`)
}

// La acción de la sesión sobre un modelo y si sigue: en segundo plano, mientras su fila del registro esté en marcha.
const accionDe = (m: ModeloIA, acciones: AccionIA[] | undefined) => {
  const clave = claveIA(m.servidor, m.modelo)
  return acciones?.find(x => claveIA(x.servidor, x.modelo) === clave)
}
const accionTrabaja = (a: AccionIA) => a.tarea ? foto.trabajos.some(x => x.id === a.tarea && x.estado === 'running') : a.fin === null

// Las filas de la tabla de los modelos: por servidor y modelo, en reposo y con lo demás vacío; con una acción de la
// sesión sobre el modelo, su descripción («↳ » si fue de un subagente), el tiempo desde ella y, mientras dure, «trabajando».
export function filasIA(
  modelos: ModeloIA[],
  ctx: {
    tipo: (s: ServidorIA) => string
    reposo: { icono: string; texto: string; color: string }
    acciones?: AccionIA[]
    trabaja?: (a: AccionIA) => boolean
    trabajando?: { icono: string; texto: string; color: string }
    ahora?: number
    duracion?: (ms: number) => string
    // T41: los modelos de Ollama sin turno de GPU y lo que dice su fila si no tiene acción.
    sinGpu?: string[]
    aviso?: string
    // T59: solo en la Vista Máquina. Da Memoria, Cargado y Descarga en las columnas de tokens, tiempo y coste, y el
    // tiempo desde la acción pasa a la descripción.
    columnas?: (m: ModeloIA) => { memoria: string; corta?: string; cargado: string; descarga: string }
  },
): Fila[] {
  const orden = (a: ModeloIA, b: ModeloIA) =>
    ORDEN_IA.indexOf(a.servidor) - ORDEN_IA.indexOf(b.servidor) || (a.modelo < b.modelo ? -1 : a.modelo > b.modelo ? 1 : 0)
  return [...modelos].sort(orden).map((m): Fila => {
    const a = accionDe(m, ctx.acciones)
    const c = ctx.columnas?.(m)
    const fila: Fila = {
      id: 'ia' + m.servidor + '/' + m.modelo, desc: '', tipo: ctx.tipo(m.servidor), modelo: m.modelo, tokens: c?.memoria ?? '',
      estado: ctx.reposo, tiempo: c?.cargado ?? '', coste: c?.descarga ?? '', corta: c?.corta,
    }
    if (!a) {
      if (m.servidor === 'ollama' && ctx.sinGpu?.includes(m.modelo)) fila.desc = ctx.aviso ?? ''
      return fila
    }
    fila.desc = (a.agente ? '↳ ' : '') + a.desc
    if (ctx.ahora !== undefined && ctx.duracion) {
      const hace = ctx.duracion(ctx.ahora - a.inicio)
      if (c) fila.cola = ' · ' + hace
      else fila.tiempo = hace
    }
    if (ctx.trabaja?.(a) && ctx.trabajando) fila.estado = ctx.trabajando
    return fila
  })
}

// T59: cuántos modelos cargados trabajan ahora, con el mismo criterio que su fila de la tabla.
const modelosTrabajando = () => foto.ia.filter(m => {
  const a = accionDe(m, foto.acciones)
  return a !== undefined && accionTrabaja(a)
}).length

const vivaAg = (id: string) => foto.agentes.some(a => a.id === id && ACTIVOS.includes(estadoAgente(a)))
const vivaTr = (id: string) => foto.trabajos.some(x => x.id === id && (x.estado === 'running' || x.estado === 'scheduled') && !x.oculto)

const TIPO_IA = (s: ServidorIA) => {
  const T = t()
  return { ollama: T.tOllama, 'llama.cpp': T.tLlama, 'lm studio': T.tLmStudio }[s]
}

// `activas`: en Procesos, solo lo que está en marcha, en espera o programado (el bloque de la General en el Panel); si no hay
// nada así, lo terminado que aún se ve (30 s), para que un fallo no desaparezca de la General.
// `propia`: en la Vista Máquina, donde los modelos llevan Memoria, Cargado y Descarga.
// `deGeneral`: el bloque Ecosistema de la General, con solo la fila vigilada que está viva (no la `último`).
function filasTabla(amplia: boolean, v: Vista = 'general', activas = false, propia = false, deGeneral = false): Fila[] {
  if (activas && v === 'procesos') {
    const vivas = filasTabla(amplia, v).filter(f => f.id.startsWith('ag') ? vivaAg(f.id.slice(2)) : vivaTr(f.id.slice(2)))
    return vivas.length > 0 ? vivas : filasTabla(amplia, v)
  }
  const agentes = foto.agentes.map((a): Fila => {
    const ef = amplia ? esfuerzo(a.effort) : ''
    return { id: 'ag' + a.id, desc: a.description || a.label, tipo: a.type, estado: estado(estadoAgente(a)),
      modelo: nombreModelo(a.model) + (ef ? ' · ' + ef : ''), tokens: miles(a.tokenCount), tiempo: tiempoDe(a), coste: dolares(a.cost) }
  })
  const trabajos = foto.trabajos.map((x): Fila => ({
    id: 'tr' + x.id, desc: (x.agente ? '↳ ' : '') + x.desc, tipo: TIPO_TRABAJO(x), estado: estadoTrabajo(x),
    modelo: '', ...memoriaShell(x), tiempo: tiempoTrabajo(x), tiempoCorto: tiempoTrabajo(x, true), coste: '',
  }))
  const ia = filasIA(foto.ia, {
    tipo: TIPO_IA, reposo: estado('idle'), acciones: foto.acciones, trabajando: estado('running'), ahora: foto.ahora,
    // En la descripción, «2 min»; bajo el minuto, segundos (`falta` diría «0 min» o «ya»).
    duracion: propia ? ms => ms < 60_000 ? duracion(ms) : falta(ms) : duracion,
    columnas: propia ? m => ({
      memoria: memoriaIA(m), corta: memoriaCorta(m), cargado: m.cargado == null ? '' : hora(m.cargado), descarga: descargaIA(m.expira, foto.ahora),
    }) : undefined,
    trabaja: accionTrabaja,
    sinGpu: foto.grun.sinGpu, aviso: t().sinTurno,
  })
  const grun = foto.grun.filas.map((g, i): Fila => ({
    id: 'gr' + i, desc: g.desc, tipo: t().tGrun, modelo: g.recurso, tokens: '', coste: '',
    estado: estado(g.espera ? 'waiting' : 'running'), tiempo: g.desde === null ? '' : duracion(foto.ahora - g.desde),
  }))
  const cola = foto.cola.map((c, i): Fila => ({
    id: 'cq' + i, desc: c.desc, tipo: t().tCola, modelo: '', tokens: '', coste: '',
    estado: estado(c.espera ? 'waiting' : 'running'),
    tiempo: [c.paso, c.eta !== null && !c.espera ? '~' + duracion(c.eta * 1000) : ''].filter(Boolean).join(' '),
  }))
  const buzon = (foto.buzon?.items ?? []).map((b, i): Fila => ({
    id: 'bz' + i, desc: [b.titulo, b.de && '← ' + b.de].filter(Boolean).join(' '), tipo: esAvisoBuzon(b.canal) ? t().tAviso : t().tPeticion,
    modelo: b.corto, tokens: '', coste: '', estado: estado('idle'), tiempo: b.estado,
  }))
  const srv = filaServicio(foto.gimg, foto.ahora, deGeneral ? 'general' : v)
  const gimg = srv ? [srv] : []
  const vigilancia = filasVigilancia(foto.vigilancia, foto.ahora, deGeneral ? 'general' : v)
  // T57: cada Vista tiene sus filas; la General arma las suyas con bloquesGeneral.
  if (v === 'procesos') return [...agentes, ...trabajos]
  if (v === 'maquina') return ia
  if (v === 'ecosistema') return [...buzon, ...grun, ...cola, ...gimg, ...vigilancia]
  if (v === 'sesion') return []
  return [...agentes, ...trabajos, ...ia, ...buzon, ...grun, ...cola, ...gimg, ...vigilancia]
}

// Con el Buzón leído y vacío, una línea corta; sin leer, el texto de siempre.
const vacioEco = (T: { buzonVacio: string; vacioEcosistema: string }) => foto.buzon ? T.buzonVacio : T.vacioEcosistema

const CI = {
  ok: { icono: '✓', tono: 'verde' },
  fallo: { icono: '✗', tono: 'magenta' },
  marcha: { icono: '●', tono: 'celeste' },
  cola: { icono: '◌', tono: 'ambar' },
} as const

// ── T67: historial de muestras en disco ──────────────────────────────────────────────────

// Una muestra de la máquina y los procesos cada 30 s, una línea JSON por muestra, en un archivo por sesión fuera del repo:
// `${XDG_STATE_HOME:-$HOME/.local/state}/gvterm/muestras/<id>.jsonl`. Topes: 2 MiB por archivo y 50 MiB la carpeta.
export const PERIODO_MUESTRA = 30_000
export const TOPE_ARCHIVO_MUESTRAS = 2 * 1024 * 1024
export const TOPE_CARPETA_MUESTRAS = 50 * 1024 * 1024
export const TOPE_MUESTRAS_MEMORIA = 2000

export type Muestra = {
  v: 1
  t: number
  ram: { usada: number | null; total: number | null } | null
  swap: { usada: number | null; total: number | null } | null
  home: { pct: number | null; libre: number | null } | null
  tmp: { pct: number | null; libre: number | null } | null
  temp: { cpu: number | null; gpu: number | null }
  bat: { pct: number | null; carga: boolean | null } | null
  gpu: { vramUsada: number | null; vramTotal: number | null; uso: number | null } | null
  red: { bajada: number | null; subida: number | null } | null
  procs: { nombre: string | null; ram: number | null; cpu: number | null }[]
  ctx: number | null
}

export type EntradaMuestra = {
  t: number
  maquina: Maquina
  temp: { cpu: number | null; gpu: number | null }
  procesos: ProcesoSis[]
  ctx: number | null | undefined
}

const numM = (x: unknown): number | null => typeof x === 'number' && Number.isFinite(x) ? x : null
const parM = <A extends string, B extends string>(o: Record<A | B, unknown> | null | undefined, a: A, b: B) =>
  o ? { [a]: numM(o[a]), [b]: numM(o[b]) } as Record<A | B, number | null> : null

// La muestra de lo que hay ahora; lo que no se sabe (o no es un número finito) va como `null`.
export function muestraDe(e: EntradaMuestra): Muestra {
  const m = e.maquina
  const grandes = [...e.procesos].sort((a, b) => b.ram - a.ram).slice(0, 5)
  return {
    v: 1,
    t: numM(e.t) ?? 0,
    ram: parM(m.ram, 'usada', 'total'),
    swap: parM(m.swap, 'usada', 'total'),
    home: parM(m.home, 'pct', 'libre'),
    tmp: parM(m.tmp, 'pct', 'libre'),
    temp: { cpu: numM(e.temp.cpu), gpu: numM(e.temp.gpu) },
    bat: m.bateria ? { pct: numM(m.bateria.pct), carga: typeof m.bateria.carga === 'boolean' ? m.bateria.carga : null } : null,
    gpu: m.gpu ? { vramUsada: numM(m.gpu.vramUsada), vramTotal: numM(m.gpu.vramTotal), uso: numM(m.gpu.uso) } : null,
    red: m.red && !m.red.sin ? { bajada: numM(m.red.bajada), subida: numM(m.red.subida) } : null,
    procs: grandes.map(p => ({ nombre: typeof p.corto === 'string' ? p.corto : null, ram: numM(p.ram), cpu: numM(p.cpu) })),
    ctx: numM(e.ctx),
  }
}

// La línea JSON de una muestra, sin el salto de línea.
export const lineaMuestra = (m: Muestra): string => JSON.stringify(m)

const bytesM = (s: string) => new TextEncoder().encode(s).length

// Las líneas enteras de un archivo leído. Una última línea sin salto de línea (cortada al escribir) se descarta, y también la
// que no es un objeto JSON.
export function lineasDeArchivo(texto: string): string[] {
  const partes = texto.split('\n')
  partes.pop() // lo que sigue al último salto: vacío, o una línea cortada
  return partes.filter(l => {
    if (!l.startsWith('{')) return false
    try { return typeof JSON.parse(l) === 'object' } catch { return false }
  })
}

// Si las líneas pasan de `tope` bytes, se queda la mitad más reciente (de líneas enteras).
export function recortarLineas(lineas: string[], tope = TOPE_ARCHIVO_MUESTRAS): string[] {
  const total = lineas.reduce((s, l) => s + bytesM(l) + 1, 0)
  return total > tope ? lineas.slice(Math.floor(lineas.length / 2)) : lineas
}

// Las muestras entendidas de unas líneas: solo las de versión 1 (otra se deja en el archivo pero no se dibuja).
export function muestrasDeLineas(lineas: string[]): Muestra[] {
  const r: Muestra[] = []
  for (const l of lineas) {
    try {
      const o = JSON.parse(l)
      if (o && o.v === 1 && Number.isFinite(o.t)) r.push(o as Muestra)
    } catch { /* línea rota */ }
  }
  return r
}

// El archivo de la sesión; null si no hay dónde (sin transcript, sin HOME ni XDG absoluta). `XDG_STATE_HOME` solo cuenta si es absoluta.
export function rutaMuestras(home: string | null | undefined, xdg: string | null | undefined, transcriptPath: string | null | undefined): string | null {
  return rutaEstado(home, xdg, transcriptPath, 'muestras', '.jsonl')
}

// `<estado>/gvterm/<carpeta>/<id><ext>`, con `<id>` el nombre del transcript sin `.jsonl`.
function rutaEstado(home: string | null | undefined, xdg: string | null | undefined, transcriptPath: string | null | undefined, carpeta: string, ext: string): string | null {
  if (!transcriptPath) return null
  const nombre = transcriptPath.split(/[\\/]/).pop() ?? ''
  const id = nombre.replace(/\.jsonl$/, '')
  if (!id || id === '.' || id === '..') return null
  // Absoluta en Linux o macOS (`/…`) o en Windows (`C:\…`, `C:/…`).
  const abs = (x: string | null | undefined): x is string => !!x && /^(\/|[A-Za-z]:[\\/])/.test(x)
  const quita = (x: string) => x.replace(/[\\/]+$/, '')
  const base = abs(xdg) ? quita(xdg) : abs(home) ? `${quita(home)}/.local/state` : null
  return base ? `${base}/gvterm/${carpeta}/${id}${ext}` : null
}

// Qué archivos de otras sesiones se borran para que la carpeta baje de `tope`: los más viejos (por fecha de cambio) primero, y
// nunca el propio. Si el propio solo ya pasa del tope, no se borra nada (no serviría).
export function archivosABorrar(entradas: { name: string; kind: string; size: number; mtimeMs: number }[], propio: string, tope = TOPE_CARPETA_MUESTRAS): string[] {
  const archivos = entradas.filter(x => x.kind === 'file' && x.name.endsWith('.jsonl'))
  let total = archivos.reduce((s, x) => s + x.size, 0)
  if (total <= tope) return []
  if ((archivos.find(x => x.name === propio)?.size ?? 0) >= tope) return []
  const r: string[] = []
  for (const x of archivos.filter(x => x.name !== propio).sort((a, b) => a.mtimeMs - b.mtimeMs)) {
    if (total <= tope) break
    r.push(x.name)
    total -= x.size
  }
  return r
}

export type FsMuestras = {
  exists: (p: string) => Promise<boolean>
  stat: (p: string) => Promise<{ size: number }>
  read: (p: string, o: { offset: number; length: number }) => Promise<string>
  write: (p: string, d: string) => Promise<unknown>
  rename: (de: string, a: string) => Promise<void>
  list: (p: string) => Promise<{ name: string; kind: string; size: number; mtimeMs: number }[]>
  remove: (p: string) => Promise<unknown>
}
export type DepsMuestras = {
  ahora: () => Promise<number>
  transcriptPath: () => Promise<string | null | undefined>
  env: (n: string) => Promise<string | null | undefined>
  fs: FsMuestras
  lectura: () => Omit<EntradaMuestra, 't'>
}
export type EstadoMuestras = {
  mem: Muestra[]
  archivo: { ruta: string; lineas: string[]; escrituras: number } | null
  ultima: number
  guardando: boolean
}
export const nuevoEstadoMuestras = (): EstadoMuestras => ({ mem: [], archivo: null, ultima: -Infinity, guardando: false })

// Las muestras en memoria: las leídas del archivo al arrancar más las de esta carga (el trozo de las gráficas dibuja con ellas).
const estadoMuestras = nuevoEstadoMuestras()
export const muestrasEnMemoria = (): readonly Muestra[] => estadoMuestras.mem

// T67: gráficas pequeñas de la vista Máquina. Una línea de barras por serie, la muestra más reciente a la derecha.
export const BARRAS = '▁▂▃▄▅▆▇█'
export type SerieGrafica = 'ram' | 'temp' | 'red' | 'cpu' | 'ctx'

// Qué series salen: en el Panel, RAM, temperatura de CPU y red; a pantalla completa, también CPU y contexto.
export const seriesGrafica = (lleno: boolean): SerieGrafica[] => lleno ? ['ram', 'temp', 'red', 'cpu', 'ctx'] : ['ram', 'temp', 'red']

const sumaM = (...v: (number | null)[]): number | null => v.every(x => x === null) ? null : v.reduce<number>((a, x) => a + (x ?? 0), 0)

// El valor de una serie en una muestra; `null` si no se sabe (hueco).
export function valorSerie(m: Muestra, s: SerieGrafica): number | null {
  if (s === 'ram') return m.ram && m.ram.usada !== null && m.ram.total ? (m.ram.usada / m.ram.total) * 100 : null
  if (s === 'temp') return m.temp.cpu
  if (s === 'red') return m.red ? sumaM(m.red.bajada, m.red.subida) : null
  if (s === 'cpu') return m.procs.length > 0 ? sumaM(...m.procs.map(p => p.cpu)) : null
  return m.ctx
}

// Cuántas muestras caben: las celdas de `ancho` menos la etiqueta y el valor; al menos una.
export const muestrasQueCaben = (ancho: number, reservado: number): number => Math.max(1, Math.floor(ancho) - Math.max(0, Math.floor(reservado)))

// Valores a barras; `null` es un hueco (un espacio). Sin `tope`, a la escala del mínimo y el máximo de los propios valores
// (todos iguales, o uno solo: barra media). Con `tope`, escala fija de 0 a `tope` (RAM y CPU: un 74,9 y un 75,1 % no son una subida).
export function barrasDe(valores: readonly (number | null)[], tope?: number): string {
  const hay = valores.filter((v): v is number => v !== null && Number.isFinite(v))
  if (hay.length === 0) return valores.map(() => ' ').join('')
  const min = tope === undefined ? Math.min(...hay) : 0
  const max = tope === undefined ? Math.max(...hay) : tope
  return valores.map(v => {
    if (v === null || !Number.isFinite(v)) return ' '
    if (max === min) return BARRAS[3]
    return BARRAS[Math.max(0, Math.min(BARRAS.length - 1, Math.round(((v - min) / (max - min)) * (BARRAS.length - 1))))]
  }).join('')
}

export type FilaGrafica = { serie: SerieGrafica; barras: string; ultimo: number | null }

// Las filas de gráfica: solo las series con algún valor (sin filas vacías), con las últimas `n` muestras.
export function filasGrafica(muestras: readonly Muestra[], lleno: boolean, n: number): FilaGrafica[] {
  const filas: FilaGrafica[] = []
  for (const serie of seriesGrafica(lleno)) {
    const todos = muestras.map(m => valorSerie(m, serie))
    if (todos.every(v => v === null)) continue
    const v = todos.slice(-Math.max(1, n))
    // RAM (%) y CPU (suma de procesos, puede pasar de 100) a escala fija; red, temperatura y contexto, de mínimo a máximo.
    const tope = serie === 'ram' ? 100 : serie === 'cpu' ? Math.max(100, ...v.filter((x): x is number => x !== null)) : undefined
    filas.push({ serie, barras: barrasDe(v, tope), ultimo: v[v.length - 1] })
  }
  return filas
}

const ETIQ_GRAFICA = 9
// Cuántas filas añade la Máquina con las gráficas, contando la línea en blanco antes de cada una (también de la primera, que separa la VRAM de la gráfica de RAM): no dependen del ancho
// (siempre una barra como mínimo).
const altoGrafica = (lleno: boolean) => filasGrafica(muestrasEnMemoria(), lleno, 1).length * 2

// Guarda una muestra si toca. La guarda `guardando` se fija antes de cualquier `await` y solo la limpia quien la fijó: varios
// refrescos a la vez no duplican líneas ni escriben a la vez. Un fallo de disco nunca sube (el historial es de ayuda).
export async function guardarMuestraCon(d: DepsMuestras, st: EstadoMuestras): Promise<Muestra | null> {
  if (st.guardando) return null
  st.guardando = true
  let tomada: Muestra | null = null
  try {
    const ahora = await d.ahora()
    if (ahora - st.ultima < PERIODO_MUESTRA - 1000) return null
    const l = d.lectura()
    if (l.maquina.ram === null && l.temp.cpu === null && l.procesos.length === 0) return null // aún sin una primera lectura
    st.ultima = ahora
    const ruta = rutaMuestras((await d.env('HOME')) || (await d.env('USERPROFILE')), await d.env('XDG_STATE_HOME'), await d.transcriptPath())
    const m = muestraDe({ t: ahora, ...l })
    tomada = m
    // El archivo se lee al empezar y al cambiar de ruta. Si la lectura falla por algo que no es «no existe», no se escribe: el
    // siguiente intento vuelve a leer y no se pisa el historial con un archivo casi vacío.
    let a = st.archivo
    if (ruta && (!a || a.ruta !== ruta)) {
      try {
        const lineas = !(await d.fs.exists(ruta)) ? [] : lineasDeArchivo(await d.fs.read(ruta, { offset: Math.max(0, (await d.fs.stat(ruta)).size - 4 * 1024 * 1024), length: 4 * 1024 * 1024 }))
        if (a) st.mem = [] // otra sesión: no se mezclan las series
        a = st.archivo = { ruta, lineas, escrituras: 0 }
        st.mem = [...muestrasDeLineas(lineas), ...st.mem].slice(-TOPE_MUESTRAS_MEMORIA)
      } catch { /* sin leer: no se escribe */ }
    }
    st.mem = [...st.mem, m].slice(-TOPE_MUESTRAS_MEMORIA)
    if (!ruta || !a || a.ruta !== ruta) return m
    const lineas = recortarLineas([...a.lineas, lineaMuestra(m)])
    // Atómico: se escribe aparte y se renombra, para que un corte no deje el archivo cortado.
    await d.fs.write(`${ruta}.tmp`, lineas.join('\n') + '\n')
    await d.fs.rename(`${ruta}.tmp`, ruta)
    a.lineas = lineas
    // La carpeta se mira en la primera escritura y cada 20.
    if (a.escrituras++ % 20 === 0) {
      const i = Math.max(ruta.lastIndexOf('/'), ruta.lastIndexOf('\\'))
      for (const n of archivosABorrar(await d.fs.list(ruta.slice(0, i)), ruta.slice(i + 1))) {
        try { await d.fs.remove(`${ruta.slice(0, i)}/${n}`) } catch { /* ya no estaba */ }
      }
    }
  } catch { /* sin disco o sin permiso */ } finally {
    st.guardando = false
  }
  return tomada
}

const tomarMuestra = ($: EngineInterface) => guardarMuestraCon({
  ahora: () => $.clock.now(),
  transcriptPath: async () => (await $.session.info()).transcriptPath,
  env: async n => n === 'HOME' ? $.env.get('HOME') : n === 'USERPROFILE' ? $.env.get('USERPROFILE') : $.env.get('XDG_STATE_HOME'),
  fs: {
    exists: p => $.fs.exists(p),
    stat: p => $.fs.stat(p),
    read: (p, o) => $.fs.read(p, o),
    write: (p, t) => $.fs.write(p, t),
    rename: (de, a) => $.fs.rename(de, a),
    list: p => $.fs.list(p),
    remove: p => $.fs.remove(p),
  },
  lectura: () => ({ maquina: foto.maquina, temp: foto.temp, procesos: foto.procesos, ctx: foto.usage?.context.tokens }),
}, estadoMuestras)

// La muestra de cada 30 s y, con ella, el Resumen de sesión.
async function guardarMuestra($: EngineInterface) {
  const m = await tomarMuestra($)
  if (m) await guardarResumen($, m)
}

// ── T69: Resumen de sesión ──────────────────────────────────────────────────────────────

// Un JSON por sesión en `gvterm/resumenes/<id>.json`, con los picos de la Máquina, el contexto y el gasto por día.
// El formato lo fija `docs/resumen-de-sesion.md`.
export const DIAS_RESUMEN = 365
const RUTA_DMI = '/sys/class/dmi/id/product_name'

export type Resumen = {
  v: 1
  id: string
  maquina?: string
  inicio: number
  fin: number
  muestras: number
  ram?: { pico?: number; total?: number }
  swap?: { pico?: number; total?: number }
  vram?: { pico?: number; total?: number }
  temp?: { cpu?: { max: number; min85?: number }; gpu?: { max: number; min85?: number } }
  disco?: { home?: { minLibre: number }; tmp?: { minLibre: number } }
  bateria?: { min: number }
  contexto?: { pico: number }
  compactaciones?: number
  gasto?: Record<string, number>
  costeVisto?: number
}

export const rutaResumen = (home: string | null | undefined, xdg: string | null | undefined, transcriptPath: string | null | undefined): string | null =>
  rutaEstado(home, xdg, transcriptPath, 'resumenes', '.json')

// El día local (`AAAA-MM-DD`) de un instante. `desfase`: minutos de `getTimezoneOffset` (negativo al este de Greenwich).
export const diaLocal = (t: number, desfase = new Date(t).getTimezoneOffset()): string =>
  new Date(t - desfase * 60_000).toISOString().slice(0, 10)

// Lo leído de un resumen previo: `'ajeno'` si es de otra versión (no se pisa); null si está roto (se empieza de nuevo).
export function leerResumen(texto: string): Resumen | 'ajeno' | null {
  try {
    const o = JSON.parse(texto)
    if (!o || typeof o !== 'object' || o.v === undefined) return null
    return o.v === 1 ? o as Resumen : 'ajeno'
  } catch { return null }
}

export type EntradaResumen = {
  id: string
  ahora: number
  muestra: Muestra | null // null al cerrar la sesión: no cuenta como muestra
  coste: number | null | undefined
  ctx: number | null | undefined
  compactaciones: number
  maquina: string | null
  base?: number | null // coste desde el que contar un archivo sin `costeVisto` (rama abierta en este proceso)
}

const mayor = (a: unknown, b: unknown): number | null => { const x = numM(a), y = numM(b); return x === null ? y : y === null ? x : Math.max(x, y) }
const menor = (a: unknown, b: unknown): number | null => { const x = numM(a), y = numM(b); return x === null ? y : y === null ? x : Math.min(x, y) }
const redondo = (x: number) => Math.round(x * 1e6) / 1e6

// El resumen previo más lo de ahora. Lo que no se sabe no se escribe; los campos que no se conocen se conservan.
export function acumularResumen(previo: Resumen | null, e: EntradaResumen, dia: (t: number) => string = diaLocal): Resumen {
  const m = e.muestra
  const r: Resumen = {
    ...previo, v: 1, id: e.id,
    inicio: numM(previo?.inicio) ?? e.ahora,
    fin: e.ahora,
    muestras: (numM(previo?.muestras) ?? 0) + (m ? 1 : 0),
    compactaciones: Math.max(numM(previo?.compactaciones) ?? 0, e.compactaciones),
  }
  if (e.maquina) r.maquina = e.maquina

  // Uso y total de una memoria; sin ella (total 0: sin swap, sin VRAM) no hay campo.
  for (const [k, x] of [['ram', m?.ram && { usada: m.ram.usada, total: m.ram.total }], ['swap', m?.swap && { usada: m.swap.usada, total: m.swap.total }],
    ['vram', m?.gpu && { usada: m.gpu.vramUsada, total: m.gpu.vramTotal }]] as const) {
    if (!x || x.total === 0) continue
    const pico = mayor(r[k]?.pico, x.usada), total = x.total ?? numM(r[k]?.total)
    if (pico === null && total === null) continue
    r[k] = { ...(pico === null ? {} : { pico }), ...(total === null ? {} : { total }) }
  }
  for (const k of ['cpu', 'gpu'] as const) {
    const c = m?.temp[k] ?? null
    if (c === null) continue
    const antes = r.temp?.[k]
    const min85 = (numM(antes?.min85) ?? 0) + (c >= TEMP_AMBAR ? PERIODO_MUESTRA / 60_000 : 0)
    r.temp = { ...r.temp, [k]: { max: mayor(antes?.max, c)!, ...(min85 > 0 ? { min85 } : {}) } }
  }
  for (const k of ['home', 'tmp'] as const) {
    const libre = menor(r.disco?.[k]?.minLibre, m?.[k]?.libre)
    if (libre !== null) r.disco = { ...r.disco, [k]: { minLibre: libre } }
  }
  const bat = menor(r.bateria?.min, m?.bat?.pct)
  if (bat !== null) r.bateria = { min: bat }
  const ctx = mayor(r.contexto?.pico, e.ctx)
  if (ctx !== null) r.contexto = { pico: ctx }

  // Gasto por incrementos: si el coste acumulado baja, es un reinicio y se suma entero. Sin coste, no se toca.
  const coste = numM(e.coste)
  if (coste !== null && coste >= 0) {
    const visto = numM(r.costeVisto) ?? numM(e.base) ?? 0
    const sube = redondo(coste >= visto ? coste - visto : coste)
    if (sube > 0) {
      const d = dia(e.ahora)
      r.gasto = { ...r.gasto, [d]: redondo((numM(r.gasto?.[d]) ?? 0) + sube) }
    }
    r.costeVisto = coste
  }
  return r
}

// Los resúmenes sin cambios desde hace más de 365 días; nunca el propio.
export function resumenesABorrar(entradas: { name: string; kind: string; mtimeMs: number }[], propio: string, ahora: number): string[] {
  return entradas.filter(x => x.kind === 'file' && x.name.endsWith('.json') && x.name !== propio && ahora - x.mtimeMs > DIAS_RESUMEN * 86_400_000).map(x => x.name)
}

export type DepsResumen = {
  ahora: () => Promise<number>
  transcriptPath: () => Promise<string | null | undefined>
  env: (n: string) => Promise<string | null | undefined>
  uso: () => Promise<{ coste: number | null | undefined; ctx: number | null | undefined }>
  compactaciones: () => number
  fs: Pick<FsMuestras, 'exists' | 'write' | 'rename' | 'list' | 'remove'> & { read: (p: string) => Promise<string> }
}
export type EstadoResumen = {
  cola: Promise<void>
  actual: { ruta: string; resumen: Resumen } | null
  maquina: string | null
  podado: boolean
  base: number | null
}
export const nuevoEstadoResumen = (): EstadoResumen => ({ cola: Promise.resolve(), actual: null, maquina: null, podado: false, base: null })

const estadoResumen = nuevoEstadoResumen()

// Escribe el resumen con una muestra (o sin ella, al cerrar). Las llamadas solapadas van en fila: ninguna se pierde ni
// comparte el temporal con otra. Un fallo de disco nunca sube.
export function guardarResumenCon(d: DepsResumen, st: EstadoResumen, muestra: Muestra | null): Promise<void> {
  st.cola = st.cola.then(() => escribirResumen(d, st, muestra)).catch(() => {})
  return st.cola
}

async function escribirResumen(d: DepsResumen, st: EstadoResumen, muestra: Muestra | null): Promise<void> {
  const ahora = await d.ahora()
  const transcript = await d.transcriptPath()
  const ruta = rutaResumen((await d.env('HOME')) || (await d.env('USERPROFILE')), await d.env('XDG_STATE_HOME'), transcript)
  if (!ruta) return
  // Otra sesión (`/clear`, `/resume`) o recién cargado: se parte de su archivo, sin nada de la anterior. Si existe y no
  // se puede leer, `read` lanza y no se escribe.
  let previo = st.actual?.ruta === ruta ? st.actual.resumen : null
  if (!previo && await d.fs.exists(ruta)) {
    const leido = leerResumen(await d.fs.read(ruta))
    if (leido === 'ajeno') return
    previo = leido
  }
  let uso: Awaited<ReturnType<DepsResumen['uso']>> = { coste: null, ctx: null }
  try { uso = await d.uso() } catch { /* sin cifras */ }
  // Si la sesión cambió mientras se leía, las cifras pueden ser de la otra: no se apuntan.
  if (await d.transcriptPath() !== transcript) return
  if (!previo && !muestra && !(numM(uso.coste) ?? 0)) return
  if (!st.maquina) {
    try { st.maquina = (await d.fs.read(RUTA_DMI)).trimEnd() || null } catch { /* sin DMI */ }
  }
  const i = Math.max(ruta.lastIndexOf('/'), ruta.lastIndexOf('\\'))
  const carpeta = ruta.slice(0, i), propio = ruta.slice(i + 1)
  const resumen = acumularResumen(previo, { id: propio.slice(0, -'.json'.length), ahora, muestra, ...uso, compactaciones: d.compactaciones(), maquina: st.maquina, base: st.base })
  st.actual = { ruta, resumen } // aunque falle la escritura: la siguiente lo lleva entero
  await d.fs.write(`${ruta}.tmp`, JSON.stringify(resumen) + '\n')
  await d.fs.rename(`${ruta}.tmp`, ruta)
  if (st.podado) return
  st.podado = true
  for (const n of resumenesABorrar(await d.fs.list(carpeta), propio, ahora)) {
    try { await d.fs.remove(`${carpeta}/${n}`) } catch { /* ya no estaba */ }
  }
}

async function guardarResumen($: EngineInterface, muestra: Muestra | null) {
  const antes = estadoResumen.actual
  await escribirResumenDe($, muestra)
  // T91: al cambiar de sesión, el gasto de la saliente pasa a lo leído para «Hoy»; la siguiente relectura lee su archivo.
  if (antes && estadoResumen.actual?.ruta !== antes.ruta) {
    estadoHoy.archivos.set(antes.ruta.split(/[\\/]/).pop()!, { mtimeMs: -1, valido: true, gasto: antes.resumen.gasto })
  }
}

const escribirResumenDe = ($: EngineInterface, muestra: Muestra | null) => guardarResumenCon({
  ahora: () => $.clock.now(),
  transcriptPath: async () => (await $.session.info()).transcriptPath,
  env: async n => n === 'HOME' ? $.env.get('HOME') : n === 'USERPROFILE' ? $.env.get('USERPROFILE') : $.env.get('XDG_STATE_HOME'),
  uso: async () => {
    const u = await $.session.usage()
    return { coste: u.cost?.usd, ctx: u.context.tokens }
  },
  compactaciones: () => compactaciones,
  fs: {
    exists: p => $.fs.exists(p),
    read: p => $.fs.read(p),
    write: (p, t) => $.fs.write(p, t),
    rename: (de, a) => $.fs.rename(de, a),
    list: p => $.fs.list(p),
    remove: p => $.fs.remove(p),
  },
}, estadoResumen, muestra)

// ── T69: fila Hoy de la columna USO ─────────────────────────────────────────────────────

// El gasto de hoy (día local) de todos los resúmenes y la media de los 7 últimos días anteriores con gasto (Q-288).
export const DIAS_MEDIA = 7
const MINIMO_MEDIA = 3
const FACTOR_AMBAR_HOY = 1.5
const PERIODO_RELECTURA = 60_000

export type GastoHoy = { hoy: number; media: number | null; ambar: boolean }

// Cada entrada es el `gasto` de un resumen, tal cual está en el archivo: solo cuentan los números mayores que 0.
export function gastoHoy(gastos: unknown[], hoy: string): GastoHoy {
  const dias = new Map<string, number>()
  for (const g of gastos) {
    if (!g || typeof g !== 'object') continue
    for (const [d, x] of Object.entries(g)) {
      const usd = numM(x)
      if (usd !== null && usd > 0 && /^\d{4}-\d{2}-\d{2}$/.test(d)) dias.set(d, (dias.get(d) ?? 0) + usd)
    }
  }
  const previos = [...dias.keys()].filter(d => d < hoy).sort().slice(-DIAS_MEDIA)
  const media = previos.length < MINIMO_MEDIA ? null : previos.reduce((n, d) => n + dias.get(d)!, 0) / previos.length
  const total = dias.get(hoy) ?? 0
  return { hoy: total, media, ambar: media !== null && total > FACTOR_AMBAR_HOY * media }
}

export function textoHoy(g: GastoHoy, lang: Idioma): string {
  const T = TXT[lang]
  return `${T.gastoHoy} $${g.hoy.toFixed(2)}${g.media === null ? '' : ` · ${T.gastoMedia} $${g.media.toFixed(2)}`}`
}

// Lo leído de cada archivo de la carpeta; `valido` false: roto o de otra versión.
export type EstadoHoy = { archivos: Map<string, { mtimeMs: number; valido: boolean; gasto: unknown }>; leyendo: boolean }
export const nuevoEstadoHoy = (): EstadoHoy => ({ archivos: new Map(), leyendo: false })
const estadoHoy = nuevoEstadoHoy()

export type DepsHoy = {
  env: (n: string) => Promise<string | null | undefined>
  fs: Pick<FsMuestras, 'exists' | 'list'> & { read: (p: string) => Promise<string> }
}

// Relee los resúmenes con fecha de cambio nueva y olvida los que ya no están. Devuelve si algo cambió. Con otra lectura
// en curso no hace nada, y un fallo de disco nunca sube: se queda lo último leído.
export async function releerResumenesCon(d: DepsHoy, st: EstadoHoy): Promise<boolean> {
  if (st.leyendo) return false
  st.leyendo = true
  try {
    const ruta = rutaResumen((await d.env('HOME')) || (await d.env('USERPROFILE')), await d.env('XDG_STATE_HOME'), 'x.jsonl')
    if (!ruta) return false
    const carpeta = ruta.slice(0, ruta.lastIndexOf('/'))
    const lista = await d.fs.exists(carpeta) ? await d.fs.list(carpeta) : []
    const nuevos: EstadoHoy['archivos'] = new Map()
    let cambio = false
    for (const x of lista) {
      if (x.kind !== 'file' || !x.name.endsWith('.json')) continue
      const antes = st.archivos.get(x.name)
      if (antes?.mtimeMs === x.mtimeMs) { nuevos.set(x.name, antes); continue }
      try {
        const r = leerResumen(await d.fs.read(`${carpeta}/${x.name}`))
        const valido = r !== null && r !== 'ajeno'
        nuevos.set(x.name, { mtimeMs: x.mtimeMs, valido, gasto: valido ? r.gasto : undefined })
        cambio = true
      } catch { if (antes) nuevos.set(x.name, antes) /* se reintenta en la siguiente */ }
    }
    if ([...st.archivos.keys()].some(n => !nuevos.has(n))) cambio = true
    st.archivos = nuevos
    return cambio
  } catch {
    return false
  } finally {
    st.leyendo = false
  }
}

// La fila de ahora: lo leído de disco, con la sesión propia tomada de memoria (su archivo no cuenta). Sin ningún
// resumen, null: no hay fila.
export function filaHoy(st: EstadoHoy, actual: EstadoResumen['actual'], ahora: number, dia: (t: number) => string = diaLocal): GastoHoy | null {
  const propio = actual?.ruta.split(/[\\/]/).pop()
  const gastos = [...st.archivos].filter(([n, x]) => n !== propio && x.valido).map(([, x]) => x.gasto)
  if (actual) gastos.push(actual.resumen.gasto)
  return gastos.length === 0 ? null : gastoHoy(gastos, dia(ahora))
}

const hoyAhora = () => filaHoy(estadoHoy, estadoResumen.actual, foto.ahora)

async function releerResumenes($: EngineInterface) {
  const cambio = await releerResumenesCon({
    env: async n => n === 'HOME' ? $.env.get('HOME') : n === 'USERPROFILE' ? $.env.get('USERPROFILE') : $.env.get('XDG_STATE_HOME'),
    fs: { exists: p => $.fs.exists(p), list: p => $.fs.list(p), read: p => $.fs.read(p) },
  }, estadoHoy)
  if (!cambio) return
  $.ui.invalidate('ui.render')
  await ajustarPanel($) // T91: la fila Hoy que aparece cuenta en las filas pedidas
}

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
  const [temp] = await Promise.all([refrescarTemp($), refrescarMaquina($), refrescarProcesos($), refrescarCheck($)])
  void guardarMuestra($)
  foto.ahora = await $.clock.now()
  const reg = await limpiarRegistro($, foto.ahora)
  foto.trabajos = reg.tabla
  for (const id of [...picos.keys()]) if (!foto.trabajos.some(x => x.id === id)) picos.delete(id)
  refrescarIA($, foto.ahora)
  refrescarGrun($, foto.ahora)
  refrescarBuzon($, foto.ahora)
  refrescarGimg($, foto.ahora)
  refrescarVigilancia($, foto.ahora)
  await leerAcciones($, foto.ahora)
  for (const x of reg.recien) {
    // Q-88: avisan shells, monitores y workflows; ni las programadas ni lo desconocido.
    if (x.tipo === 'programada' || x.tipo === 'desconocido') continue
    const e = estadoTrabajo(x)
    try {
      const pico = x.tipo === 'shell' ? picos.get(x.id) : undefined
      $.ui.toast(`${e.icono} ${x.desc} · ${e.texto} (${tiempoTrabajo(x)}${pico === undefined ? '' : ` · ${t().pico} ${tamano(pico)}`})`,
        { timeoutMs: x.estado === 'completed' || x.estado === 'ended' ? AVISO_BIEN_MS : AVISO_MAL_MS })
    } catch { /* sin avisos */ }
  }
  for (const a of recien) {
    const e = estado(estadoAgente(a))
    try {
      $.ui.toast(`${e.icono} ${a.description || a.label} · ${e.texto} (${tiempoDe(a)}, ${dolares(a.cost)})`,
        { timeoutMs: estadoAgente(a) === 'completed' ? AVISO_BIEN_MS : AVISO_MAL_MS })
    } catch { /* sin avisos */ }
  }
  // Lo que acaba de terminar se quita a los RESTO_MS justos, sin esperar al siguiente reloj de 10 s.
  if (recien.length > 0 || reg.recien.length > 0) $.clock.after(RESTO_MS + 100, () => { void refrescar($).catch(() => {}) })
  const u = foto.usage
  const nueva = JSON.stringify([
    idioma,
    foto.proyecto, foto.rama, foto.modelo, foto.tarea, foto.sinCommit, foto.sinSubir, foto.atrasado, foto.sinRemota, foto.tope,
    Math.round(foto.temp.cpu ?? 0), Math.round(foto.temp.gpu ?? 0), filasMaquina().map(f => f.texto), estadoMuestras.mem.at(-1)?.t,
    vista === 'procesos' ? [foto.procesos.slice(0, TOPE_PROCESOS).map(p => [p.pid, Math.round(p.ram / 1048576), Math.round(p.cpu ?? -1), Math.floor(p.tiempo / 60_000)]), foto.procesos.length] : null,
    u?.context.percent, u?.context.tokens, u?.cost?.usd.toFixed(2),
    vista === 'sesion' ? hoyAhora() : null,
    u?.rateLimits.map(r => [r.kind, r.percentUsed, r.resetsAt]),
    u?.promptCache?.expiresAt ? Math.round((u.promptCache.expiresAt - foto.ahora) / 60000) : null,
    foto.agentes.map(a => [a.id, estadoAgente(a), a.model, a.effort, Math.round(a.tokenCount / 1000), a.cost?.usd.toFixed(2),
      Math.floor((foto.ahora - a.startTime) / 10_000)]),
    foto.trabajos.map(x => [x.id, x.estado, x.desc, x.fin, x.repite, x.salta && Math.floor(Math.max(0, x.salta - foto.ahora) / 60000),
      Math.floor((foto.ahora - x.inicio) / 10_000), memoriaShell(x).tokens]),
    foto.check && textoCheck(foto.check, false),
    foto.ia,
    foto.acciones.map(a => [a.servidor, a.modelo, a.desc, a.agente, a.inicio, a.fin, a.tarea]),
    foto.grun, foto.cola, foto.buzon?.items.map(b => [b.corto, b.canal, b.de, b.titulo, b.estado]) ?? null,
    foto.gimg && [foto.gimg.orden, foto.gimg.enMarcha, foto.gimg.puerto, foto.gimg.desde && Math.floor(foto.ahora / 60000)],
    filasVigilancia(foto.vigilancia, foto.ahora, 'ecosistema').map(f => [f.desc, f.cola, f.estado.texto]),
    foto.ia.length > 0 || foto.grun.filas.length > 0 || foto.cola.length > 0 ? Math.floor(foto.ahora / 10_000) : 0,
    foto.ci,
    Math.floor(foto.ahora / 60000),
  ])
  // Se espera después de redibujar: el aviso de RAM lee los procesos y no frena la pantalla.
  const avisando = avisar($, temp)
  if (nueva !== firma) {
    firma = nueva
    $.ui.invalidate('ui.render')
  }
  await avisando
  await ajustarPanel($)
}

// ── Espera (T11) ────────────────────────────────────────────────────────────────────────

export type DatosEspera = {
  status?: 'busy' | 'waiting' | 'idle'
  waitingFor?: string
  herramienta?: string
  limites: { kind: string; percentUsed: number; resetsAt?: string }[]
  marcaLimite: boolean
  trabajando: boolean
  segundoPlano: number
}
export type EsperaElegida = { texto: string; color: string }

// Elige la Espera de la Línea de estado y del mini: pide algo a la persona > límite > trabajando > 2.º plano > lista.
export function espera(d: DatosEspera, ahora: number): EsperaElegida {
  const T = t()
  if (d.status === 'waiting' && d.waitingFor && T.esperaPide[d.waitingFor]) {
    const texto = d.waitingFor === 'permission prompt' && d.herramienta ? T.esperaPermiso(d.herramienta) : T.esperaPide[d.waitingFor]
    return { texto, color: C.ambar }
  }
  const topados = d.limites.filter(l => {
    if (l.percentUsed < 100) return false
    const ms = l.resetsAt ? Date.parse(l.resetsAt) : NaN
    return !Number.isFinite(ms) || ms > ahora
  }).sort((a, b) => b.percentUsed - a.percentUsed)
  if (topados.length > 0) {
    const l = topados[0]
    const ms = l.resetsAt ? Date.parse(l.resetsAt) : NaN
    let cuando = ''
    if (Number.isFinite(ms)) {
      cuando = horaConDia(ms, ahora)
    }
    return { texto: T.esperaLimiteDe(ventana(l.kind)) + (cuando ? ` · ${cuando}` : ''), color: C.ambar }
  }
  if (d.marcaLimite) return { texto: T.esperaLimite, color: C.ambar }
  if (d.trabajando) return { texto: T.trabajando + (d.segundoPlano > 0 ? ` +${d.segundoPlano}` : ''), color: C.celeste }
  if (d.segundoPlano > 0) return { texto: T.esperaPlano(d.segundoPlano), color: C.celeste }
  return { texto: T.listo, color: C.verde }
}

// Lo que la sesión dijo con `session.state` y `classic.*`; la Espera se calcula al dibujar.
let sesion: { status?: 'busy' | 'waiting' | 'idle'; waitingFor?: string; herramienta?: string; herramientaDeAgente?: boolean; marcaLimite: boolean } = { marcaLimite: false }

function anotarEstado(s: { status: 'busy' | 'waiting' | 'idle'; waitingFor?: string } | undefined) {
  if (!s) return
  sesion.status = s.status
  sesion.waitingFor = s.status === 'waiting' ? s.waitingFor : undefined
  if (s.status !== 'waiting') { sesion.herramienta = undefined; sesion.herramientaDeAgente = undefined }
}

// Trabajo en segundo plano en marcha: subagentes activos, shells, monitores y workflows (las programadas no cuentan).
function nSegundoPlano(): number {
  const enMarcha = foto.trabajos.filter(x => x.estado === 'running' && !x.oculto && x.tipo !== 'programada').length
  return activos().length + enMarcha
}

function esperaAhora(trabajando: boolean): EsperaElegida {
  return espera({ ...sesion, limites: foto.usage?.rateLimits ?? [], trabajando, segundoPlano: nSegundoPlano() }, foto.ahora)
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
    const ritmo = r.resetsAt ? ritmoLimite(r.kind, r.percentUsed, Date.parse(r.resetsAt), foto.ahora) : null
    return { nombre: ventana(r.kind), pct: r.percentUsed, reinicio: Number.isFinite(ms) ? falta(ms) : '', ritmo: ritmo ? textoRitmo(ritmo, idioma) : '' }
  })
  const cache = u?.promptCache?.expiresAt
  return { u, ctx, ctxPct, limites, cache }
}

// ── Anchos de la tabla y trozos del mini (funciones puras, T21) ─────────────────────────

// Ancho en celdas de un texto: 2 para los caracteres anchos (CJK, emoji), 1 para el resto.
// Emojis de presentación ancha del plano básico (⌚, ⚡, ✅, ⭐…); los símbolos de la interfaz (✓ ✗ ● ◌ ◆ ⎇ ↻) miden 1.
const EMOJI_BMP = new Set([0x231a, 0x231b, 0x23e9, 0x23ea, 0x23eb, 0x23ec, 0x23f0, 0x23f3, 0x25fd, 0x25fe, 0x2614, 0x2615,
  0x267f, 0x2693, 0x26a1, 0x26aa, 0x26ab, 0x26bd, 0x26be, 0x26c4, 0x26c5, 0x26ce, 0x26d4, 0x26ea, 0x26f2, 0x26f3, 0x26f5,
  0x26fa, 0x26fd, 0x2705, 0x270a, 0x270b, 0x2728, 0x274c, 0x274e, 0x2753, 0x2754, 0x2755, 0x2757, 0x2795, 0x2796, 0x2797,
  0x27b0, 0x27bf, 0x2b1b, 0x2b1c, 0x2b50, 0x2b55])

// Celdas de un carácter en la terminal: 0 los que no ocupan (marcas combinadas, selectores de variante, unión de
// emojis), 2 los anchos (CJK, Hangul, formas de ancho completo y emojis), 1 el resto.
export function anchoCaracter(c: number): number {
  if ((c >= 0x0300 && c <= 0x036f) || (c >= 0x200b && c <= 0x200f) || (c >= 0xfe00 && c <= 0xfe0f)
    || (c >= 0xe0100 && c <= 0xe01ef)) return 0
  const ancho = (c >= 0x1100 && c <= 0x115f) || (c >= 0x2e80 && c <= 0xa4cf) || (c >= 0xac00 && c <= 0xd7a3)
    || (c >= 0xf900 && c <= 0xfaff) || (c >= 0xfe30 && c <= 0xfe6f) || (c >= 0xff00 && c <= 0xff60)
    || (c >= 0xffe0 && c <= 0xffe6) || (c >= 0x1f300 && c <= 0x1f64f) || (c >= 0x1f680 && c <= 0x1f6ff)
    || (c >= 0x1f900 && c <= 0x1f9ff) || (c >= 0x1fa70 && c <= 0x1faff) || (c >= 0x20000 && c <= 0x3fffd)
    || (c >= 0x1f7e0 && c <= 0x1f7ff) || c === 0x1f004 || c === 0x1f0cf || c === 0x1f18e || (c >= 0x1f191 && c <= 0x1f19a)
    || (c >= 0x1f200 && c <= 0x1f2ff)
    || EMOJI_BMP.has(c)
  return ancho ? 2 : 1
}

// Lo que se pega al carácter anterior sin ser otro grafema: marcas combinadas, selectores de variante, tono de piel,
// la tecla («1️⃣») y las etiquetas de bandera.
const pegado = (c: number) => (c >= 0x0300 && c <= 0x036f) || (c >= 0xfe00 && c <= 0xfe0f) || (c >= 0x1f3fb && c <= 0x1f3ff)
  || c === 0x20e3 || (c >= 0xe0020 && c <= 0xe007f) || (c >= 0xe0100 && c <= 0xe01ef)
const regional = (c: number) => c >= 0x1f1e6 && c <= 0x1f1ff

// Parte un texto en grafemas: un carácter con lo que se le pega, las uniones con ZWJ («👨‍👩‍👧») y las parejas de
// banderas. No se parte nunca un emoji.
export function grafemas(s: string): string[] {
  const out: string[] = []
  let unir = false
  for (const ch of s) {
    const c = ch.codePointAt(0) ?? 0
    const ultimo = out[out.length - 1]
    const previo = ultimo === undefined ? -1 : [...ultimo].slice(-1)[0]?.codePointAt(0) ?? -1
    const bandera = ultimo !== undefined && regional(c) && regional(previo) && [...ultimo].length === 1
    if (ultimo !== undefined && (unir || c === 0x200d || pegado(c) || bandera)) out[out.length - 1] = ultimo + ch
    else out.push(ch)
    unir = c === 0x200d
  }
  return out
}

// Celdas de un grafema: 2 los emojis compuestos (con U+FE0F, tono, tecla, ZWJ o bandera); si no, lo de su primer carácter.
export function anchoGrafema(g: string): number {
  const cs = [...g].map(ch => ch.codePointAt(0) ?? 0)
  if (cs.length > 1 && cs.some(c => c === 0xfe0f || c === 0x200d || c === 0x20e3 || (c >= 0x1f3fb && c <= 0x1f3ff) || regional(c))) return 2
  return anchoCaracter(cs[0] ?? 0)
}

export function anchoTexto(s: string): number {
  let n = 0
  for (const g of grafemas(s)) n += anchoGrafema(g)
  return n
}

// Corta un texto a `ancho` celdas con «…» al final, sin partir un grafema.
export function cortar(s: string, ancho: number): string {
  if (anchoTexto(s) <= ancho) return s
  if (ancho <= 0) return ''
  let out = ''
  let n = 0
  for (const g of grafemas(s)) {
    n += anchoGrafema(g)
    if (n > ancho - 1) break
    out += g
  }
  return out + '…'
}

// Las columnas de la tabla de segundo plano, en orden, y las que van alineadas a la derecha.
export const COLUMNAS = ['desc', 'tipo', 'modelo', 'tokens', 'estado', 'tiempo', 'coste'] as const
export type Columna = typeof COLUMNAS[number]
export type Celdas = Record<Columna, string>
export type AnchosTabla = Record<Columna, number>
export const A_LA_DERECHA: readonly Columna[] = ['tokens', 'tiempo', 'coste']
// Espacios entre columnas y mínimo de la descripción.
export const HUECO = 2
export const DESC_MIN = 12

// Anchos de cada columna para un Panel de `ancho` columnas. Cada columna mide su texto más largo entre la
// cabecera y las filas; una sin texto (el Tipo con poco ancho) mide 0 y no sale, ni su hueco. La descripción
// se queda con el resto (mínimo DESC_MIN); si no cabe, se acorta el Modelo (con menos de 4, se oculta) y luego la descripción. Columnas más huecos ≤ ancho − 2.
// `fijoModelo` (la tabla de modelos): al revés, la descripción baja hasta 0 antes de tocar el Modelo.
export function anchosTabla(cab: Celdas, filas: Celdas[], ancho: number, fijoModelo = false): AnchosTabla {
  const dentro = Math.max(0, ancho - 2)
  const w = { desc: 0 } as AnchosTabla
  for (const k of COLUMNAS) w[k] = Math.max(...[cab, ...filas].map(f => anchoTexto(f[k] ?? '')))
  const resto = () => COLUMNAS.filter(k => k !== 'desc').reduce((n, k) => n + (w[k] > 0 ? w[k] + HUECO : 0), 0)
  w.desc = dentro - resto()
  const minimo = fijoModelo ? 0 : DESC_MIN
  if (w.desc < minimo) {
    w.modelo = Math.max(0, w.modelo - (minimo - w.desc))
    // Un Modelo de menos de 4 celdas no dice nada: se oculta, con su hueco.
    if (w.modelo < 4) w.modelo = 0
    w.desc = dentro - resto()
    // Si aún no cabe, la descripción baja de DESC_MIN hasta lo que quede; sin sitio, se oculta.
    if (w.desc < 1) w.desc = 0
  }
  return w
}

// Un trozo de la Línea de estado. `pega`: lo que lo separa del anterior de su grupo; `quita`: su prioridad al
// faltar sitio (1 se quita antes; sin ella, solo se quita del final con menos columnas de las que piden los trozos fijos); `rama`: se acorta con «…» en vez de quitarse.
export type TrozoLinea = { texto: string; color?: string; bold?: boolean; pega?: string; quita?: number; rama?: boolean }
export const SEP_LINEA = ' │ '
// La rama no baja de estas celdas mientras quede algo que quitar.
export const RAMA_MIN = 16

const anchoLinea = (grupos: TrozoLinea[][], rama: (x: TrozoLinea) => number) => {
  const vivos = grupos.filter(g => g.length > 0)
  return vivos.reduce((n, g, i) => n + (i > 0 ? anchoTexto(SEP_LINEA) : 0)
    + g.reduce((m, x, k) => m + (k > 0 ? anchoTexto(x.pega ?? '') : 0) + (x.rama ? rama(x) : anchoTexto(x.texto)), 0), 0)
}

// Qué sale en la Línea de estado con `ancho` columnas: se quitan trozos enteros por prioridad (los de `quita` 1, luego
// 2…) hasta que cabe con la rama en RAMA_MIN celdas; la rama se queda con lo que sobre, acortada con «…». Los trozos
// sin `quita` (la espera, la rama y los % de límites) no se quitan por prioridad; solo si aun así no caben, el final se
// acorta con «…» y, con muy pocas columnas, se quitan trozos enteros desde el final. Los grupos vacíos no salen.
export function elegirLinea(grupos: TrozoLinea[][], ancho: number): TrozoLinea[][] {
  let quedan = grupos.map(g => g.slice())
  const prioridades = [...new Set(grupos.flat().map(x => x.quita).filter((q): q is number => q !== undefined))].sort((a, b) => a - b)
  for (const p of prioridades) {
    if (anchoLinea(quedan, x => Math.min(anchoTexto(x.texto), RAMA_MIN)) <= ancho) break
    quedan = quedan.map(g => g.filter(x => x.quita !== p))
  }
  quedan = quedan.filter(g => g.length > 0)
  const sobra = ancho - anchoLinea(quedan, () => 0)
  const salida = quedan.map(g => g.map(x => x.rama ? { ...x, texto: cortar(x.texto, Math.max(2, sobra)) } : x))
  let quitado = false
  // Con menos columnas de las que piden los trozos fijos, el final se acorta con «…» en vez de dejar que el Box lo corte.
  for (let falta = anchoLinea(salida, x => anchoTexto(x.texto)) - ancho; falta > 0 && salida.length > 0; falta = anchoLinea(salida, x => anchoTexto(x.texto)) - ancho) {
    const g = salida[salida.length - 1]
    const x = g[g.length - 1]
    const w = anchoTexto(x.texto)
    if (w - falta >= 2 || (salida.length === 1 && g.length === 1)) g[g.length - 1] = { ...x, texto: cortar(x.texto, Math.max(0, w - falta)) }
    else {
      if (g.length > 1) g.pop()
      else salida.pop()
      quitado = true
    }
  }
  // Si se quitó un trozo entero, el que queda al final lo dice con «…».
  const ult = salida[salida.length - 1]
  if (quitado && ult && !ult[ult.length - 1].texto.endsWith('…')) {
    const x = ult[ult.length - 1]
    ult[ult.length - 1] = { ...x, texto: cortar(x.texto, anchoTexto(x.texto) - 1) }
  }
  return salida
}

// Separador de los trozos del mini.
export const SEP_MINI = ' │ '

// Qué trozos del mini caben en `ancho` columnas: se quitan desde el final; si ni el primero cabe,
// se corta con «…». Devuelve cuántos trozos salen y el texto del primero (cortado si hizo falta).
export function elegirTrozos(textos: string[], ancho: number): { n: number; primero: string } {
  if (textos.length === 0) return { n: 0, primero: '' }
  let n = textos.length
  while (n > 1 && anchoTexto(textos.slice(0, n).join(SEP_MINI)) > ancho) n--
  return { n, primero: n === 1 ? cortar(textos[0], ancho) : textos[0] }
}

// ── Columna FLUJO (funciones puras, T12) ────────────────────────────────────────────────

// Lo que se lee de los archivos del flujo (`.claude/gw.json` y los que nombra).
export type LecturaFlujo = {
  siguiente: string
  preguntas: { n: number; primera: string } | null
  // T28 (G10): la más antigua de las abiertas y sus días abierta.
  antigua?: { id: string; dias: number | null } | null
  presupuesto: number | null
  lineas: number | null
  bloque: number
  marca: boolean
  modos: string
}
// Lo que se dibuja: la lectura más las compactaciones de la sesión.
export type DatosFlujo = LecturaFlujo & { compactaciones: number }
export type Tono = 'verde' | 'ambar' | 'magenta' | 'tinta' | 'alga'
export type TrozoFlujo = { texto: string; tono: Tono }

const sinMarcado = (s: string) => s.replace(/[*`]/g, '').trim()

// El siguiente paso: con `logRows`, la fila de la bitácora cuya primera celda nombra la rama; si no, la fila
// «Siguiente paso» (o «Next step»); sin ninguna, lo que sigue a «Siguiente:» (o «Next:») en el cuerpo del último commit.
// Sin nada, ''.
export function siguientePaso(bitacora: string, rama: string, logRows: boolean, cuerpoCommit: string): string {
  const filas = bitacora.split('\n').filter(l => l.trim().startsWith('|')).map(l => {
    const c = l.trim().replace(/^\||\|$/g, '').split('|').map(x => x.trim())
    return { clave: sinMarcado(c[0] ?? ''), valor: sinMarcado(c.slice(1).join('|')) }
  })
  if (logRows && rama) {
    const f = filas.find(x => x.clave === rama || x.clave.endsWith(' · ' + rama))
    if (f?.valor) return f.valor
  }
  const f = filas.find(x => /^(Siguiente paso|Next step)$/i.test(x.clave))
  if (f?.valor) return f.valor
  return /^(?:Siguiente|Next)\s*:\s*(.+)$/im.exec(cuerpoCommit)?.[1]?.trim() ?? ''
}

// Las entradas `## Q-<n>` con `- Status: open`: cuántas y la de número más bajo («Q-103»).
export function preguntasAbiertas(texto: string): { n: number; primera: string } {
  const abiertas: number[] = []
  for (const trozo of texto.split(/^(?=## Q-\d+\s*$)/m)) {
    const id = /^## Q-(\d+)\s*$/m.exec(trozo)?.[1]
    if (id && /^- Status:\s*open\s*$/m.test(trozo)) abiertas.push(Number(id))
  }
  return { n: abiertas.length, primera: abiertas.length ? 'Q-' + Math.min(...abiertas) : '' }
}

// T28 (G10): la pregunta abierta más antigua: la de `- Asked:` más lejana (a igual fecha o sin ella, la de número más
// bajo) y cuántos días lleva abierta (null sin fecha). Sin abiertas, null.
export function preguntaMasAntigua(texto: string, hoy: number): { id: string; dias: number | null } | null {
  let mejor: { n: number; t: number | null } | null = null
  for (const trozo of texto.split(/^(?=## Q-\d+\s*$)/m)) {
    const id = /^## Q-(\d+)\s*$/m.exec(trozo)?.[1]
    if (!id || !/^- Status:\s*open\s*$/m.test(trozo)) continue
    const f = /^- Asked:\s*(\d{4}-\d{2}-\d{2})/m.exec(trozo)?.[1]
    const t = f ? Date.parse(f + 'T00:00:00Z') : null
    const n = Number(id)
    const antes = !mejor || (t !== null && mejor.t === null) || (t !== null && mejor.t !== null && t < mejor.t)
      || ((t === mejor.t) && n < mejor.n)
    if (antes) mejor = { n, t }
  }
  if (!mejor) return null
  return { id: 'Q-' + mejor.n, dias: mejor.t === null ? null : Math.max(0, Math.floor((hoy - mejor.t) / 86_400_000)) }
}

// El presupuesto de compactaciones de la bitácora (la expresión de `handoff.py`): la primera que aparezca.
export function presupuesto(bitacora: string): number | null {
  const m = /(Compaction budget|Presupuesto de compactaciones)\s*:\s*(\d+)/i.exec(bitacora)
  return m ? Number(m[2]) : null
}

// Las compactaciones de un transcript (JSON por línea): las entradas `compact_boundary`.
export function contarCompactaciones(transcript: string): number {
  let n = 0
  for (const l of transcript.split('\n')) {
    if (!l.includes('compact_boundary')) continue
    try {
      if (JSON.parse(l)?.subtype === 'compact_boundary') n++
    } catch { /* línea cortada o ajena */ }
  }
  return n
}

// Verde por debajo del presupuesto, ámbar al llegar, magenta al pasarlo; sin presupuesto, tinta.
export function nivelCompactaciones(n: number, presu: number | null): Tono {
  return presu === null ? 'tinta' : n < presu ? 'verde' : n === presu ? 'ambar' : 'magenta'
}

// Los modos de `.claude/gw.json`: `careful` solo si es true; `questions` siempre.
export function modosFlujo(gw: any, lang: Idioma): string {
  const T = TXT[lang]
  const modos = gw?.modes
  const preg = `${T.modoPreguntas}: ${modos?.questions === true ? T.restrictivo : T.guia}`
  return modos?.careful === true ? `careful · ${preg}` : preg
}

// Los trozos de la fila 2, en su orden; cada uno, con partes de su tono. El que no tiene datos de revisión no sale.
export function trozosFlujo(d: DatosFlujo, lang: Idioma): TrozoFlujo[][] {
  const T = TXT[lang]
  const trozos: TrozoFlujo[][] = []
  trozos.push([{ texto: T.preguntasF + ' ', tono: 'alga' }, !d.preguntas
    ? { texto: '—', tono: 'alga' }
    : d.preguntas.n === 0
      ? { texto: '✓ 0', tono: 'verde' }
      : { texto: `◌ ${d.preguntas.n} · ${d.antigua ? d.antigua.id + (d.antigua.dias !== null ? ` (${T.haceDias(d.antigua.dias)})` : '') : d.preguntas.primera}`, tono: 'ambar' }])
  trozos.push([{ texto: T.compactF + ' ', tono: 'alga' }, {
    texto: d.presupuesto === null ? String(d.compactaciones) : `${d.compactaciones}/${d.presupuesto}`,
    tono: nivelCompactaciones(d.compactaciones, d.presupuesto),
  }])
  if (d.lineas !== null) {
    const rev: TrozoFlujo[] = [{ texto: T.revision + ' ', tono: 'alga' }]
    if (d.marca) rev.push({ texto: `✓ ${T.marca} `, tono: 'verde' })
    rev.push({ texto: `${d.lineas} ${T.lineasU}`, tono: d.lineas > d.bloque ? 'ambar' : 'tinta' })
    trozos.push(rev)
  }
  trozos.push([{ texto: d.modos, tono: 'alga' }])
  return trozos
}

// Lee un archivo de texto; lo que falta o no se puede leer, ''.
async function leerTexto($: EngineInterface, ruta: string): Promise<string> {
  try { return await $.fs.read(ruta) } catch { return '' }
}

// Un comando de git: su salida sin espacios sobrantes, o '' si falla.
async function git($: EngineInterface, args: string[]): Promise<string> {
  try {
    const r = await $.process.run(['git', ...args], { timeoutMs: 5000 })
    return r.exitCode === 0 ? r.stdout.trim() : ''
  } catch { return '' }
}

// Lee los datos de la columna FLUJO. Solo si hay `.claude/gw.json` en la raíz; un dato que no se lee queda en
// «—» (null) y nunca rompe el refresco.
async function refrescarFlujo($: EngineInterface, raiz: string) {
  try {
    const bruto = raiz ? await leerTexto($, `${raiz}/.claude/gw.json`) : ''
    if (!bruto) { foto.flujo = null; pasosCheck = []; checkNumerado = true; return }
    let gw: any
    try { gw = JSON.parse(bruto) } catch { foto.flujo = null; pasosCheck = []; checkNumerado = true; return }
    pasosCheck = Array.isArray(gw.check) ? gw.check.filter((x: unknown): x is string => typeof x === 'string') : []
    checkNumerado = gw.branchCheck !== 'related'
    const ruta = (r: unknown, defecto: string) => `${raiz}/${typeof r === 'string' && r ? r : defecto}`
    const bitacora = await leerTexto($, ruta(gw.log, 'docs/handoff.md'))
    const bloque = Number(gw.changeSize?.block)
    const rama = await git($, ['branch', '--show-current'])
    const cuerpo = await git($, ['log', '-1', '--format=%B'])
    const preguntasTxt = await leerTexto($, ruta(gw.questions?.path, 'docs/questions.md'))

    // Revisión: líneas cambiadas desde el último commit con `Findings:` o, sin él, desde la base con origin/main.
    let lineas: number | null = null
    const base = await git($, ['log', '-1', '--format=%H', '--grep=^Findings:', '-E'])
      || await git($, ['merge-base', 'HEAD', 'origin/main'])
    if (base) {
      const num = await $.process.run(['git', 'diff', '--numstat', `${base}..HEAD`], { timeoutMs: 5000 })
      if (num.exitCode === 0) {
        lineas = num.stdout.split('\n').reduce((n, l) => {
          const [a, b] = l.split('\t')
          return n + (Number(a) || 0) + (Number(b) || 0)
        }, 0)
      }
    }
    const marcaSha = (await leerTexto($, ruta(gw.reviewMark, 'docs/records/reviewed.txt'))).split('\n')[0]?.trim() ?? ''
    const head = await git($, ['rev-parse', 'HEAD'])
    const padre = await git($, ['rev-parse', 'HEAD^'])

    foto.flujo = {
      siguiente: siguientePaso(bitacora, rama, gw.logRows === true, cuerpo),
      preguntas: preguntasTxt ? preguntasAbiertas(preguntasTxt) : null,
      antigua: preguntasTxt ? preguntaMasAntigua(preguntasTxt, await $.clock.now()) : null,
      presupuesto: presupuesto(bitacora),
      lineas, bloque: Number.isFinite(bloque) && bloque > 0 ? bloque : 1000,
      marca: marcaSha !== '' && (marcaSha === head || marcaSha === padre),
      modos: modosFlujo(gw, idioma),
    }
  } catch {
    foto.flujo = null // un fallo de git no borra los pasos del check: el `gw.json` se leyó bien
  }
}

// Compactaciones de esta sesión: las del transcript al cargar (y tras `session.load`) y +1 por cada `session.compact` hecho.
let compactaciones = 0

// El coste acumulado ahora; null si no se sabe.
async function costeAhora($: EngineInterface): Promise<number | null> {
  try { return (await $.session.usage()).cost?.usd ?? null } catch { return null }
}

async function contarTranscript($: EngineInterface) {
  try {
    const { transcriptPath } = await $.session.info()
    if (!transcriptPath) return
    const { size } = await $.fs.stat(transcriptPath)
    // Se lee por tramos (una lectura admite 4 MiB), con tope de 64 MiB.
    const TRAMO = 4 * 1024 * 1024
    let texto = ''
    for (let off = 0; off < Math.min(size, 16 * TRAMO); off += TRAMO) {
      texto += await $.fs.read(transcriptPath, { offset: off, length: TRAMO })
    }
    compactaciones = contarCompactaciones(texto)
  } catch { /* sin transcript: se cuenta desde ahora */ }
}

// La conversación se cambia dentro del proceso (`/resume`, `/clear`, `/branch`, rewind): se recuenta su transcript.
// Una rama (mensajes sin `id`) no está entre los casos en que el coste acumulado vuelve a empezar, así que su resumen
// cuenta desde el coste que hay al abrirla: lo ya apuntado en el original no se suma dos veces, y si vuelve a 0, entero.
export type DepsCambio = {
  guardar: () => Promise<void>
  coste: () => Promise<number | null>
  recontar: () => Promise<void>
  st: Pick<EstadoResumen, 'base'>
}
export async function alCambiarConversacion<R extends { skip?: string }>(d: DepsCambio, e: { id?: string; messages?: readonly unknown[] }, next: () => Promise<R>): Promise<R> {
  const rama = e.id === undefined && !!e.messages?.length
  d.st.base = null
  if (rama) {
    try { await d.guardar() } catch { /* sin resumen */ }
    d.st.base = await d.coste()
  }
  const r = await next()
  if (r.skip !== undefined) {
    d.st.base = null
    return r
  }
  if (rama) d.st.base = await d.coste() ?? d.st.base
  try { await d.recontar() } catch { /* sin recuento */ }
  return r
}

// ── Panel y comandos ────────────────────────────────────────────────────────────────────

const PANEL = 'gvterm'

// Ancho del último dibujo del panel y filas pedidas la última vez que se abrió.
let anchoVisto = 0
let filasPedidas = 0
// Si la fila de /gvterm mini está puesta. Nunca a la vez que el Panel: abrir uno quita el otro.
let miniPuesto = false

// Un trozo de texto con su color.
type Parte = { texto: string; color: string }

// Columnas de arriba por línea: cuatro, dos o una.
const porLineaDe = (ancho: number) => ancho >= 96 ? 4 : ancho >= 62 ? 2 : 1
const anchoColumna = (ancho: number) => Math.floor((ancho - 2) / porLineaDe(ancho))

// FLUJO sale solo si el repo usa el flujo (T12); no en el mini.
const flujoSale = () => foto.flujo !== null

// T57: las cinco Vistas del Panel, con el número de su botón. La última usada se guarda mientras dure la Sesión.
export const VISTAS = ['general', 'sesion', 'maquina', 'procesos', 'ecosistema'] as const
export type Vista = typeof VISTAS[number]
// Los nombres que admite `/gvterm <vista>`: español (con o sin tilde) e inglés.
const NOMBRES_VISTA: Record<string, Vista> = {
  general: 'general', overview: 'general', sesion: 'sesion', session: 'sesion', maquina: 'maquina', machine: 'maquina',
  procesos: 'procesos', processes: 'procesos', ecosistema: 'ecosistema', ecosystem: 'ecosistema',
}
export const leerVista = (a: string): Vista | null => NOMBRES_VISTA[a.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')] ?? null
let vista: Vista = 'general'

// Altos de las columnas de arriba (con su título): sesión, uso, límites (una fila por ventana) y máquina.
const altoSesion = () => 6
const hayFaltan = () => faltanParaCompactar(foto.usage?.context.tokens, foto.tope) !== null
// `conHoy`: la fila Hoy solo sale en la Vista Sesión, no en la General.
const altoUso = (conHoy = false) => 5 + (hayFaltan() ? 1 : 0) + (conHoy && hoyAhora() ? 1 : 0)
const altoLimites = () => 1 + Math.max(1, cifras().limites.reduce((n, l) => n + 1 + (l.ritmo ? 1 : 0), 0))
// título, CPU, GPU, los datos leídos, Agentes y, con modelos, IA local
const altoMaquina = (lleno = false) => 4 + filasMaquina().length + altoGrafica(lleno) + (foto.ia.length > 0 ? 1 : 0)
function altoColumnas(altos: number[], porLinea: number): number {
  let filas = 0
  for (let i = 0; i < altos.length; i += porLinea) filas += Math.max(...altos.slice(i, i + porLinea))
  return filas
}

// T60: la sección de procesos del sistema de la Vista Procesos: título, cabecera y las filas (con tope) y «+N más».
const altoCheck = () => foto.check ? 1 : 0
const altoSistema = () => foto.procesos.length === 0 ? 0 : 2 + Math.min(TOPE_PROCESOS, foto.procesos.length) + (foto.procesos.length > TOPE_PROCESOS ? 1 : 0)

// Filas de la tabla de una Vista (separador, cabecera y una por fila); sin filas, la de su aviso de «vacía».
const altoTabla = (n: number) => n > 0 ? 2 + n : 1

// Filas del aviso de «Vista vacía»: va con `wrap="wrap"` dentro del relleno del Panel (una columna a cada lado).
const altoVacio = (texto: string, ancho: number) => Math.max(1, Math.ceil([...texto].length / Math.max(1, ancho - 2)))

// Filas que necesita el Panel en una Vista: la fila de botones, las columnas (que bajan de línea con poco ancho), FLUJO y la
// tabla. Sin pedirlas, la terminal recorta por abajo y las filas de los agentes no se ven.
export function filasPanel(v: Vista = vista): number {
  const ancho = anchoVisto || 120
  const porLinea = porLineaDe(ancho)
  let filas = 1 // botones de Vista
  const n = (x: Vista) => filasTabla(true, x).length
  if (v === 'general') {
    filas += bloquesGeneral(ancho).reduce((t, b) => t + b.compacto, 0)
  } else if (v === 'sesion') {
    filas += altoColumnas([altoSesion(), altoUso(true), altoLimites()], porLinea)
    if (flujoSale()) filas += 3
  } else if (v === 'maquina') {
    filas += hayMaquina() ? altoMaquina() + (n('maquina') > 0 ? altoTabla(n('maquina')) : 0) : altoVacio(t().vacioMaquina, ancho)
  } else {
    filas += n(v) > 0 ? altoTabla(n(v)) : altoVacio(v === 'procesos' ? t().vacioProcesos : vacioEco(t()), ancho)
    if (v === 'procesos') filas += altoSistema() + altoCheck()
  }
  return Math.min(255, Math.max(6, filas))
}

// T91: los textos del resumen de Ecosistema de la General, repartidos en las líneas que piden a `ancho` columnas (la
// primera, tras el título): así ninguno se corta por sus vecinos.
function lineasEco(ancho: number): Parte[][] {
  const T = t()
  const esperan = foto.grun.filas.filter(g => g.espera).length + foto.cola.filter(c => c.espera).length
  const vivoVig = bloquesVigilancia(foto.vigilancia, foto.ahora).vivo
  // T87: el Buzón y el servicio `gvig` también cuentan en el resumen, no solo en el detalle.
  const pendientes = foto.buzon?.items.length ?? 0
  const servicio = filaServicio(foto.gimg, foto.ahora, 'general')
  const piezas: Parte[] = [
    { texto: T.grunResumen(foto.grun.filas.length + foto.cola.length, esperan), color: esperan > 0 ? C.ambar : C.tinta },
    ...(pendientes > 0 ? [{ texto: T.buzonResumen(pendientes), color: C.tinta }] : []),
    ...(servicio ? [{ texto: [servicio.desc, servicio.modelo].filter(Boolean).join(' '), color: C.tinta }] : []),
    ...(vivoVig ? [{ texto: ['gvc', vivoVig.model].join(' · '), color: C.tinta }] : []),
  ]
  const lineas: Parte[][] = [[]]
  let usado = anchoTexto(T.ecosistemaT)
  for (const p of piezas) {
    const w = 2 + anchoTexto(p.texto)
    if (usado + w > ancho - 2 && (lineas.length === 1 || usado > 0)) { lineas.push([]); usado = 0 }
    lineas[lineas.length - 1]!.push(p)
    usado += w
  }
  return lineas
}

// T57: los bloques de la General, en su orden (Sesión, Procesos, Máquina, Ecosistema), con lo que ocupan en el Panel
// (`compacto`) y a pantalla completa (`detalle`). El bloque sin nada que decir no sale: Procesos sin filas activas, Máquina
// sin datos ni modelos y Ecosistema sin filas de grun.
// `minimo` (T91): filas con las que aún entra recortado si no cabe entero.
export type BloqueGeneral = { vista: Vista; compacto: number; detalle: number; minimo?: number }
export function bloquesGeneral(ancho: number): BloqueGeneral[] {
  const bloques: BloqueGeneral[] = []
  const sesion = altoColumnas([altoSesion(), altoUso(), altoLimites()], porLineaDe(ancho)) + (flujoSale() ? 3 : 0)
  bloques.push({ vista: 'sesion', compacto: sesion, detalle: sesion })
  const activas = filasTabla(true, 'procesos', true).length
  if (activas > 0 || foto.check) {
    const todas = filasTabla(true, 'procesos').length
    bloques.push({ vista: 'procesos', compacto: (activas > 0 ? altoTabla(activas) : 0) + altoCheck(), detalle: (todas > 0 ? altoTabla(todas) : 0) + altoCheck() })
  }
  if (hayMaquina()) {
    const ia = filasTabla(true, 'maquina').length
    // Sin nada que enseñar en una fila (solo swap, GPU, o disco, batería y red sin Estado), en el Panel no ocupa.
    bloques.push({ vista: 'maquina', compacto: piezasMaquina().length > 0 ? 1 : 0, detalle: altoMaquina(true) + (ia > 0 ? altoTabla(ia) : 0) })
  }
  const grun = filasTabla(true, 'ecosistema', false, false, true).length
  if (grun > 0) bloques.push({ vista: 'ecosistema', compacto: lineasEco(ancho).length, detalle: altoTabla(grun), minimo: 1 })
  return bloques
}

// Qué bloques caben en `disponibles` filas: en su orden, quitando bloques enteros desde el final (el primero siempre se
// queda). A pantalla completa (`lleno`), los que caben suben a su detalle, por orden, mientras quede sitio.
// El bloque de 0 filas (`compacto === 0`) no tiene nada que enseñar en el Panel: allí nunca entra en `fuera`; a pantalla
// completa sí, si su detalle no cabe.
export function repartoGeneral(bloques: BloqueGeneral[], disponibles: number, lleno: boolean): { caben: { vista: Vista; detalle: boolean; filas?: number }[]; fuera: Vista[] } {
  const caben: { vista: Vista; detalle: boolean; filas?: number }[] = []
  const fuera: Vista[] = []
  let usado = 0
  bloques.forEach((b, i) => {
    if (fuera.length === 0 && (i === 0 || usado + b.compacto <= disponibles)) {
      usado += b.compacto
      caben.push({ vista: b.vista, detalle: false })
    } else if (fuera.length === 0 && b.minimo !== undefined && usado + b.minimo <= disponibles) {
      caben.push({ vista: b.vista, detalle: false, filas: disponibles - usado })
      usado = disponibles
    } else if (lleno || b.compacto > 0) {
      fuera.push(b.vista)
    }
  })
  if (lleno) {
    for (const c of caben) {
      const b = bloques.find(x => x.vista === c.vista)!
      const puesto = c.filas ?? b.compacto
      if (usado + b.detalle - puesto <= disponibles) {
        usado += b.detalle - puesto
        c.detalle = true
      } else if (b.compacto === 0) {
        fuera.push(c.vista)
      }
    }
  }
  return { caben: caben.filter(c => !fuera.includes(c.vista)), fuera }
}

// Máquina sin nada que decir: ni temperaturas, ni datos de la Máquina, ni modelos de IA local.
const hayMaquina = () => foto.temp.cpu !== null || foto.temp.gpu !== null || foto.ia.length > 0 || filasMaquina().length > 0

// El peor Estado de una Vista, para su botón: `fallo` (✗ magenta), `atencion` (◌ ámbar) o null. La General, el peor de las demás.
export type PeorEstado = 'fallo' | 'atencion' | null
export function peorEstado(v: Vista): PeorEstado {
  const peor = (...l: PeorEstado[]): PeorEstado => l.includes('fallo') ? 'fallo' : l.includes('atencion') ? 'atencion' : null
  if (v === 'general') return peor(...VISTAS.filter(x => x !== 'general').map(peorEstado))
  if (v === 'sesion') {
    const { ctxPct, limites } = cifras()
    const altos = [...(ctxPct !== undefined ? [ctxPct] : []), ...limites.map(l => l.pct)]
    return (foto.ci?.actual && foto.ci.estado === 'fallo') || altos.some(p => p >= UMBRAL_MAGENTA) ? 'fallo'
      : foto.sinSubir || foto.sinCommit > 0 || (foto.ci?.actual && foto.ci.estado === 'cola') ? 'atencion' : null
  }
  if (v === 'maquina') {
    const c = [foto.temp.cpu, foto.temp.gpu].filter((x): x is number => x !== null)
    const temp: PeorEstado = foto.grun.sinGpu.length > 0 ? 'atencion' : null
    return peor(temp, ...c.map(nivelTemp), ...filasMaquina().map(f => f.estado))
  }
  if (v === 'procesos') {
    const malo = ['failed', 'killed'], espera = ['waiting', 'pending']
    const ag = foto.agentes.map(estadoAgente), tr = foto.trabajos.filter(x => !x.oculto).map(x => x.estado as string)
    return [...ag, ...tr].some(e => malo.includes(e)) ? 'fallo' : ag.some(e => espera.includes(e)) ? 'atencion' : null
  }
  return foto.grun.filas.some(g => g.espera) ? 'atencion' : null
}

// `lleno`: a ventana entera (`placement: 'full'`); sin pedirlo, el Panel se queda donde esté (un `full` que ya tenía lo conserva).
async function abrirPanel($: EngineInterface, lleno = false) {
  filasPedidas = filasPanel()
  return $.ui.open({ id: PANEL, title: t().tituloPanel, rows: filasPedidas, ...(lleno ? { placement: 'full' as const } : {}) })
}

// Con el panel abierto, lo vuelve a pedir cuando cambia lo que ocupa.
async function ajustarPanel($: EngineInterface) {
  try {
    if (filasPanel() === filasPedidas) return
    // El mini pudo ponerse mientras se esperaba: el Panel no se reabre.
    if ((await $.ui.panes()).some(p => p.id === PANEL) && !miniPuesto) await abrirPanel($)
  } catch { /* sin panel */ }
}

// Lo que está en marcha, por tipo, para el mini: subagentes, shells, monitores, workflows y programadas.
function segundoPlanoMini(conHora = true): Parte[] {
  const T = t()
  const en = (tipo: Trabajo['tipo']) => foto.trabajos.filter(x => x.tipo === tipo && x.estado === 'running' && !x.oculto).length
  const programadas = foto.trabajos.filter(x => x.estado === 'scheduled' && !x.oculto).length
  // T66 (Q-250): la más cercana con hora conocida («◌ 2 programadas · en 12m»).
  const proximas = foto.trabajos.filter(x => x.estado === 'scheduled' && !x.oculto && x.salta !== undefined && x.salta > foto.ahora).map(x => x.salta as number)
  const proxima = conHora && proximas.length > 0 ? ' · ' + cuandoSalta(Math.min(...proximas), foto.ahora) : ''
  const grupos: [number, (n: number) => string, string, string, string?][] = [
    [activos().length, T.miniSubagentes, '●', C.celeste],
    [en('shell'), T.miniShells, '●', C.celeste],
    [en('monitor'), T.miniMonitores, '●', C.celeste],
    [en('workflow'), T.miniWorkflows, '●', C.celeste],
    [programadas, T.miniProgramadas, '◌', C.ambar, proxima],
  ]
  return grupos.filter(g => g[0] > 0).map((g, i) => ({ texto: (i > 0 ? '  ' : '') + `${g[2]} ${g[1](g[0])}${g[4] ?? ''}`, color: g[3] }))
}

// T28 (G13): lo que el mini suma tras el coste: los límites (uno por ventana) y la rama. Sin datos, sin trozo.
export function trozosMiniDatos(limites: { nombre: string; pct: number }[], rama: string): { texto: string; tono: 'verde' | 'ambar' | 'magenta' | 'rama' }[][] {
  const nivel = (p: number) => p >= UMBRAL_MAGENTA ? 'magenta' as const : p >= PORCIENTO_AMBAR ? 'ambar' as const : 'verde' as const
  const trozos: { texto: string; tono: 'verde' | 'ambar' | 'magenta' | 'rama' }[][] = []
  if (limites.length > 0) trozos.push(limites.map((l, i) => ({ texto: (i > 0 ? '  ' : '') + `${l.nombre} ${Math.round(l.pct)}%`, tono: nivel(l.pct) })))
  if (rama) trozos.push([{ texto: `⎇ ${rama}`, tono: 'rama' }])
  return trozos
}

// Los trozos del mini, en su orden: espera, segundo plano por tipo, contexto, coste, límites, rama y lo de la Máquina con
// Estado. El que no tiene datos no sale; al faltar sitio se quitan desde el final, así que la Máquina cae la primera.
function trozosMini(trabajando: boolean, conHora = true): Parte[][] {
  const T = t()
  const { u, ctxPct, limites } = cifras()
  const esp = esperaAhora(trabajando)
  const trozos: Parte[][] = [[{ texto: esp.texto, color: esp.color }]]
  const plano = segundoPlanoMini(conHora)
  if (plano.length > 0) trozos.push(plano)
  if (ctxPct !== undefined) trozos.push([{ texto: `ctx ${barra(ctxPct, 6)} ${Math.round(ctxPct)}%`, color: colorPorciento(ctxPct) }])
  if (u?.cost) trozos.push([{ texto: `$${u.cost.usd.toFixed(2)}${u.cost.hasUnknownPrice ? '+' : ''}`, color: C.tinta }])
  trozos.push(...trozosMiniDatos(limites, foto.rama).map(tr => tr.map(p => ({ texto: p.texto, color: p.tono === 'rama' ? C.tinta : C[p.tono] }))))
  trozos.push(...filasMaquina().filter(f => f.estado).map(f => [{ texto: f.pieza, color: f.color }]))
  return trozos
}

async function alternarPanel($: EngineInterface): Promise<string> {
  const abierto = (await $.ui.panes()).some(p => p.id === PANEL)
  if (abierto) {
    await $.ui.close({ id: PANEL })
    $.ui.invalidate('ui.render')
    return t().panelCerrado
  }
  miniPuesto = false
  const r = await abrirPanel($)
  $.ui.invalidate('ui.render')
  return r.isPlaced ? t().panelAbierto : t().panelEspera
}

const LADOS: Record<string, 'right' | 'bottom'> = { right: 'right', derecha: 'right', bottom: 'bottom', abajo: 'bottom' }
const MIN_COLUMNAS_DOCK = 110 // desde aquí Claude Code acopla un Panel junto al chat (en pantalla completa)

// `/gvterm right` y `/gvterm bottom` abren el Panel y dicen si falta `/tui fullscreen` o `/tui default`.
// `/gvterm full` abre el Panel a ventana entera; fuera de la pantalla completa lo abre donde quepa y lo dice.
// `/gvterm mini` pone (cerrando el Panel) o quita la fila sobre el prompt.
async function ordenPanel($: EngineInterface, args: string, presentation?: CommandPresentation): Promise<string> {
  const a = args.trim().toLowerCase()
  if (a === '') return alternarPanel($)
  if (a === 'full') {
    const cabe = presentation?.isFullscreen !== false
    miniPuesto = false
    const r = await abrirPanel($, cabe)
    $.ui.invalidate('ui.render')
    if (!r.isPlaced) return t().panelEspera
    return cabe ? t().panelLleno : t().panelSinLleno
  }
  // `right` / `bottom`: el sitio lo decide Claude Code (pantalla completa → a la derecha; si no, sobre el prompt) y /config no
  // tiene fila `tui`: el mod abre el Panel y, si no coincide con lo pedido, dice qué `/tui` falta.
  const lado = LADOS[a]
  if (lado) {
    miniPuesto = false
    const r = await abrirPanel($)
    $.ui.invalidate('ui.render')
    if (!r.isPlaced) return t().panelEspera
    const derecha = presentation?.isFullscreen !== false
    if (lado === 'right') {
      if (!derecha) return t().panelParaDerecha
      if (presentation && presentation.columns < MIN_COLUMNAS_DOCK) return t().panelEstrecho(MIN_COLUMNAS_DOCK)
      return t().panelDerecha
    }
    return derecha ? t().panelParaAbajo : t().panelAbajo
  }
  if (a === 'mini') {
    miniPuesto = !miniPuesto
    if (miniPuesto && (await $.ui.panes()).some(p => p.id === PANEL)) {
      // Otro mod puede negar o atajar `ui.close`: el estado sigue a lo que pasó, no a lo pedido.
      try { await $.ui.close({ id: PANEL }) } catch { /* negado */ }
      if ((await $.ui.panes()).some(p => p.id === PANEL)) {
        miniPuesto = false
        $.ui.invalidate('ui.render')
        return t().miniNoPuesto
      }
    }
    $.ui.invalidate('ui.render')
    return miniPuesto ? t().miniPuesto : t().miniQuitado
  }
  const v = leerVista(a)
  if (v) {
    // Cambia de Vista sin quitar el teclado al prompt: `ui.open` sin `focus`.
    miniPuesto = false
    const r = await ponerVista($, v)
    if (r && !r.isPlaced) return t().panelEspera
    return t().panelVista(t().vistaNombre[v])
  }
  return t().argPanelMal(args.trim())
}

// Elige la Vista, abre el Panel (o lo reajusta de alto) y lo redibuja.
async function ponerVista($: EngineInterface, v: Vista) {
  vista = v
  // Sin esperar al reloj de 10 s para tener los procesos y la fila del check.
  // La del check, con plazo de 1 s en el reloj del motor: si tarda más, la Vista se abre y la fila llega después.
  const plazo = new Promise<void>(res => { $.clock.after(1000, () => res()) })
  const check = v === 'procesos' || v === 'general' ? Promise.race([refrescarCheck($).catch(() => {}), plazo]) : null
  await Promise.all([v === 'procesos' ? refrescarProcesos($).catch(() => {}) : null, check])
  const r = await abrirPanel($)
  $.ui.invalidate('ui.render')
  return r
}

async function registrarComandos($: EngineInterface) {
  await $.command.register({ name: 'gvterm', description: t().descPanel, argumentHint: t().argHint })
  await $.command.register({ name: 'gvterm-full', description: t().descFull })
  await $.command.register({ name: 'gvterm-mini', description: t().descMini })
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
  // Salvo que el mini se haya puesto durante la espera.
  if ((await $.ui.panes()).some(p => p.id === PANEL) && !miniPuesto) {
    await abrirPanel($)
  }
  firma = ''
  await refrescar($)
  return t().idiomaPuesto
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    sesion = { marcaLimite: false }
    vista = 'general'
    await cargarIdioma($)
    await cargarTema($)
    await registrarComandos($)
    await contarTranscript($)
    await refrescarGit($)
    try { anotarEstado((await $.session.info()).state) } catch { /* sin estado todavía */ }
    await refrescar($)
    $.clock.every(10_000, () => { void refrescar($) })
    void releerResumenes($)
    $.clock.every(PERIODO_RELECTURA, () => { void releerResumenes($) })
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

  on('command.run', { command: 'gvterm' }, async ($, e) => ({ text: await ordenPanel($, e.args, e.presentation) }))
  on('command.run', { command: 'gvterm-full' }, async ($, e) => ({ text: await ordenPanel($, 'full', e.presentation) }))
  on('command.run', { command: 'gvterm-mini' }, async ($) => ({ text: await ordenPanel($, 'mini') }))
  on('command.run', { command: 'gvterm-lang' }, async ($, e) => ({ text: await cambiarIdioma($, e.args) }))

  // La sesión (o un subagente) para y dice qué sigue en vuelo: lo que falta del registro ha acabado.
  on('classic.Stop', async ($, e, next) => {
    try {
      await conciliar($, e.background_tasks, undefined)
      await conciliarCrons($, e.session_crons)
      await refrescar($)
    } catch { /* sin registro */ }
    return next(e)
  })
  on('classic.SubagentStop', async ($, e, next) => {
    try {
      await conciliar($, e.background_tasks, e.agent_id)
      await conciliarCrons($, e.session_crons)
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
    let accion: { clave: string; inicio: number } | null = null
    try {
      accion = await empezarAccion($, e as Record<string, any>)
      if (accion) void refrescar($).catch(() => {})
    } catch { accion = null }
    let r
    try {
      r = await next(e)
    } catch (x) {
      if (accion) await terminarAccion($, accion, null).catch(() => {})
      throw x
    }
    let cambio = false
    try {
      cambio = await oirHerramienta($, e as Record<string, any>, r.result)
    } catch { /* sin registro */ }
    try {
      if (accion) { await terminarAccion($, accion, r.result); cambio = true }
    } catch { /* sin estado */ }
    if (cambio) void refrescar($).catch(() => {})
    return r
  })

  // Lo que entra por `session.receive` con origin `task-notification` es de un relevo o un disparador (texto de
  // terceros); el motor lo encola después y llega a `prompt.submit` con el mismo origen. Se apunta para no leerlo.
  on('session.receive', async ($, e, next) => {
    if (e.origin.kind === 'task-notification') apuntarAjeno(e.text)
    return next(e)
  })

  // Aviso de fin de un trabajo en segundo plano: llega como entrada de la sesión. Solo el del propio motor.
  on('prompt.submit', async ($, e, next) => {
    if (e.origin?.kind === 'task-notification' && !esAjeno(e.text)) {
      try {
        await oirAviso($, e.text)
        void refrescar($).catch(() => {})
      } catch { /* sin registro */ }
    }
    return next(e)
  })

  // La Espera: lo que la sesión espera de la persona. Solo se observa; el resultado no cambia.
  on('session.state', async ($, e, next) => {
    anotarEstado(e)
    $.ui.invalidate('ui.render')
    return next(e)
  })
  // La marca de límite acaba al empezar un turno del bucle principal (un subagente trae `agentId`).
  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined && sesion.marcaLimite) {
      sesion.marcaLimite = false
      $.ui.invalidate('ui.render')
    }
    return next(e)
  })
  on('classic.PermissionRequest', async ($, e, next) => {
    const enPermiso = sesion.status === 'waiting' && sesion.waitingFor === 'permission prompt'
    const guardada = sesion.herramienta !== undefined
    // Un permiso en pantalla no cambia de herramienta, y uno de un subagente no pisa el del bucle principal.
    if (e.tool_name && !(guardada && (enPermiso || (e.agent_id && !sesion.herramientaDeAgente)))) {
      sesion.herramienta = e.tool_name
      sesion.herramientaDeAgente = !!e.agent_id
    }
    $.ui.invalidate('ui.render')
    return next(e)
  })
  on('classic.StopFailure', async ($, e, next) => {
    if (e.error === 'rate_limit') {
      sesion.marcaLimite = true
      $.ui.invalidate('ui.render')
    }
    return next(e)
  })

  // Un `/clear` o un `/resume` acaban la sesión sin `session.start` nuevo: las compactaciones vuelven a 0.
  on('session.end', async ($, e, next) => {
    // T69: el resumen se cierra antes, con la sesión que acaba y sus compactaciones.
    try { await guardarResumen($, null) } catch { /* sin resumen */ }
    if (e.reason === 'clear' || e.reason === 'resume') { compactaciones = 0; $.ui.invalidate('ui.render') }
    return next(e)
  })

  on('session.load', ($, e, next) => alCambiarConversacion({
    guardar: () => guardarResumen($, null),
    coste: () => costeAhora($),
    recontar: async () => {
      compactaciones = 0
      await contarTranscript($)
      $.ui.invalidate('ui.render')
    },
    st: estadoResumen,
  }, e, () => next(e)))

  // Una compactación hecha (no la que se vetó, ni la que solo se precalcula, ni la de un subagente) suma una.
  on('session.compact', async ($, e, next) => {
    const r = await next(e)
    if (e.trigger !== 'precompute' && !e.agentId && !r.skip) {
      compactaciones++
      $.ui.invalidate('ui.render')
    }
    return r
  })

  on('session.measure', async ($, e, next) => {
    await refrescar($)
    return next(e)
  })

  // Pie bajo el prompt: una línea de resumen; el detalle, en el panel (/gvterm). Sin sitio, quita trozos enteros
  // por prioridad (elegirLinea), acorta la rama con «…» y, con muy pocas columnas, también el final.
  on('ui.render', { component: 'StatusLine' }, async ($, e, next) => {
    if (!foto.proyecto) {
      return next(e)
    }
    const { Box, Text } = $.ui.resolve(e)
    const { ctxPct, limites } = cifras()
    const esp = esperaAhora(e.props.isWorking)
    const ancho = (e.props as { bodyColumns?: number }).bodyColumns || e.viewport?.columns || 120
    const temp: TrozoLinea[] = []
    if (foto.temp.cpu !== null) temp.push({ texto: `CPU ${Math.round(foto.temp.cpu)}°`, color: colorTemp(foto.temp.cpu), quita: 1 })
    if (foto.temp.gpu !== null) temp.push({ texto: `GPU ${Math.round(foto.temp.gpu)}°`, color: colorTemp(foto.temp.gpu), pega: ' ', quita: 1 })
    if (foto.ia.length > 0) {
      const trabaja = modelosTrabajando() > 0
      temp.push({ texto: (trabaja ? '● ' : '') + t().lineaIA(foto.ia.length), color: trabaja ? C.celeste : C.alga, pega: ' ', quita: 1 })
    }
    if (foto.sinSubir) temp.push({ texto: t().sinSubir(foto.sinSubir), color: C.ambar, pega: '  ', quita: 2 })
    temp.push({ texto: '/gvterm', color: C.alga, pega: '   ', quita: 1 })
    const grupos: TrozoLinea[][] = [
      [{ texto: `◆ ${foto.proyecto}`, color: C.acento, bold: true, quita: 4 },
        ...(foto.rama ? [{ texto: `⎇ ${foto.rama}`, color: C.tinta, pega: ' ', rama: true }] : [])],
      [{ texto: esp.texto, color: esp.color }],
      [{ texto: nombreModelo(foto.modelo), color: C.acento, quita: 3 }],
      [...(ctxPct !== undefined ? [{ texto: `ctx ${Math.round(ctxPct)}%`, color: colorPorciento(ctxPct), quita: 5 }] : []),
        ...limites.map(l => ({ texto: `${l.nombre} ${Math.round(l.pct)}%`, color: colorPorciento(l.pct), pega: '  ' }))],
      temp,
    ]
    const dibujo = elegirLinea(grupos, ancho).flatMap((g, i) => [
      ...(i > 0 ? [<Text key={'s' + i} color={C.alga}>{SEP_LINEA}</Text>] : []),
      ...g.flatMap((x, k) => [
        ...(k > 0 && x.pega ? [<Text key={`p${i}-${k}`}>{x.pega}</Text>] : []),
        <Text key={`t${i}-${k}`} color={x.color} bold={x.bold}>{x.texto}</Text>,
      ]),
    ])
    return <Box flexDirection="row" height={1} overflow="hidden">{dibujo}</Box>
  })

  // /gvterm mini: una fila sobre el prompt con la espera, el segundo plano, el contexto, el coste y la Máquina con Estado.
  // Se quitan trozos desde el final si no caben; la Línea de estado sigue debajo del prompt.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (!miniPuesto || e.plugin !== 'gvterm' || e.props.hasSurvey) return next(e)
    const { Box, Text } = $.ui.resolve(e)
    const ancho = e.props.bodyColumns || e.viewport?.columns || 80
    const elegir = (conHora: boolean) => {
      const trozos = trozosMini(e.props.isWorking, conHora)
      return { trozos, ...elegirTrozos(trozos.map(tr => tr.map(p => p.texto).join('')), ancho) }
    }
    // T66: si con la hora de la próxima programada se pierde algún trozo, primero se quita « · en …»; solo después, trozos.
    // T86 (Q-258): y solo si quitarla hace caber algún trozo más: con los mismos trozos, la hora se queda.
    const conHora = elegir(true)
    const sinHora = conHora.n < conHora.trozos.length ? elegir(false) : conHora
    const { trozos, n, primero } = sinHora.n > conHora.n ? sinHora : conHora
    const dibujo = n === 1
      ? [<Text key="t0" color={trozos[0][0].color}>{primero}</Text>]
      : trozos.slice(0, n).flatMap((tr, i) => [
        ...(i > 0 ? [<Text key={'s' + i} color={C.alga}>{SEP_MINI}</Text>] : []),
        ...tr.map((p, j) => <Text key={`t${i}-${j}`} color={p.color}>{p.texto}</Text>),
      ])
    return <Box flexDirection="row" height={1} overflow="hidden">{dibujo}</Box>
  })

  // Panel: cuatro columnas (sesión, uso, límites, máquina) y, debajo, la tabla de subagentes.
  // Con poco ancho, las columnas pasan a la línea siguiente en vez de apretarse.
  on('ui.render', { component: 'Pane', requestId: PANEL }, async ($, e) => {
    const { Box, Text, Button } = $.ui.resolve(e)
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
    const columna = (titulo: string, filas: RenderChildren[], w = anchoCol) => (
      <Box key={'c' + titulo} flexDirection="column" width={w} flexShrink={0} paddingRight={1}>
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
    const extraRepo = sufijoRepo(foto.atrasado, foto.sinRemota, idioma)
    if (extraRepo) {
      repo = repo === nada
        ? <Text color={C.ambar} wrap="truncate-end">{extraRepo}</Text>
        : <Box flexDirection="row" flexShrink={1}>{repo}<Text color={C.ambar} wrap="truncate-end"> · {extraRepo}</Text></Box>
    }

    const sesion = columna(T.sesion, [
      fila(T.proyecto, <Text bold color={C.tinta} wrap="truncate-end">{foto.proyecto}</Text>),
      fila(T.rama, <Text color={C.tinta} wrap="truncate-middle">{foto.rama || '—'}</Text>),
      fila(T.tarea, (
        <Box flexDirection="row">
          <Text color={C.tinta}>{foto.tarea || '—'}</Text>
          {foto.ci ? <Text color={foto.ci.actual ? C[CI[foto.ci.estado].tono] : C.alga}> CI {CI[foto.ci.estado].icono}{foto.ci.sha ? ` ${foto.ci.sha}` : ''}</Text> : null}
        </Box>
      )),
      fila(T.repo, repo),
      fila(T.modelo, <Text bold color={C.acento}>{nombreModelo(foto.modelo)}</Text>),
    ])

    const faltan = faltanParaCompactar(ctx?.tokens, foto.tope)
    const hoy = vista === 'sesion' ? hoyAhora() : null
    const uso = columna(T.uso, [
      fila(T.contexto, ctxPct !== undefined
        ? <Text color={colorPorciento(ctxPct)}>{barra(ctxPct, 6)} {Math.round(ctxPct)}%</Text>
        : nada),
      fila(T.tokens, ctx?.tokens !== undefined
        ? <Text color={C.tinta}>{miles(ctx.tokens)}/{miles(foto.tope ?? ctx.window)}</Text>
        : nada),
      ...(faltan !== null ? [fila(T.faltanF, <Text color={C.tinta} wrap="truncate-end">{T.aCompactar(miles(faltan))}</Text>)] : []),
      fila(T.coste, u?.cost
        ? <Text color={C.tinta}>${u.cost.usd.toFixed(2)}{u.cost.hasUnknownPrice ? '+' : ''}</Text>
        : nada),
      fila(T.cache, cache === undefined
        ? nada
        : cache > foto.ahora
          ? <Text color={C.verde}>✓ {falta(cache - foto.ahora)}</Text>
          : <Text color={C.ambar}>{T.fria}</Text>),
      // T69: sin etiqueta aparte, el texto ya dice «hoy» y así cabe en la columna.
      ...(hoy ? [<Text key="hoy" color={hoy.ambar ? C.ambar : C.tinta} wrap="truncate-end">{textoHoy(hoy, idioma)}</Text>] : []),
    ])

    const lim = columna(T.limites, limites.length === 0
      ? [<Text key="sd" color={C.alga}>{T.sinDatos}</Text>]
      : limites.flatMap(l => [fila(l.nombre, (
        <Box flexDirection="row">
          <Text color={colorPorciento(l.pct)}>{barra(l.pct, 4)} {Math.round(l.pct)}%</Text>
          {l.reinicio ? <Text color={C.alga} wrap="truncate-end"> ↻{l.reinicio}</Text> : null}
        </Box>
      )), ...(l.ritmo ? [fila('', <Text color={C.alga} wrap="truncate-end">{l.ritmo}</Text>, l.nombre + 'r')] : [])]))

    const n = activos().length
    const m = modelosTrabajando()
    // T67: las gráficas salen de las muestras en memoria; en el Panel, RAM, CPU °C y red; a pantalla completa, también CPU y contexto.
    const graficas = filasGrafica(muestrasEnMemoria(), e.props.placement === 'full', 0).length === 0 ? [] : (() => {
      const lleno = e.props.placement === 'full'
      const textoUlt = (s: SerieGrafica, v: number | null) => v === null ? '' : s === 'temp' ? `${Math.round(v)} °C` : s === 'red' ? `${tamano(v)}/s`
        : s === 'ctx' ? `${Math.round(v / 1000)}k` : `${Math.round(v)}%`
      const etiq = (s: SerieGrafica) => s === 'ram' ? T.mRam : s === 'temp' ? T.mCpuC : s === 'red' ? T.mRed : s === 'cpu' ? T.mCpuPct : T.contexto
      // Cada fila, con las muestras que caben a su lado (la etiqueta y su último valor van fijos).
      // Las barras llenan la celda entera: sin una línea en blanco, las de una fila se montan con las de la siguiente.
      return filasGrafica(muestrasEnMemoria(), lleno, 1).flatMap(f1 => {
        // T91: a poco ancho, la red va en unidades cortas («0K/s») y, si ni así cabe con una barra, sin barras.
        const hueco = ancho - 3 - ETIQ_GRAFICA
        let ult = textoUlt(f1.serie, f1.ultimo)
        if (f1.serie === 'red' && anchoTexto(ult) + 2 > hueco) ult = ult.replace(/ ([KMG])iB/, '$1')
        const sinBarras = f1.serie === 'red' && anchoTexto(ult) + 2 > hueco
        const cabe = muestrasQueCaben(ancho - 3, ETIQ_GRAFICA + 1 + anchoTexto(ult))
        const f = filasGrafica(muestrasEnMemoria(), lleno, cabe).find(x => x.serie === f1.serie)!
        const dibujo = fila(etiq(f.serie), <Text color={C.celeste} wrap="truncate-end">{sinBarras ? '' : f.barras + ' '}{ult}</Text>, 'g-' + f.serie)
        return [<Text key={'gs-' + f.serie}> </Text>, dibujo]
      })
    })()
    const maquina = columna(T.maquina, [
      fila('CPU', foto.temp.cpu !== null ? <Text color={colorTemp(foto.temp.cpu)}>{Math.round(foto.temp.cpu)} °C</Text> : nada),
      fila('GPU', foto.temp.gpu !== null ? <Text color={colorTemp(foto.temp.gpu)}>{Math.round(foto.temp.gpu)} °C</Text> : nada),
      ...filasMaquina().map(f => fila(f.etiqueta, <Text color={f.color} wrap="truncate-end">{f.texto}</Text>)),
      ...graficas,
      fila(T.agentes, n > 0
        ? <Text color={C.celeste}>{T.enMarcha(n)}</Text>
        : <Text color={C.alga}>{T.ninguno}</Text>),
      // T59: los modelos no son Agentes: van en su fila, solo si hay alguno cargado.
      ...(foto.ia.length > 0 ? [fila(T.mIA, <Text color={m > 0 ? C.celeste : C.alga} wrap="truncate-end">
        {(m > 0 ? '● ' : '') + T.nCargados(foto.ia.length) + (m > 0 ? ' · ' + T.nTrabajan(m) : '')}
      </Text>)] : []),
    ], ancho - 2) // va sola en su línea: a todo el ancho, para que sus datos no se corten

    // T57: la fila de botones de Vista, siempre los cinco. Cada uno lleva el peor Estado de su Vista (✗ o ◌); el de la Vista
    // activa, su Acento; y «…» si en la General su bloque no cupo. Por debajo de 62 columnas, solo la inicial (menos la
    // activa). La tecla es su número.
    const sesionNodos = (): RenderChildren[] => [<Box key="sesion-cols" flexDirection="row" flexWrap="wrap">{[sesion, uso, lim]}</Box>, ...flujoNodos()]
    // T12: a todo el ancho, debajo de las columnas. Fila 1: el siguiente paso, cortado con «…»;
    // fila 2: los trozos separados por 3 espacios, quitando desde el final los que no caben.
    function flujoNodos(): RenderChildren[] {
      if (!foto.flujo) return []
      const dentro = ancho - 2
      const etiqueta = T.siguiente + '  '
      const trozos = trozosFlujo({ ...foto.flujo, compactaciones }, idioma)
      const { n, primero } = elegirTrozos(trozos.map(tr => tr.map(p => p.texto).join('')), dentro)
      const dibujo = n === 1
        ? [<Text key="t0" color={C[trozos[0][0].tono]}>{primero}</Text>]
        : trozos.slice(0, n).flatMap((tr, i) => [
          ...(i > 0 ? [<Text key={'s' + i}>{'   '}</Text>] : []),
          ...tr.map((p, j) => <Text key={`t${i}-${j}`} color={C[p.tono]}>{p.texto}</Text>),
        ])
      return [
        <Text key="flujo-t" bold color={C.acento}>{T.flujo}</Text>,
        <Box key="flujo-1" flexDirection="row" height={1} overflow="hidden">
          <Text color={C.alga}>{etiqueta}</Text>
          <Text color={C.tinta}>{foto.flujo.siguiente ? cortar(foto.flujo.siguiente, Math.max(1, dentro - anchoTexto(etiqueta))) : '—'}</Text>
        </Box>,
        <Box key="flujo-2" flexDirection="row" height={1} overflow="hidden">{dibujo}</Box>,
      ]
    }

    // Variante A (T21): 2 espacios entre columnas, cada una mide su texto más largo, la descripción se queda con el
    // resto y Coste acaba en el borde. Con poco ancho, sin tipo y con el estado reducido a su icono. `p` separa las
    // claves cuando la General lleva más de una tabla.
    function tablaNodos(tabla: Fila[], p: string, deModelos = false): RenderChildren[] {
      if (tabla.length === 0) return []
      const dentro = ancho - 2
      const amplia = ancho >= 96
      const cab: Celdas = {
        desc: T.subagentesT, tipo: amplia ? T.tipo : '', modelo: amplia ? T.modeloT : T.modelo, tokens: deModelos ? T.memoria : T.tokens,
        estado: amplia ? T.estado : '', tiempo: deModelos ? T.cargado : T.tiempo, coste: deModelos ? T.descarga : T.coste,
      }
      const celdas = (f: Fila): Celdas => ({
        desc: f.desc, tipo: amplia ? f.tipo : '', modelo: f.modelo, tokens: f.tokens,
        estado: amplia ? `${f.estado.icono} ${f.estado.texto}` : f.estado.icono, tiempo: f.tiempo, coste: f.coste,
      })
      let w = anchosTabla(cab, tabla.map(celdas), ancho, deModelos)
      // T87 y T91: con descripciones que no caben (a cualquier ancho), el Tiempo de una programada lejana va sin el día de la semana.
      if (tabla.some(f => (f.tiempoCorto ?? f.tiempo) !== f.tiempo) && w.desc < Math.max(...tabla.map(f => anchoTexto(f.desc)))) {
        tabla = tabla.map(f => ({ ...f, tiempo: f.tiempoCorto ?? f.tiempo }))
        w = anchosTabla(cab, tabla.map(celdas), ancho, deModelos)
      }
      // T59: si a la descripción no le quedan ni 6 columnas, o no le cabe el tiempo, la Memoria (o el pico de un shell) va corta.
      if (w.desc < Math.max(6, ...tabla.map(f => anchoTexto(f.cola ?? '')))) {
        tabla = tabla.map(f => ({ ...f, tokens: f.corta ?? f.tokens }))
        w = anchosTabla(cab, tabla.map(celdas), ancho, deModelos)
      }
      const cols = COLUMNAS.filter(k => w[k] > 0)
      const celda = (k: Columna, texto: string, color: string, bold = false, dim = false) => (
        <Box key={k} width={w[k]} flexShrink={0} marginLeft={k === cols[0] ? 0 : HUECO}
          justifyContent={A_LA_DERECHA.includes(k) ? 'flex-end' : 'flex-start'}>
          <Text color={color} bold={bold} dimColor={dim} wrap="truncate-end">{texto}</Text>
        </Box>
      )
      // El separador lleva la leyenda de colores: no gasta una fila más.
      const leyenda = (['running', 'waiting', 'completed', 'failed'] as const).map(estado)
      const usado = leyenda.reduce((n, e) => n + e.texto.length + 4, 2)
      const nodos: RenderChildren[] = [
        <Box key={p + 'sep'} flexDirection="row" height={1} overflow="hidden">
          <Text color={C.alga}>──</Text>
          {leyenda.map(e => <Text key={'ly' + e.texto} color={e.color}> {e.icono} {e.texto} </Text>)}
          <Text color={C.alga}>{'─'.repeat(Math.max(0, dentro - usado))}</Text>
        </Box>,
        <Box key={p + 'cab'} flexDirection="row">
          {cols.map(k => celda(k, cab[k], k === 'desc' ? C.acento : C.alga, k === 'desc'))}
        </Box>,
      ]
      for (const f of tabla) {
        const c = celdas(f)
        if (f.cola) c.desc = cortar(f.desc, w.desc - anchoTexto(f.cola)) + cortar(f.cola, w.desc)
        const color: Record<Columna, string> = {
          desc: C.tinta, tipo: C.alga, modelo: C.acento, tokens: C.tinta, estado: f.estado.color, tiempo: C.tinta, coste: C.tinta,
        }
        nodos.push(
          <Box key={p + f.id} flexDirection="row">
            {cols.map(k => celda(k, c[k], color[k], false, k === 'tipo'))}
          </Box>,
        )
      }
      return nodos
    }

    // T60: Procesos del sistema (solo se muestran): nombre, RAM, CPU y tiempo, los de más RAM primero.
    const sistemaNodos = (): RenderChildren[] => {
      if (foto.procesos.length === 0) return []
      const cols = T.sistemaCols
      const w = [8, 8, 6]
      const celda = (x: string, i: number) => x.padStart(w[i] ?? 0)
      const filaSis = (clave: string, nombre: string, resto: string[], color: string) => (
        <Box key={clave} flexDirection="row">
          <Box flexGrow={1} flexShrink={1}><Text color={color} wrap="truncate-end">{nombre}</Text></Box>
          <Box flexShrink={0}><Text color={color}>{resto.map((x, i) => '  ' + celda(x, i)).join('')}</Text></Box>
        </Box>
      )
      const mostrados = foto.procesos.slice(0, TOPE_PROCESOS)
      return [
        <Text key="sis-t" bold color={C.acento}>{T.sistema}</Text>,
        filaSis('sis-h', cols[0]!, cols.slice(1), C.alga),
        ...mostrados.map(p => filaSis('sis' + p.pid, `${p.servicio ? '◇ ' : ''}${p.nombre} (${p.pid})`,
          [tamano(p.ram), p.cpu === null ? '—' : Math.round(p.cpu) + ' %', duracion(p.tiempo)], p.servicio ? C.celeste : C.tinta)),
        ...(foto.procesos.length > TOPE_PROCESOS ? [<Text key="sis-m" color={C.alga}>{T.sistemaMas(foto.procesos.length - TOPE_PROCESOS)}</Text>] : []),
      ]
    }

    // T61: el check en curso, una fila (poco ancho: sin nombre ni carpeta).
    const checkNodos = (): RenderChildren[] => foto.check
      ? [<Text key="check" color={C.acento} wrap="truncate-end">{textoCheck(foto.check, ancho < 60)}</Text>]
      : []

    const vacio = (texto: string) => <Text key="vacio" color={C.alga} wrap="wrap">{texto}</Text>
    const sinMaquina = !hayMaquina()
    const amplia = ancho >= 96
    // Un bloque de la General: la fila compacta (Panel) o su detalle (pantalla completa, mientras quepa).
    const bloqueNodos = (v: Vista, detalle: boolean, filas?: number): RenderChildren[] => {
      if (v === 'sesion') return sesionNodos()
      if (v === 'procesos') {
        const filas = filasTabla(amplia, 'procesos', !detalle)
        return [...(filas.length > 0 ? tablaNodos(filas, 'p') : []), ...checkNodos()]
      }
      if (v === 'maquina') {
        // La tabla cambia solo en la Vista Máquina: la General a pantalla completa la enseña como las demás.
        const propia = vista === 'maquina'
        if (detalle) return [<Box key="maq-cols" flexDirection="row" flexWrap="wrap">{[maquina]}</Box>, ...tablaNodos(filasTabla(amplia, 'maquina', false, propia), 'm', propia)]
        const piezas = piezasQueCaben(piezasMaquina(), ancho - 2 - anchoTexto(T.maquina))
        if (piezas.length === 0) return []
        return [(
          <Box key="maq-1" flexDirection="row" height={1} overflow="hidden">
            <Text bold color={C.acento}>{T.maquina}</Text>
            {piezas.map((p, i) => <Text key={'mq' + i} color={p.color}>  {p.texto}</Text>)}
          </Box>
        )]
      }
      if (detalle) return tablaNodos(filasTabla(amplia, 'ecosistema', false, false, true), 'e')
      return [(
        <Box key="eco-1" flexDirection="column">
          {lineasEco(ancho).slice(0, filas).map((linea, i) => (
            <Box key={'eco-l' + i} flexDirection="row" height={1} overflow="hidden">
              {i === 0 ? <Box flexShrink={0}><Text bold color={C.acento}>{T.ecosistemaT}</Text></Box> : null}
              {linea.map((p, j) => <Text key={'eco' + j} color={p.color} wrap="truncate-end">  {p.texto}</Text>)}
            </Box>
          ))}
        </Box>
      )]
    }

    // La General: los bloques que dicen algo, en su orden; si no caben, se quitan desde el final y su botón lleva «…».
    let fuera: Vista[] = []
    const cuerpo: RenderChildren[] = []
    if (vista === 'general') {
      const filasPane = (e.props as { scroll?: { bodyRows?: number } }).scroll?.bodyRows
      const disp = (filasPane && filasPane > 0 ? filasPane : 255) - 1 // menos la fila de botones
      const r = repartoGeneral(bloquesGeneral(ancho), disp, e.props.placement === 'full')
      fuera = r.fuera
      for (const c of r.caben) cuerpo.push(...bloqueNodos(c.vista, c.detalle, c.filas))
    } else if (vista === 'sesion') {
      cuerpo.push(...sesionNodos())
    } else if (vista === 'maquina') {
      if (sinMaquina) cuerpo.push(vacio(T.vacioMaquina))
      else cuerpo.push(...bloqueNodos('maquina', true))
    } else {
      const filas = filasTabla(amplia, vista)
      cuerpo.push(...(filas.length > 0 ? tablaNodos(filas, 't') : [vacio(vista === 'procesos' ? T.vacioProcesos : vacioEco(T))]))
      if (vista === 'procesos') cuerpo.push(...sistemaNodos(), ...checkNodos())
    }

    const botones = (
      <Box key="vistas" flexDirection="row" height={1} overflow="hidden">
        {VISTAS.map((v, i) => {
          const activa = v === vista
          const nombre = T.vistaNombre[v]
          const peor = activa ? null : peorEstado(v)
          return (
            <Box key={'b' + v} marginRight={2} flexShrink={0}>
              <Button key={'vista-' + v} plain hotkey={String(i + 1)} onPress={() => ponerVista($, v)}>
                <Text bold={activa} color={activa ? C.acento : C.tinta}>{i + 1} {ancho < 62 && !activa ? nombre[0] : nombre}</Text>
                {peor ? <Text color={peor === 'fallo' ? C.magenta : C.ambar}> {peor === 'fallo' ? '✗' : '◌'}</Text> : null}
                {fuera.includes(v) ? <Text color={C.alga}> …</Text> : null}
              </Button>
            </Box>
          )
        })}
      </Box>
    )
    const partes: RenderChildren[] = [botones, ...cuerpo]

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
