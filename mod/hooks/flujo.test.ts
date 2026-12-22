import { expect } from 'claude-code/testing'
import { test } from './plazo'
import {
  anchoTexto, contarCompactaciones, elegirTrozos, modosFlujo, nivelCompactaciones, preguntasAbiertas, presupuesto,
  siguientePaso, trozosFlujo,
} from './register'
import type { DatosFlujo } from './register'

// T12: la columna FLUJO del Panel. Lógica pura: lo que se lee de los archivos del flujo y cómo se reparte en la fila 2.

const BITACORA = [
  '# Bitácora',
  '',
  '| Campo | Valor |',
  '|---|---|',
  '| **Rama** | `agent/T12-flujo`, desde `version/0.3.0` |',
  '| **Siguiente paso** | T12: **implementar** según `docs/tasks/T12.md` |',
  '| **Check** | en verde |',
].join('\n')

test('siguientePaso: la celda de la fila «Siguiente paso», sin el marcado', () => {
  expect(siguientePaso(BITACORA, 'agent/T12-flujo', false, '')).toBe('T12: implementar según docs/tasks/T12.md')
})

test('siguientePaso: en inglés, la fila «Next step»', () => {
  const b = '| **Next step** | `T3`: write the tests |'
  expect(siguientePaso(b, 'x', false, '')).toBe('T3: write the tests')
})

test('siguientePaso: con logRows, manda la fila de la rama actual', () => {
  const b = [
    '| Tarea en curso · `agent/T1-a` | T1: otra cosa |',
    '| Tarea en curso · `agent/T12-flujo` | T12: la **columna** FLUJO |',
    '| **Siguiente paso** | el de la tabla |',
  ].join('\n')
  expect(siguientePaso(b, 'agent/T12-flujo', true, '')).toBe('T12: la columna FLUJO')
})

test('siguientePaso: con logRows pero sin fila de la rama, cae a «Siguiente paso»', () => {
  const b = [
    '| Tarea en curso · `agent/T1-a` | T1: otra cosa |',
    '| **Siguiente paso** | el de la tabla |',
  ].join('\n')
  expect(siguientePaso(b, 'agent/T12-flujo', true, '')).toBe('el de la tabla')
})

test('siguientePaso: sin fila, el texto tras «Siguiente:» del último commit', () => {
  const cuerpo = 'feat(T1): algo\n\nCuerpo.\n\nRefs: T1\nSiguiente: revisar el diff y verlo en pantalla\n'
  expect(siguientePaso('# sin tabla', 'r', false, cuerpo)).toBe('revisar el diff y verlo en pantalla')
})

test('siguientePaso: en inglés, «Next:» del commit', () => {
  expect(siguientePaso('', 'r', false, 'feat: x\n\nNext: push it')).toBe('push it')
})

test('siguientePaso: sin nada, cadena vacía', () => {
  expect(siguientePaso('', 'r', false, 'feat: x\n\nsin trailer')).toBe('')
})

const PREGUNTAS = [
  '# Questions', '', 'cabecera con Status: open que no cuenta', '',
  '## Q-2', '- Status: answered', '- Answer: ok', '',
  '## Q-110', '- Refs: T12', '- Status: open', '', '## Q-103', '- Status: open', '- Question: ¿algo?', '',
  '## Q-7', '- Status: answered',
].join('\n')

test('preguntasAbiertas: cuenta las abiertas y da la de número más bajo (no la primera del archivo)', () => {
  expect(preguntasAbiertas(PREGUNTAS)).toEqual({ n: 2, primera: 'Q-103' })
})

test('preguntasAbiertas: todas respondidas o texto vacío, 0 y sin primera', () => {
  expect(preguntasAbiertas('## Q-1\n- Status: answered\n')).toEqual({ n: 0, primera: '' })
  expect(preguntasAbiertas('')).toEqual({ n: 0, primera: '' })
})

test('presupuesto: en castellano, en inglés (sin mayúsculas) y la primera que aparezca', () => {
  expect(presupuesto('x Presupuesto de compactaciones: 2 (T12) y luego Presupuesto de compactaciones: 5')).toBe(2)
  expect(presupuesto('| row | compaction budget : 3 |')).toBe(3)
  expect(presupuesto('Compaction budget: 0')).toBe(0)
})

test('presupuesto: sin él, null', () => {
  expect(presupuesto('nada de eso')).toBe(null)
})

test('contarCompactaciones: cuenta solo las entradas compact_boundary', () => {
  const t = [
    JSON.stringify({ type: 'user', message: 'hola' }),
    JSON.stringify({ type: 'system', subtype: 'compact_boundary', compactMetadata: {} }),
    'esto no es json',
    '',
    JSON.stringify({ type: 'system', subtype: 'otra' }),
    JSON.stringify({ type: 'system', subtype: 'compact_boundary' }),
  ].join('\n')
  expect(contarCompactaciones(t)).toBe(2)
  expect(contarCompactaciones('')).toBe(0)
})

