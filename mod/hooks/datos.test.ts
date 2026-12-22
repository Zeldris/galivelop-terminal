import { expect } from 'claude-code/testing'
import { test } from './plazo'
import {
  elegirTrozos, faltanParaCompactar, preguntaMasAntigua, preguntasAbiertas, ritmoLimite, sufijoRepo,
  textoRitmo, trozosFlujo, trozosMiniDatos, SEP_MINI, anchoTexto,
} from './register'
import type { DatosFlujo } from './register'

// T28: datos que ya se tienen a mano (G4, G6, G7, G10, G13). Lógica pura.

const H = 3_600_000

test('G4 sufijoRepo: atrás de origin, sin rama remota, o nada; en los dos idiomas', () => {
  expect(sufijoRepo(3, false, 'es')).toBe('↓3 atrás de origin')
  expect(sufijoRepo(3, false, 'en')).toBe('↓3 behind origin')
  expect(sufijoRepo(null, true, 'es')).toBe('sin rama remota')
  expect(sufijoRepo(null, true, 'en')).toBe('no remote branch')
  expect(sufijoRepo(0, false, 'es')).toBe('')
})

test('G6 ritmoLimite: 50 % a mitad de la ventana de 5 h llega justo al reinicio; 30 % a 1 h, antes; 10 % a 2 h, no llega', () => {
  const ahora = 1_000_000_000_000
  // 30 % en 1 h de 5 h: el 100 % cae a 1 h × 100/30 = 3h20 desde el comienzo, o sea 2h20 más: antes de las 4 h que quedan.
  const a = ritmoLimite('five_hour', 30, ahora + 4 * H, ahora)!
  expect(Math.round(a.enMs / 60000)).toBe(140)
  expect(a.llega).toBe(true)
  // 10 % en 2 h: el 100 % a las 20 h; quedan 3 h: no llega.
  const b = ritmoLimite('five_hour', 10, ahora + 3 * H, ahora)!
  expect(b.llega).toBe(false)
})

test('G6 ritmoLimite: sin datos que valgan (0 %, 100 %, sin duración conocida, reinicio pasado) es null', () => {
  const ahora = 1_000_000_000_000
  expect(ritmoLimite('five_hour', 0, ahora + H, ahora)).toBe(null)
  expect(ritmoLimite('five_hour', 100, ahora + H, ahora)).toBe(null)
  expect(ritmoLimite('spend_limit', 50, ahora + H, ahora)).toBe(null)
  expect(ritmoLimite('five_hour', 50, ahora - H, ahora)).toBe(null)
  expect(ritmoLimite('five_hour', 50, NaN, ahora)).toBe(null)
})

test('G6 ritmoLimite: la semana usa 7 días (con 5 h daría otro resultado)', () => {
  const ahora = 1_000_000_000_000
  // 7 d de ventana, quedan 5 d: han pasado 2 d con el 20 %: el 100 % a 10 d → 8 d más; quedan 5: no llega.
  const r = ritmoLimite('seven_day', 20, ahora + 5 * 24 * H, ahora)!
  expect(Math.round(r.enMs / H)).toBe(8 * 24)
  expect(r.llega).toBe(false)
})

test('G6 textoRitmo: «100% en …, antes del reinicio» o «no llegas», en los dos idiomas', () => {
  expect(textoRitmo({ enMs: 80 * 60000, llega: true }, 'es')).toBe('ritmo: 100% en 1h20, antes del reinicio')
  expect(textoRitmo({ enMs: 80 * 60000, llega: true }, 'en')).toBe('pace: 100% in 1h20, before the reset')
  expect(textoRitmo({ enMs: 1, llega: false }, 'es')).toBe('ritmo: no llegas')
})

