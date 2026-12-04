import { expect, test } from 'vitest'

// Los archivos se leen del disco en tiempo de test con `import.meta.glob` (sin tipos de Node en el proyecto).
const rawCss = import.meta.glob('./estilos/*.css', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
const rawCodigo = import.meta.glob(
  ['./**/*.ts', './**/*.tsx', '!./**/*.test.ts', '!./**/*.test.tsx', '!./setupTests.ts'],
  { query: '?raw', import: 'default', eager: true },
) as Record<string, string>

const quitaComentarios = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '')
const estilos: Record<string, string> = Object.fromEntries(
  Object.entries(rawCss).map(([ruta, texto]) => [ruta.split('/').pop()!, quitaComentarios(texto)]),
)
const css = (f: string) => estilos[f]
const archivosCss = Object.keys(estilos)
const codigo: Record<string, string> = rawCodigo

const COLOR = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/gi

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
  const usados = css('tokens.css').match(COLOR) ?? []
  expect(usados.length).toBeGreaterThan(30)
  const fuera = usados.map((c) => c.toLowerCase()).filter((c) => !PERMITIDOS.has(c))
  expect(fuera).toEqual([])
})

test('ningún color fuera de tokens.css (CSS ni código)', () => {
  for (const f of archivosCss.filter((f) => f !== 'tokens.css')) expect(css(f).match(COLOR) ?? [], f).toEqual([])
  for (const [f, texto] of Object.entries(codigo)) expect(quitaComentarios(texto).match(COLOR) ?? [], f).toEqual([])
})

test('sin radios, sombras, degradados, desenfoques, animaciones ni transiciones', () => {
  for (const f of archivosCss) {
    const c = css(f)
    expect(c, f).not.toMatch(/border(?:-\w+)*-radius\s*:(?!\s*0\s*[;}])/)
    expect(c, f).not.toMatch(/box-shadow|text-shadow|drop-shadow|gradient|blur|backdrop-filter/)
    expect(c, f).not.toMatch(/animation|transition|@keyframes/)
  }
})

test('sin estilos en línea en los .tsx (la CSP style-src self los bloquea)', () => {
  const tsx = Object.entries(codigo).filter(([f]) => f.endsWith('.tsx'))
  expect(tsx.length).toBeGreaterThan(0)
  for (const [f, texto] of tsx) expect(texto, f).not.toMatch(/\bstyle\s*=/)
})

test('base.css usa solo tokens: ninguna medida suelta salvo 0, 100% y 1', () => {
  const sueltas = css('base.css').match(/(?<![\w-])\d*\.?\d+(?:px|rem|em)\b/g) ?? []
  expect(sueltas).toEqual([])
})
