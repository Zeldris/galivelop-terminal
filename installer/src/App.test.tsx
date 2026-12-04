import { render, screen } from '@testing-library/react'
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
  expect(await screen.findByRole('heading', { name: diccionarios.es.temas.titulo })).toBeTruthy()
  expect(screen.getByRole('heading', { name: diccionarios.es.mod.titulo })).toBeTruthy()
  expect(document.documentElement.lang).toBe('es')
})

test('en-US y fr-FR: pantalla en inglés y lang="en"', async () => {
  for (const lengua of ['en-US', 'fr-FR']) {
    con(lengua)
    const { unmount } = render(<App />)
    expect(await screen.findByRole('heading', { name: 'Terminal themes' })).toBeTruthy()
    expect(await screen.findByText(/up to date/)).toBeTruthy()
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
