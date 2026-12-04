import { parseSync } from 'vite'
import { expect, test } from 'vitest'

// Los archivos se leen del disco en tiempo de test con `import.meta.glob` (sin tipos de Node en el proyecto).
const rawCss = import.meta.glob('./**/*.css', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
const rawCodigo = import.meta.glob(
  ['./**/*.ts', './**/*.tsx', '!./**/*.test.ts', '!./**/*.test.tsx', '!./setupTests.ts'],
  { query: '?raw', import: 'default', eager: true },
) as Record<string, string>
const rawHtml = import.meta.glob('../index.html', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

const quitaComentarios = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '')

// La retícula del papel cuadriculado (Portal base.css:219-228) es el único degradado admitido: dos líneas de 1 px con
// corte duro, en una regla con nombre y con este texto exacto. Cualquier otro `linear-gradient`, o este en otra regla,
// sigue rechazado.
// Anclada al inicio de regla (principio del archivo o tras `}` o `;`): `.x .papel-cuadriculado {…}` no cuenta. Y solo en
// base.css: en cualquier otro CSS el degradado sigue rechazado.
const REGLA_RETICULA =
  /(^|[};])(\s*)\.papel-cuadriculado\s*{\s*background-image:\s*linear-gradient\(var\(--reticula\) 1px, transparent 1px\),\s*linear-gradient\(90deg, var\(--reticula\) 1px, transparent 1px\);\s*background-size:\s*var\(--paso-reticula\) var\(--paso-reticula\);\s*}/
const sinReticula = (c: string) => c.replace(REGLA_RETICULA, '$1$2')
const sinReticulaEn = (ruta: string, c: string) => (ruta.endsWith('estilos/base.css') ? sinReticula(c) : c)