test('nivelCompactaciones: verde por debajo, ámbar al llegar, magenta al pasar, tinta sin presupuesto', () => {
  expect(nivelCompactaciones(0, 2)).toBe('verde')
  expect(nivelCompactaciones(1, 2)).toBe('verde')
  expect(nivelCompactaciones(2, 2)).toBe('ambar')
  expect(nivelCompactaciones(3, 2)).toBe('magenta')
  expect(nivelCompactaciones(4, null)).toBe('tinta')
})

test('modosFlujo: careful solo si es true; questions siempre', () => {
  expect(modosFlujo({ modes: { careful: true, questions: true } }, 'es')).toBe('careful · preguntas: restrictivo')
  expect(modosFlujo({ modes: { careful: false, questions: false } }, 'es')).toBe('preguntas: guía')
  expect(modosFlujo({ modes: { careful: 'yes' } }, 'es')).toBe('preguntas: guía')
  expect(modosFlujo({}, 'en')).toBe('questions: guide')
  expect(modosFlujo({ modes: { careful: true, questions: true } }, 'en')).toBe('careful · questions: restrictive')
})

const DATOS: DatosFlujo = {
  siguiente: 'T12: columna FLUJO',
  preguntas: { n: 2, primera: 'Q-103' },
  compactaciones: 1, presupuesto: 2,
  lineas: 640, bloque: 1000, marca: true,
  modos: modosFlujo({ modes: { careful: true } }, 'es'),
}

const texto = (tr: { texto: string }[]) => tr.map(p => p.texto).join('')

test('trozosFlujo: orden, textos y tonos de la fila 2', () => {
  const tr = trozosFlujo(DATOS, 'es')
  expect(tr.map(texto)).toEqual([
    'Preguntas ◌ 2 · Q-103', 'Compact. 1/2', 'Revisión ✓ marca 640 l.', 'careful · preguntas: guía',
  ])
  expect(tr[0].map(p => p.tono)).toEqual(['alga', 'ambar'])
  expect(tr[1].map(p => p.tono)).toEqual(['alga', 'verde'])
  expect(tr[2].map(p => p.tono)).toEqual(['alga', 'verde', 'tinta'])
  expect(tr[3].map(p => p.tono)).toEqual(['alga'])
})

test('trozosFlujo: sin preguntas ✓ 0 en verde; revisión por encima del bloque en ámbar; sin marca ni presupuesto', () => {
  const tr = trozosFlujo({ ...DATOS, preguntas: { n: 0, primera: '' }, lineas: 1200, marca: false, presupuesto: null,
    compactaciones: 3, modos: modosFlujo({ modes: { careful: true } }, 'en') }, 'en')
  expect(tr.map(texto)).toEqual(['Questions ✓ 0', 'Compact. 3', 'Review 1200 l.', 'careful · questions: guide'])
  expect(tr[0][1]).toEqual({ texto: '✓ 0', tono: 'verde' })
  expect(tr[1][1]).toEqual({ texto: '3', tono: 'tinta' })
  expect(tr[2][1]).toEqual({ texto: '1200 l.', tono: 'ambar' })
})

test('trozosFlujo: sin datos de revisión no sale el trozo; sin preguntas legibles, «—»', () => {
  const tr = trozosFlujo({ ...DATOS, lineas: null, preguntas: null }, 'es')
  expect(tr.map(texto)).toEqual(['Preguntas —', 'Compact. 1/2', 'careful · preguntas: guía'])
})

test('fila 2: a 80, 96, 120 y 160 no pasa del ancho del cuerpo, ni de una fila', () => {
  const ancho = (n: number) => n - 2
  for (const w of [80, 96, 120, 160]) {
    const textos = trozosFlujo(DATOS, 'es').map(texto)
    const { n, primero } = elegirTrozos(textos, ancho(w))
    const fila = n === 1 ? primero : textos.slice(0, n).join('   ')
    expect(anchoTexto(fila)).toBeLessThanOrEqual(ancho(w))
    expect(n).toBeGreaterThanOrEqual(1)
  }
  // Los cuatro miden 90 con sus separadores: a 80 se quita el último, a 96 caben todos y a 30 queda uno.
  expect(elegirTrozos(trozosFlujo(DATOS, 'es').map(texto), 78).n).toBe(3)
  expect(elegirTrozos(trozosFlujo(DATOS, 'es').map(texto), 94).n).toBe(4)
  expect(elegirTrozos(trozosFlujo(DATOS, 'es').map(texto), 30).n).toBe(1)
})
