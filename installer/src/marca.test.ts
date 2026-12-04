import { expect, test } from 'vitest'

// Los archivos se leen del disco en tiempo de test con `import.meta.glob` (sin tipos de Node en el proyecto).
const rawCss = import.meta.glob('./**/*.css', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
const rawCodigo = import.meta.glob(
  ['./**/*.ts', './**/*.tsx', '!./**/*.test.ts', '!./**/*.test.tsx', '!./setupTests.ts'],
  { query: '?raw', import: 'default', eager: true },
) as Record<string, string>
const rawHtml = import.meta.glob('../index.html', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

const quitaComentarios = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '')
const estilos: Record<string, string> = Object.fromEntries(
  Object.entries(rawCss).map(([ruta, texto]) => [ruta.replace(/^\.\//, ''), quitaComentarios(texto)]),
)
const archivosCss = Object.keys(estilos)
const TOKENS = 'estilos/tokens.css'
const BASE = 'estilos/base.css'
const css = (f: string) => estilos[f]
const codigo: Record<string, string> = { ...rawCodigo, ...rawHtml }

const COLOR = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/gi

// Más allá del hex y las funciones: nombres de color, `transparent`, `currentColor`, `color-mix(` y `light-dark(`.
const COLOR_EXTRA =
  /\b(?:transparent|currentcolor|color-mix|light-dark|red|green|blue|white|black|gr[ae]y|yellow|orange|purple|pink|cyan|magenta|silver|navy|teal|lime|maroon|olive|aqua|fuchsia|gold|indigo|violet|brown|coral|crimson)\b/i

// Colores permitidos en tokens.css (minúsculas). Cada grupo dice de dónde sale.
const PERMITIDOS = new Set([
  // docs/marca.md, acento índigo: vivo, claro, hondo.
  '#6c5ce7', '#8f82ee', '#5341c9',
  // docs/marca.md, paleta de terminal: fondo, tinta, alga y filete, oscuro y claro.
  '#0d171e', '#fbfcfd', '#e6eef3', '#13212b', '#8fb09e', '#5d7a6a', '#2b3d49', '#b9cbd6',
  // docs/marca.md, Estado: verde, celeste, ámbar y magenta, oscuro y claro.
  '#3fb27f', '#2e7d57', '#1aa6df', '#0072a8', '#e0a526', '#8a5a00', '#e0559a', '#a3135f',
  // Portal-Galivelop/docs/marca.md (resumido en el encargo): panel, plano interior, borde de campo, texto secundario
  // y terciario, claro y oscuro. Fondo, filete y tinta del Portal coinciden con los de marca.md.
  '#ffffff', '#111f29', '#f1f6f9', '#16242e', '#6f8696', '#6b8798', '#4a5c69', '#9fb2bf', '#5a6d7a', '#7d919e',
])

test('todo color de tokens.css está en marca.md o en la lista del Portal', () => {
  const usados = css(TOKENS).match(COLOR) ?? []
  expect(usados.length).toBeGreaterThan(30)
  const fuera = usados.map((c) => c.toLowerCase()).filter((c) => !PERMITIDOS.has(c))
  expect(fuera).toEqual([])
})

test('ningún color fuera de tokens.css (CSS, código ni index.html), ni con nombre ni funciones', () => {
  for (const f of archivosCss.filter((f) => f !== TOKENS)) {
    expect(css(f).match(COLOR) ?? [], f).toEqual([])
    expect(css(f).match(COLOR_EXTRA) ?? [], f).toEqual([])
  }
  for (const [f, texto] of Object.entries(codigo)) {
    expect(quitaComentarios(texto).match(COLOR) ?? [], f).toEqual([])
  }
  const valores = [...css(TOKENS).matchAll(/--[\w-]+\s*:\s*([^;]+);/g)].map((m) => m[1])
  for (const v of valores) expect(v.match(COLOR_EXTRA) ?? [], v).toEqual([])
})

test('en los CSS que no son tokens, todo color sale de un var(--…)', () => {
  const propiedad = /(?:^|[;{}\s])((?:color|background(?:-color)?|border[\w-]*|outline[\w-]*|accent-color|fill|stroke))\s*:\s*([^;}]+)/g
  for (const f of archivosCss.filter((f) => f !== TOKENS)) {
    for (const m of css(f).matchAll(propiedad)) {
      const resto = m[2].replace(/var\([^)]*\)/g, '').replace(/calc\([^)]*\)/g, '')
      expect(resto, `${f}: ${m[1]}`).toMatch(/^(?:\s|solid|none|inherit|0)*$/)
    }
  }
})

test('los CSS se leen enteros (no vacíos)', () => {
  expect(archivosCss).toContain(BASE)
  for (const f of archivosCss) expect(css(f).length, f).toBeGreaterThan(300)
})

test('el foco es visible también en el botón principal (anillo distinto de su relleno)', () => {
  const base = css(BASE)
  expect(base).toMatch(/:focus-visible\s*{[^}]*outline:[^;}]*var\(--foco\)/)
  expect(base).toMatch(/button\.principal\s*{[^}]*background:\s*var\(--acento\)/)
  expect(base).toMatch(/button\.principal:focus-visible\s*{[^}]*outline-color:\s*var\(--sobre-acento\)/)
})