const estilos: Record<string, string> = Object.fromEntries(
  Object.entries(rawCss).map(([ruta, texto]) => [ruta.replace(/^\.\//, ''), sinReticulaEn(ruta, quitaComentarios(texto))]),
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

// Colores de tokens.css, token a token: [claro, oscuro] (minúsculas). Lo que el bloque oscuro no cambia vale igual en
// los dos. Cada grupo dice de dónde salen sus valores.
const PERMITIDOS: Record<string, [string, string]> = {
  // docs/marca.md, acento índigo: vivo, claro, hondo.
  '--acento': ['#5341c9', '#8f82ee'],
  '--acento-vivo': ['#6c5ce7', '#6c5ce7'],
  '--foco': ['#5341c9', '#8f82ee'],
  '--banda': ['#5341c9', '#5341c9'],
  // docs/marca.md, paleta de terminal: fondo, tinta, alga y filete, oscuro y claro (el Portal coincide en fondo, filete
  // y tinta). `--sobre-acento` en oscuro es el fondo.
  '--fondo': ['#fbfcfd', '#0d171e'],
  '--tinta': ['#13212b', '#e6eef3'],
  '--alga': ['#5d7a6a', '#8fb09e'],
  '--filete': ['#b9cbd6', '#2b3d49'],
  '--sobre-acento': ['#ffffff', '#0d171e'],
  // docs/marca.md, Estado: verde, celeste, ámbar y magenta, oscuro y claro.
  '--estado-bien': ['#2e7d57', '#3fb27f'],
  '--estado-marcha': ['#0072a8', '#1aa6df'],
  '--estado-atencion': ['#8a5a00', '#e0a526'],
  '--estado-fallo': ['#a3135f', '#e0559a'],
  // Portal-Galivelop/docs/marca.md (resumido en el encargo): panel, plano interior, borde de campo, texto secundario
  // y terciario, claro y oscuro; el blanco sobre la banda.
  '--panel': ['#ffffff', '#111f29'],
  '--plano': ['#f1f6f9', '#16242e'],
  '--borde-campo': ['#6f8696', '#6b8798'],
  '--tinta-2': ['#4a5c69', '#9fb2bf'],
  '--tinta-3': ['#5a6d7a', '#7d919e'],
  '--sobre-banda': ['#ffffff', '#ffffff'],
  // Portal-Galivelop `src/estilos/base.css:120` y `:158`: las líneas de la retícula del papel, claro y oscuro.
  '--reticula': ['#eef3f6', '#121e27'],
}

const BLOQUE_OSCURO = /@media\s*\(prefers-color-scheme:\s*dark\)\s*{\s*:root\s*{([^{}]*)}\s*}/
const BLOQUE_CLARO = /(^|[};])\s*:root\s*{([^{}]*)}/
const DECLARACION_TOKEN = /(--[\w-]+)\s*:\s*([^;{}]*)/g
const tieneColor = (v: string) => v.match(COLOR) !== null

// Fallos de los colores de una hoja de tokens (sin comentarios) contra el mapa token → [claro, oscuro].
function fallosDeColores(texto: string, mapa: Record<string, [string, string]>): string[] {
  const fallos: string[] = []
  const mOscuro = BLOQUE_OSCURO.exec(texto)
  const sinOscuro = mOscuro ? texto.replace(mOscuro[0], '') : texto
  const mClaro = BLOQUE_CLARO.exec(sinOscuro)
  if (!mClaro) fallos.push('falta el bloque :root')
  if (!mOscuro) fallos.push('falta el bloque :root oscuro')
  const resto = mClaro ? sinOscuro.replace(mClaro[0], mClaro[1]) : sinOscuro
  for (const c of resto.match(COLOR) ?? []) fallos.push(`color fuera de los dos bloques: ${c}`)
  for (const [, token] of resto.matchAll(DECLARACION_TOKEN)) {
    if (token in mapa) fallos.push(`${token} redeclarado fuera de los dos bloques`)
  }
  const lee = (cuerpo: string, modo: string) => {
    const valores = new Map<string, string>()
    for (const [, token, valor] of cuerpo.matchAll(DECLARACION_TOKEN)) {
      if (valores.has(token) && (token in mapa || tieneColor(valor))) fallos.push(`${token} repetido en ${modo}`)
      valores.set(token, valor.trim().toLowerCase())
    }
    // Un color en el bloque que no sea el valor de un token (`background: #fff`) no lo ve el mapa.
    for (const c of cuerpo.replace(DECLARACION_TOKEN, '').match(COLOR) ?? []) {
      fallos.push(`color sin token en ${modo}: ${c}`)
    }
    return valores
  }
  const claros = lee(mClaro?.[2] ?? '', 'claro')
  const cambios = lee(mOscuro?.[1] ?? '', 'oscuro')
  const modos: [string, Map<string, string>, number][] = [
    ['claro', claros, 0],
    ['oscuro', new Map([...claros, ...cambios]), 1],
  ]
  for (const [modo, valores, i] of modos) {
    for (const [token, par] of Object.entries(mapa)) {
      const valor = valores.get(token)
      if (valor === undefined) fallos.push(`falta ${token} en ${modo}`)
      else if (valor !== par[i]) fallos.push(`${token} en ${modo} es ${valor}, no ${par[i]}`)
    }
    for (const [token, valor] of valores) {
      if (!(token in mapa) && tieneColor(valor)) fallos.push(`${token} tiene color en ${modo} y no está en el mapa`)
    }
  }
  return [...new Set(fallos)]
}

test('cada token de color de tokens.css tiene su valor claro y oscuro de marca.md o del Portal', () => {
  expect(fallosDeColores(css(TOKENS), PERMITIDOS)).toEqual([])
})

const MAPA_MUESTRA: Record<string, [string, string]> = { '--a': ['#111111', '#222222'], '--b': ['#333333', '#333333'] }
const hoja = (claros: string, oscuros: string, fuera = '') =>
  `:root { color-scheme: light; ${claros} } @media (prefers-color-scheme: dark) { :root { color-scheme: dark; ${oscuros} } } ${fuera}`
const BIEN_CLARO = '--a: #111111; --b: #333333; --esp: 4px;'

test('la hoja de muestra pasa el mapa, también con mayúsculas', () => {
  expect(fallosDeColores(hoja(BIEN_CLARO, '--a: #222222;'), MAPA_MUESTRA)).toEqual([])
  const mayusculas = hoja('--a: #111111; --b: #ABCDEF;', '--a: #222222;')
  expect(fallosDeColores(mayusculas, { ...MAPA_MUESTRA, '--b': ['#abcdef', '#abcdef'] })).toEqual([])
})

test.each([
  ['otro color permitido en claro', hoja('--a: #333333; --b: #333333;', '--a: #222222;'), '--a en claro es #333333, no #111111'],
  ['otro color permitido en oscuro', hoja(BIEN_CLARO, '--a: #333333;'), '--a en oscuro es #333333, no #222222'],
  ['claro y oscuro cambiados', hoja('--a: #222222; --b: #333333;', '--a: #111111;'), '--a en oscuro es #111111, no #222222'],
  ['sin el cambio oscuro', hoja(BIEN_CLARO, ''), '--a en oscuro es #111111, no #222222'],
  ['cambio oscuro que sobra', hoja(BIEN_CLARO, '--a: #222222; --b: #222222;'), '--b en oscuro es #222222, no #333333'],
  ['token sustituido por var()', hoja('--a: #111111; --b: var(--a);', '--a: #222222;'), '--b en claro es var(--a), no #333333'],
  ['token que falta', hoja('--a: #111111;', '--a: #222222;'), 'falta --b en claro'],
  ['token solo en oscuro', hoja('--a: #111111;', '--a: #222222; --b: #333333;'), 'falta --b en claro'],
  ['token con color fuera del mapa', hoja(`${BIEN_CLARO} --c: #111111;`, '--a: #222222;'), '--c tiene color en claro y no está en el mapa'],
  ['función de color fuera del mapa', hoja(BIEN_CLARO, '--a: #222222; --c: rgb(0 0 0);'), '--c tiene color en oscuro y no está en el mapa'],
  ['token repetido', hoja(`--a: #333333; ${BIEN_CLARO}`, '--a: #222222;'), '--a repetido en claro'],
  ['color sin token', hoja(`${BIEN_CLARO} background: #111111;`, '--a: #222222;'), 'color sin token en claro: #111111'],
  ['color en otra regla', hoja(BIEN_CLARO, '--a: #222222;', '.x { color: #111111; }'), 'color fuera de los dos bloques: #111111'],
  ['segundo :root', hoja(BIEN_CLARO, '--a: #222222;', ':root { --c: #111111; }'), 'color fuera de los dos bloques: #111111'],
  ['otro @media', hoja(BIEN_CLARO, '--a: #222222;', '@media print { :root { --c: #111111; } }'), 'color fuera de los dos bloques: #111111'],
  ['redeclaración sin color', hoja(BIEN_CLARO, '--a: #222222;', ':root { --a: var(--b); }'), '--a redeclarado fuera de los dos bloques'],
  ['sin bloque oscuro', `:root { ${BIEN_CLARO} }`, 'falta el bloque :root oscuro'],
  ['sin bloque claro', '@media (prefers-color-scheme: dark) { :root { --a: #222222; } }', 'falta el bloque :root'],
])('el mapa de colores rechaza: %s', (_caso, texto, motivo) => {
  expect(fallosDeColores(texto, MAPA_MUESTRA)).toContain(motivo)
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

// Q-70: la retícula es la excepción de los degradados, y solo ella.
test('la retícula del papel está en base.css y es el único degradado', () => {
  const crudo = quitaComentarios(rawCss['./estilos/base.css'])
  expect(crudo.match(REGLA_RETICULA), 'regla .papel-cuadriculado').not.toBeNull()
  expect(crudo.match(/gradient/g)).toHaveLength(2)
  expect(css(BASE)).not.toMatch(/gradient/)
})

test('la excepción de la retícula no deja pasar otros degradados', () => {
  const reticula =
    '.papel-cuadriculado { background-image: linear-gradient(var(--reticula) 1px, transparent 1px), linear-gradient(90deg, var(--reticula) 1px, transparent 1px); background-size: var(--paso-reticula) var(--paso-reticula); }'
  // La misma retícula en la regla con nombre pasa.
  expect(sinReticula(reticula)).not.toMatch(/gradient/)
  // Un degradado suave, en esa regla o en otra, no pasa.
  expect(sinReticula('.papel-cuadriculado { background-image: linear-gradient(var(--acento), var(--fondo)); }')).toMatch(/gradient/)
  expect(sinReticula(reticula.replace(' 1px,', ' 12px,'))).toMatch(/gradient/)
  expect(sinReticula(reticula.replace('.papel-cuadriculado', '.banda'))).toMatch(/gradient/)
  // Anclada: la misma regla bajo otro selector (`.x .papel-cuadriculado`) no pasa, y tras otra regla sí.
  expect(sinReticula(reticula.replace('.papel-cuadriculado', '.banda .papel-cuadriculado'))).toMatch(/gradient/)
  expect(sinReticula(`.a { color: var(--tinta); } ${reticula}`)).not.toMatch(/gradient/)
  expect(sinReticula(`@import 'x'; ${reticula}`)).not.toMatch(/gradient/)
})

test('la excepción de la retícula solo vale en base.css', () => {
  const reticula =
    '.papel-cuadriculado { background-image: linear-gradient(var(--reticula) 1px, transparent 1px), linear-gradient(90deg, var(--reticula) 1px, transparent 1px); background-size: var(--paso-reticula) var(--paso-reticula); }'
  expect(sinReticulaEn('estilos/base.css', reticula)).not.toMatch(/gradient/)
  expect(sinReticulaEn('estilos/tokens.css', reticula)).toMatch(/gradient/)
  expect(sinReticulaEn('estilos/otra.css', reticula)).toMatch(/gradient/)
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

// Una declaración `propiedad: valor` (la acaba `;`, `}` o el final): un selector como `a:hover {` no lo es.
const DECLARACION = /(?<=^|[;{}])\s*(-?[a-z][\w-]*)\s*:([^;{}]*)(?=[;}]|$)/gi

// `polygon(…)` solo y entero: el paréntesis que abre es el que cierra al final.
function esPoligono(valor: string): boolean {
  if (!/^polygon\(.*\)$/is.test(valor)) return false
  let nivel = 0
  for (let i = valor.indexOf('('); i < valor.length; i++) {
    if (valor[i] === '(') nivel++
    else if (valor[i] === ')' && --nivel === 0) return i === valor.length - 1
  }
  return false
}

// Lo que recorta o tiñe fuera del chaflán, y el desplazamiento animado (docs/marca.md: sin desenfoques ni movimiento).
function propiedadesProhibidas(texto: string): string[] {
  const fallos: string[] = []
  for (const [, nombre, crudo] of texto.matchAll(DECLARACION)) {
    const propiedad = nombre.toLowerCase().replace(/^-(?:webkit|moz|ms|o)-/, '')
    const valor = crudo.replace(/!\s*important/i, '').trim()
    if (propiedad === 'clip-path') {
      if (valor.toLowerCase() !== 'none' && !esPoligono(valor)) fallos.push(`clip-path que no es polygon() ni none: ${valor}`)
    } else if (propiedad === 'filter' || propiedad === 'scroll-behavior') fallos.push(`propiedad ${propiedad}`)
    else if (propiedad === 'mask' || propiedad.startsWith('mask-')) fallos.push(`propiedad ${propiedad}`)
  }
  return fallos
}

test('ningún CSS lleva clip-path que no sea polygon() o none, filter, mask ni scroll-behavior', () => {
  for (const f of archivosCss) expect(propiedadesProhibidas(css(f)), f).toEqual([])
})

test.each([
  ['.a { clip-path: circle(50%); }', 'clip-path que no es polygon() ni none: circle(50%)'],
  ['.a { clip-path: inset(0 round 4px) }', 'clip-path que no es polygon() ni none: inset(0 round 4px)'],
  ['.a { CLIP-PATH: url(#x); }', 'clip-path que no es polygon() ni none: url(#x)'],
  ['.a { clip-path: var(--recorte); }', 'clip-path que no es polygon() ni none: var(--recorte)'],
  ['.a { -webkit-clip-path: ellipse(1px 1px) }', 'clip-path que no es polygon() ni none: ellipse(1px 1px)'],
  ['.a { clip-path: polygon(0 0) circle(1px); }', 'clip-path que no es polygon() ni none: polygon(0 0) circle(1px)'],
  ['.a { filter: grayscale(1); }', 'propiedad filter'],
  ['.a{color:var(--tinta);FILTER:none}', 'propiedad filter'],
  ['.a { -webkit-filter: invert(1) }', 'propiedad filter'],
  ['.a { mask: url(x.svg); }', 'propiedad mask'],
  ['.a { -webkit-mask-image: url(x.svg); }', 'propiedad mask-image'],
  ['html { scroll-behavior: smooth; }', 'propiedad scroll-behavior'],
  ['@media (min-width: 0) { html { scroll-behavior: auto } }', 'propiedad scroll-behavior'],
])('CSS prohibido: %s', (texto, motivo) => {
  expect(propiedadesProhibidas(texto)).toEqual([motivo])
})

test.each([
  '.a { clip-path: none; }',
  '.a { clip-path: none !important }',
  '.a { clip-path: polygon(0 0, calc(100% - var(--c)) 0, 100% var(--c), 100% 100%, 0 100%); }',
  '.a { --filter: 1; --mask: 2; }',
  '.filter:hover, a.mask:focus { color: var(--tinta); }',
  '.a { color: var(--filter); }',
])('CSS admitido: %s', (texto) => {
  expect(propiedadesProhibidas(texto)).toEqual([])
})

type Nodo = { type: string; [clave: string]: unknown }
const esNodo = (x: unknown): x is Nodo => typeof x === 'object' && x !== null && typeof (x as Nodo).type === 'string'
const textoFijo = (n: unknown): string | undefined => {
  if (!esNodo(n)) return undefined
  if (n.type === 'Literal') return typeof n.value === 'string' ? n.value : undefined
  const trozos = n.type === 'TemplateLiteral' ? (n.quasis as { value: { cooked: string } }[]) : []
  return trozos.length === 1 ? trozos[0].value.cooked : undefined
}
const nombreDe = (n: unknown) => (esNodo(n) && typeof n.name === 'string' ? n.name : undefined)
const propiedadDe = (n: unknown) =>
  esNodo(n) && n.type === 'MemberExpression' ? (n.computed ? textoFijo(n.property) : nombreDe(n.property)) : undefined

// Estilos en línea en un .ts o .tsx, mirando el árbol sintáctico: así no cuentan los comentarios, los textos ni la
// expansión de objetos o listas (`{ ...a }`, `[...m]`), solo la de props en JSX.
function estilosEnLinea(ruta: string, fuente: string): string[] {
  const { program, errors } = parseSync(ruta, fuente)
  if (errors.length > 0) return [`no se puede analizar: ${errors[0].message}`]
  const fallos: string[] = []
  const mira = (x: unknown): void => {
    if (Array.isArray(x)) return x.forEach(mira)
    if (typeof x !== 'object' || x === null) return
    const n = x as Nodo
    if (n.type === 'JSXAttribute' && nombreDe(n.name) === 'style') fallos.push('atributo style')
    if (n.type === 'JSXOpeningElement' && nombreDe(n.name) === 'style') fallos.push('elemento <style>')
    if (n.type === 'JSXSpreadAttribute') fallos.push('expansión de props en JSX')
    if ([nombreDe(n), textoFijo(n)].includes('dangerouslySetInnerHTML')) fallos.push('dangerouslySetInnerHTML')
    if (propiedadDe(n) === 'style') fallos.push('.style desde código')
    if (n.type === 'CallExpression') {
      const metodo = propiedadDe(n.callee)
      const posicion = metodo === 'setAttribute' ? 0 : metodo === 'setAttributeNS' ? 1 : -1
      if (posicion >= 0 && textoFijo((n.arguments as unknown[])[posicion])?.toLowerCase() === 'style')
        fallos.push("setAttribute('style')")
    }
    Object.values(n).forEach(mira)
  }
  mira(program)
  return [...new Set(fallos)]
}

// index.html no es código: ahí basta con el texto.
const estilosEnHtml = (texto: string) => texto.match(/\bstyle\s*=|<style\b/gi) ?? []

test('sin estilos en línea en los .ts, .tsx ni en index.html (la CSP style-src self los bloquea)', () => {
  const marcados = Object.entries(codigo)
  expect(marcados.filter(([f]) => f.endsWith('.tsx')).length).toBeGreaterThan(1)
  expect(marcados.filter(([f]) => f.endsWith('.ts')).length).toBeGreaterThan(1)
  expect(marcados.filter(([f]) => f.endsWith('.html'))).toHaveLength(1)
  for (const [f, texto] of marcados) expect(f.endsWith('.html') ? estilosEnHtml(texto) : estilosEnLinea(f, texto), f).toEqual([])
})

test.each([
  ['a.tsx', 'export const A = () => <p style={{ top: 0 }} />', 'atributo style'],
  ['a.tsx', 'export const A = () => <style>{x}</style>', 'elemento <style>'],
  ['a.ts', "el.style.color = x", '.style desde código'],
  ['a.ts', "el.style = x", '.style desde código'],
  ['a.ts', "el?.style.setProperty('top', x)", '.style desde código'],
  ['a.ts', "Object.assign(el.style, x)", '.style desde código'],
  ['a.ts', "el['style'].top = x", '.style desde código'],
  ['a.tsx', 'export const A = () => <p ref={(e) => { e!.style.top = x }} />', '.style desde código'],
  ['a.ts', "el.setAttribute('style', x)", "setAttribute('style')"],
  ['a.ts', 'el?.setAttribute(\n  "STYLE",\n  x,\n)', "setAttribute('style')"],
  ['a.ts', "el.setAttribute(`style`, x)", "setAttribute('style')"],
  ['a.ts', "el.setAttributeNS(null, 'style', x)", "setAttribute('style')"],
  ['a.tsx', 'export const A = () => <p dangerouslySetInnerHTML={{ __html: x }} />', 'dangerouslySetInnerHTML'],
  ['a.ts', "const p = { dangerouslySetInnerHTML: { __html: x } }", 'dangerouslySetInnerHTML'],
  ['a.ts', "const p = { 'dangerouslySetInnerHTML': x }", 'dangerouslySetInnerHTML'],
  ['a.tsx', 'export const A = (props: object) => <p {...props} />', 'expansión de props en JSX'],
  ['a.tsx', 'export const A = () => <B a="1" {...{ b: 2 }}>x</B>', 'expansión de props en JSX'],
  ['a.ts', 'const = ', 'no se puede analizar'],
])('estilo en línea en %s: %s', (ruta, fuente, motivo) => {
  const fallos = estilosEnLinea(ruta, fuente)
  expect(fallos).toHaveLength(1)
  expect(fallos[0]).toContain(motivo)
})

test.each([
  ['a.ts', 'const a = { ...b, c: [...d] }; f(...e)'],
  ['a.tsx', 'export const A = () => <p title={f({ ...b })}>{[...m, x].filter(Boolean)}</p>'],
  ['a.ts', "// el.style.top, {...props}\n/* dangerouslySetInnerHTML */ const t = 'x.style = 1'"],
  ['a.ts', 'const s = x.styles; const t = x.estilo; const style = 1'],
  ['a.ts', "el.setAttribute('data-style', x); el.setAttribute(nombre, 'style')"],
  ['a.ts', "type T = Props['style']; interface P { style: string }"],
])('código sin estilos en línea en %s: %s', (ruta, fuente) => {
  expect(estilosEnLinea(ruta, fuente)).toEqual([])
})

test('index.html: el atributo style y el elemento <style> se rechazan', () => {
  expect(estilosEnHtml('<div style="top:0">')).toEqual(['style='])
  expect(estilosEnHtml('<STYLE>p{}</STYLE>')).toEqual(['<STYLE'])
  expect(estilosEnHtml('<link rel="stylesheet" href="a.css">')).toEqual([])
})

// Toda unidad de longitud de CSS (absolutas, relativas a la letra, a la ventana y al contenedor). Los porcentajes, los
// ángulos y los números sin unidad no son longitudes.
const LONGITUD =
  /(?<![\w.#-])[+-]?(?:\d*\.)?\d+(?:e[+-]?\d+)?(?:px|cm|mm|q|in|pt|pc|r?(?:em|ex|ch|cap|ic|lh)|[sld]?v(?:w|h|i|b|min|max)|cq(?:w|h|i|b|min|max))(?![\w-])/gi
const longitudesSueltas = (texto: string) => texto.match(LONGITUD) ?? []

test('base.css usa solo tokens: ninguna longitud suelta, tampoco negativa', () => {
  expect(longitudesSueltas(css(BASE))).toEqual([])
})

test.each([
  ...'px cm mm Q in pt pc em ex ch cap ic lh rem rex rch rcap ric rlh vw vh vi vb vmin vmax svh lvw dvh dvmin cqw cqh cqi cqb cqmin cqmax'
    .split(' ')
    .map((u): [string, string] => [`.a { width: 3${u}; }`, `3${u}`]),
  ['.a { margin: -4px; }', '-4px'],
  ['.a { margin:-.5em }', '-.5em'],
  ['.a { top: +2PX; }', '+2PX'],
  ['.a { top: calc(100% - 1.5rem); }', '1.5rem'],
  ['.a { top: calc(var(--x) * 1) ; left: calc(-3ch) }', '-3ch'],
  ['.a { width: 1e3px }', '1e3px'],
  ['.a { width: 0px }', '0px'],
  ['@media (max-width: 600px) {}', '600px'],
])('longitud suelta en %s', (texto, medida) => {
  expect(longitudesSueltas(texto)).toEqual([medida])
})

test.each([
  '.a { margin: 0; line-height: 1; width: 100%; transform-origin: 0 50%; }',
  '.a { top: calc(-1 * var(--grosor-filete)); width: calc(var(--c) * 1.4142); transform: rotate(45deg); }',
  '.a { padding: var(--esp-12) var(--x-2em); grid-template-columns: 1fr; }',
  '.h2 .esp-4px { order: 2 }',
])('sin longitudes sueltas en %s', (texto) => {
  expect(longitudesSueltas(texto)).toEqual([])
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

// Q-70, contraste de lo que va sobre la banda índigo: los números de tokens.css, medidos aquí con la fórmula de WCAG.
const bloque = (texto: string) =>
  Object.fromEntries([...texto.matchAll(/(--[\w-]+)\s*:\s*(#[0-9a-f]{6})\b/gi)].map((m) => [m[1], m[2].toLowerCase()]))
const claro = bloque(/:root\s*{([^}]*)}/.exec(css(TOKENS))![1])
const oscuro = { ...claro, ...bloque(/prefers-color-scheme:\s*dark\)\s*{\s*:root\s*{([^}]*)}/.exec(css(TOKENS))![1]) }
const luz = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const [r, g, b] = c.map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contraste = (a: string, b: string) => {
  const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

test.each([
  ['claro', claro],
  ['oscuro', oscuro],
])('banda índigo en %s: texto y botón a 4,5:1, chip legible y borde del chip visible', (_modo, v) => {
  expect(v['--banda']).toBe('#5341c9')
  expect(contraste(v['--sobre-banda'], v['--banda'])).toBeGreaterThanOrEqual(4.5)
  expect(contraste(v['--banda'], v['--sobre-banda'])).toBeGreaterThanOrEqual(4.5)
  for (const e of ['bien', 'marcha', 'atencion', 'fallo'])
    expect(contraste(v[`--estado-${e}`], v['--panel']), e).toBeGreaterThanOrEqual(4.5)
  expect(contraste(v['--tinta'], v['--panel'])).toBeGreaterThanOrEqual(4.5)
  expect(contraste(v['--sobre-banda'], v['--banda'])).toBeGreaterThanOrEqual(3)
  expect(contraste(v['--fondo'], v['--tinta']), 'rótulo').toBeGreaterThanOrEqual(4.5)
  expect(contraste(v['--acento-vivo'], v['--panel']), 'monograma').toBeGreaterThanOrEqual(3)
})

// Revisión: el principal desactivado de la banda gana en especificidad al `button:disabled` general; tiene su propia regla.
test('el principal desactivado de la banda cierra el chaflán con el filete, sin opacidad, y su texto llega a 4,5:1', () => {
  const regla = css(BASE).match(/\.banda button\.principal:disabled\s*{[^}]*}/)
  expect(regla, 'regla .banda button.principal:disabled').not.toBeNull()
  expect(regla![0]).toMatch(/--borde-boton:\s*var\(--filete\)/)
  expect(regla![0]).toMatch(/opacity:\s*1\s*;/)
  expect(regla![0]).toMatch(/background:\s*var\(--plano\)/)
  expect(regla![0]).toMatch(/color:\s*var\(--tinta-3\)/)
  for (const v of [claro, oscuro]) expect(contraste(v['--tinta-3'], v['--plano'])).toBeGreaterThanOrEqual(4.5)
})
