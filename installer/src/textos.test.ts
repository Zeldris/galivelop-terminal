import { expect, test } from 'vitest'
import acciones from '../nucleo/src/acciones/mod.rs?raw'
import errores from '../nucleo/src/acciones/errores.rs?raw'
import lib from '../src-tauri/src/lib.rs?raw'
import { diccionarios, elegirIdioma, rellenar, textoDeError } from './textos'

function hojas(obj: unknown, ruta = ''): [string, unknown][] {
  if (typeof obj !== 'object' || obj === null) return [[ruta, obj]]
  return Object.entries(obj).flatMap(([k, v]) => hojas(v, ruta ? `${ruta}.${k}` : k))
}

const es = hojas(diccionarios.es)
const en = hojas(diccionarios.en)

test('español e inglés tienen exactamente las mismas claves', () => {
  expect(en.map(([k]) => k)).toEqual(es.map(([k]) => k))
  expect(es.length).toBeGreaterThan(40)
})

test('ningún texto está vacío', () => {
  for (const [clave, valor] of [...es, ...en]) {
    expect(typeof valor, clave).toBe('string')
    expect((valor as string).trim(), clave).not.toBe('')
  }
})

test('sin exclamaciones ni emojis; solo ✓ ● ◌ ✗ como símbolos', () => {
  for (const [clave, valor] of [...es, ...en]) {
    const texto = (valor as string).replace(/[✓●◌✗…]/g, '')
    expect(texto, clave).not.toMatch(/[!¡]/)
    expect(texto, clave).not.toMatch(/\p{Extended_Pictographic}|\p{Emoji_Presentation}/u)
  }
})

test('los huecos son los mismos en los dos idiomas', () => {
  const huecos = (t: unknown) => (String(t).match(/\{\w+\}/g) ?? []).sort()
  es.forEach(([clave, valor], i) => expect(huecos(en[i][1]), clave).toEqual(huecos(valor)))
})

test('el idioma sale del sistema: es* → español, lo demás → inglés', () => {
  for (const l of ['es-ES', 'es', 'es-MX', 'ES']) expect(elegirIdioma(l), l).toBe('es')
  for (const l of ['en-US', 'fr-FR', '', 'est', undefined, null]) expect(elegirIdioma(l), String(l)).toBe('en')
})

test('rellenar y textoDeError', () => {
  expect(rellenar('Versión {version}', { version: '1.2.3' })).toBe('Versión 1.2.3')
  expect(rellenar('{a} {b}', { a: 'x' })).toBe('x {b}')
  expect(textoDeError(diccionarios.es, 'sin_claude')).toBe(diccionarios.es.errores.sin_claude)
  expect(textoDeError(diccionarios.en, 'algo_nuevo')).toBe(diccionarios.en.errores.desconocido)
})

test('cada `tipo` de error que da Rust tiene su texto en los dos idiomas', () => {
  const tipos = new Set(
    [...(errores + lib + acciones).matchAll(/=> "([a-z_]+)"|ErrorComando::new\(\s*"([a-z_]+)"/g)].map((m) => m[1] ?? m[2]),
  )
  expect(tipos.size).toBeGreaterThanOrEqual(12)
  expect(tipos).toContain('emulador_no_encontrado')
  expect(tipos).toContain('emulador_desconocido')
  for (const idioma of ['es', 'en'] as const) {
    for (const tipo of tipos) expect(Object.keys(diccionarios[idioma].errores), tipo).toContain(tipo)
  }
})