test('tokens.css declara color-scheme claro y, en oscuro, oscuro', () => {
  const t = css(TOKENS)
  expect(t).toMatch(/:root\s*{\s*color-scheme:\s*light;/)
  expect(t).toMatch(/prefers-color-scheme:\s*dark\)\s*{\s*:root\s*{\s*color-scheme:\s*dark;/)
})
test('sin radios, sombras, degradados, desenfoques, animaciones ni transiciones', () => {
  for (const f of archivosCss) {
    const c = css(f)
    expect(c, f).not.toMatch(/border(?:-\w+)*-radius\s*:(?!\s*0\s*[;}])/)
    expect(c, f).not.toMatch(/box-shadow|text-shadow|drop-shadow|gradient|blur|backdrop-filter/)
    expect(c, f).not.toMatch(/animation|transition|@keyframes/)
  }
})

test('sin estilos en línea en los .tsx ni en index.html (la CSP style-src self los bloquea)', () => {
  const marcados = Object.entries(codigo).filter(([f]) => f.endsWith('.tsx') || f.endsWith('.html'))
  expect(marcados.length).toBeGreaterThan(1)
  for (const [f, texto] of marcados) expect(texto, f).not.toMatch(/\bstyle\s*=|<style\b/)
})

test('base.css usa solo tokens: ninguna medida suelta salvo 0, 100% y 1', () => {
  const sueltas = css(BASE).match(/(?<![\w-])\d*\.?\d+(?:px|rem|em)\b/g) ?? []
  expect(sueltas).toEqual([])
})

// T7 criterio 7: cada color de Estado aparece con su icono; las clases `estado-*` solo se ponen en Estado.tsx.
test('cada color de Estado va con su icono en Estado.tsx y nadie más usa las clases estado-*', () => {
  const estado = codigo['./Estado.tsx']
  const pares: [string, string][] = [['bien', '✓'], ['marcha', '●'], ['atencion', '◌'], ['fallo', '✗']]
  for (const [tono, icono] of pares) {
    expect(estado, tono).toMatch(new RegExp(`${tono}: '${icono}'`))
    expect(estado, tono).toMatch(new RegExp(`${tono}: 'estado-${tono}'`))
  }
  for (const [f, texto] of Object.entries(codigo)) {
    if (f !== './Estado.tsx') expect(texto, f).not.toMatch(/estado-(?:bien|marcha|atencion|fallo)/)
  }
})

// Hallazgo de la revisión del paso 4B: el nombre de un Emulador «no encontrado» (y su Estado) no se atenúa con opacidad.
test('la etiqueta de una casilla desactivada no lleva opacity (4,5:1)', () => {
  const m = css(BASE).match(/input:disabled\s*\+\s*label\s*{[^}]*}/)
  expect(m, 'regla de la etiqueta desactivada').not.toBeNull()
  expect(m![0]).not.toMatch(/opacity/)
  expect(m![0]).toMatch(/color:\s*var\(--tinta-3\)/)
})