test('G7 faltanParaCompactar: tope − tokens, sin bajar de 0; sin uno de los dos, null', () => {
  expect(faltanParaCompactar(120_000, 167_000)).toBe(47_000)
  expect(faltanParaCompactar(200_000, 167_000)).toBe(0)
  expect(faltanParaCompactar(undefined, 167_000)).toBe(null)
  expect(faltanParaCompactar(1000, null)).toBe(null)
})

const ABIERTAS = [
  '## Q-9', '- Status: open', '- Asked: 2026-12-08', '',
  '## Q-20', '- Status: open', '- Asked: 2026-12-02', '',
  '## Q-5', '- Status: answered', '- Asked: 2026-11-01', '',
].join('\n')
const HOY = Date.parse('2026-12-11T10:00:00Z')

test('G10 preguntaMasAntigua: la de fecha más lejana, no la de número más bajo, con sus días', () => {
  expect(preguntaMasAntigua(ABIERTAS, HOY)).toEqual({ id: 'Q-20', dias: 9 })
  // preguntasAbiertas no cambia: su «primera» sigue siendo la de número más bajo.
  expect(preguntasAbiertas(ABIERTAS)).toEqual({ n: 2, primera: 'Q-9' })
})

test('G10 preguntaMasAntigua: sin fecha, la de número más bajo y días null; sin abiertas, null', () => {
  expect(preguntaMasAntigua('## Q-4\n- Status: open\n\n## Q-2\n- Status: open\n', HOY)).toEqual({ id: 'Q-2', dias: null })
  expect(preguntaMasAntigua('## Q-1\n- Status: answered\n', HOY)).toBe(null)
})

test('G10 trozosFlujo: con la más antigua, el trozo Preguntas dice su id y sus días', () => {
  const d: DatosFlujo = {
    siguiente: '', preguntas: { n: 2, primera: 'Q-9' }, antigua: { id: 'Q-20', dias: 9 }, presupuesto: null, lineas: null,
    bloque: 1000, marca: false, modos: '', compactaciones: 0,
  }
  const txt = trozosFlujo(d, 'es')[0].map(p => p.texto).join('')
  expect(txt).toBe('Preguntas ◌ 2 · Q-20 (hace 9 d)')
  expect(trozosFlujo({ ...d, antigua: null }, 'es')[0].map(p => p.texto).join('')).toBe('Preguntas ◌ 2 · Q-9')
})

test('G13 trozosMiniDatos: límites con su %, y la rama; sin datos, ni uno ni otro', () => {
  const t = trozosMiniDatos([{ nombre: '5 h', pct: 42 }, { nombre: 'semana', pct: 90 }], 'version/1.2.0')
  expect(t.map(tr => tr.map(p => p.texto).join(''))).toEqual(['5 h 42%  semana 90%', '⎇ version/1.2.0'])
  expect(t[0].map(p => p.tono)).toEqual(['verde', 'magenta'])
  expect(trozosMiniDatos([], '')).toEqual([])
})

test('G13 el mini con límites y rama cabe o se recorta por el final a 100, 60 y 40 columnas', () => {
  const base = ['✓ listo', 'ctx ▰▰▱▱▱▱ 40%', '$1.20']
  const textos = [...base, ...trozosMiniDatos([{ nombre: '5 h', pct: 42 }, { nombre: 'semana', pct: 9 }], 'version/1.2.0').map(tr => tr.map(p => p.texto).join(''))]
  const a100 = elegirTrozos(textos, 100)
  expect(a100.n).toBe(5)
  const a60 = elegirTrozos(textos, 60)
  expect(a60.n).toBeLessThan(5)
  expect(a60.n).toBeGreaterThanOrEqual(3)
  const a40 = elegirTrozos(textos, 40)
  expect(a40.n).toBe(3)
  for (const [a, r] of [[100, a100], [60, a60], [40, a40]] as const) {
    const dib = r.n === 1 ? r.primero : textos.slice(0, r.n).join(SEP_MINI)
    expect(anchoTexto(dib)).toBeLessThanOrEqual(a)
  }
})
