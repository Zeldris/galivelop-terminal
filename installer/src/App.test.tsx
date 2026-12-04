import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import App from './App'
import { ALDIA, emulador, simular } from './simulacion'
import { diccionarios } from './textos'

vi.mock('@tauri-apps/api/core')

afterEach(() => vi.unstubAllGlobals())

const con = (lengua: string) => {
  vi.stubGlobal('navigator', { language: lengua })
  simular({ estado_mod: ALDIA, emuladores: [emulador('kitty')] })
}

// T7 criterio 6: el idioma sale del sistema y se ve en la pantalla y en <html lang>.
test('es-ES: pantalla en español y lang="es"', async () => {
  con('es-ES')
  render(<App />)
  expect(screen.getByRole('heading', { level: 1, name: 'Galivelop Terminal' })).toBeTruthy()
  expect(screen.getByRole('banner').textContent).toContain('Galivelop Terminal')
  expect(screen.getByRole('region', { name: diccionarios.es.mod.titulo })).toBeTruthy()
  expect(await screen.findByRole('heading', { name: diccionarios.es.temas.titulo })).toBeTruthy()
  expect(screen.getByRole('heading', { level: 2, name: `${diccionarios.es.mod.titular} ${diccionarios.es.mod.titularDestacado}` })).toBeTruthy()
  expect(document.documentElement.lang).toBe('es')
})

test('en-US y fr-FR: pantalla en inglés y lang="en"', async () => {
  for (const lengua of ['en-US', 'fr-FR']) {
    con(lengua)
    const { unmount } = render(<App />)
    expect(await screen.findByRole('heading', { name: 'Terminal themes' })).toBeTruthy()
    expect(await screen.findByText('up to date')).toBeTruthy()
    expect(document.documentElement.lang, lengua).toBe('en')
    unmount()
  }
})

test('la pantalla única tiene los dos bloques y los botones con nombre accesible', async () => {
  con('es-ES')
  render(<App />)
  await screen.findByRole('list', { name: diccionarios.es.temas.lista })
  expect(screen.getAllByRole('region')).toHaveLength(2)
  for (const n of ['Aplicar', 'Quitar']) expect(screen.getByRole('button', { name: n })).toBeTruthy()
})

// Q-70: el cambio de idioma de la cabecera cambia los textos y <html lang>, y no se guarda.
test('el cambio de idioma cambia los textos y document.documentElement.lang', async () => {
  con('es-ES')
  render(<App />)
  await screen.findByRole('heading', { name: diccionarios.es.temas.titulo })
  const grupo = screen.getByRole('group', { name: diccionarios.es.cabecera.idioma })
  const es = screen.getByRole('button', { name: 'Español' })
  const en = screen.getByRole('button', { name: 'English' })
  expect(grupo.contains(es) && grupo.contains(en)).toBe(true)
  expect(es.getAttribute('aria-pressed')).toBe('true')
  expect(en.getAttribute('aria-pressed')).toBe('false')

  fireEvent.click(en)
  expect(await screen.findByRole('heading', { name: diccionarios.en.temas.titulo })).toBeTruthy()
  expect(screen.getByRole('heading', { level: 2, name: `${diccionarios.en.mod.titular} ${diccionarios.en.mod.titularDestacado}` })).toBeTruthy()
  expect(screen.getByRole('region', { name: diccionarios.en.mod.titulo })).toBeTruthy()
  expect(screen.getByRole('group', { name: diccionarios.en.cabecera.idioma })).toBeTruthy()
  expect(document.documentElement.lang).toBe('en')
  expect(en.getAttribute('aria-pressed')).toBe('true')
  expect(es.getAttribute('aria-pressed')).toBe('false')
  expect(screen.queryByRole('heading', { name: diccionarios.es.temas.titulo })).toBeNull()

  fireEvent.click(es)
  expect(await screen.findByRole('heading', { name: diccionarios.es.temas.titulo })).toBeTruthy()
  expect(document.documentElement.lang).toBe('es')
})

test('el cambio de idioma no se guarda: un arranque nuevo vuelve al del sistema', async () => {
  con('en-US')
  const primera = render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'Español' }))
  expect(document.documentElement.lang).toBe('es')
  primera.unmount()
  render(<App />)
  expect(document.documentElement.lang).toBe('en')
  expect(screen.getByRole('button', { name: 'English' }).getAttribute('aria-pressed')).toBe('true')
})

// Revisión: el monograma no se anuncia (el nombre «Galivelop Terminal» va justo al lado, en el h1) y es solo el dibujo.
test('el monograma no se anuncia, no lleva texto y el h1 lleva el nombre; la jerarquía es h1 y luego h2', async () => {
  con('es-ES')
  const { container } = render(<App />)
  await screen.findByRole('list', { name: diccionarios.es.temas.lista })
  const logo = container.querySelector('svg.monograma')!
  expect(logo.getAttribute('aria-hidden')).toBe('true')
  expect(logo.getAttribute('role')).toBeNull()
  expect(logo.getAttribute('aria-label')).toBeNull()
  expect(logo.querySelector('text')).toBeNull()
  expect(logo.querySelector('path')!.getAttribute('d')).toBe('M0 0H100L128 28V128H0Z')
  expect(screen.queryByRole('img')).toBeNull()
  const niveles = screen.getAllByRole('heading').map((h) => [h.tagName, h.textContent])
  expect(niveles).toEqual([
    ['H1', 'Galivelop Terminal'],
    ['H2', `${diccionarios.es.mod.titular} ${diccionarios.es.mod.titularDestacado}`],
    ['H2', diccionarios.es.temas.titulo],
  ])
})
