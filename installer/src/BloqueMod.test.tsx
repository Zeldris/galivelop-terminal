import { invoke } from '@tauri-apps/api/core'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import BloqueMod from './BloqueMod'
import { ALDIA, pendiente, simular } from './simulacion'
import { diccionarios } from './textos'

vi.mock('@tauri-apps/api/core')
const t = diccionarios.es

// T7 criterio 5: muestra versiones y el botón que toca.
test('al día: las dos versiones, ✓ al día y ningún botón', async () => {
  simular({ estado_mod: ALDIA })
  render(<BloqueMod t={t} />)
  expect(await screen.findByText(/al día/)).toBeTruthy()
  expect(screen.getAllByText('Versión 0.10.0')).toHaveLength(2)
  expect(screen.getByText('✓').textContent).toBe('✓')
  expect(screen.queryByRole('button')).toBeNull()
})

test('con actualización: instalada y publicada distintas y botón Actualizar', async () => {
  simular({ estado_mod: { estado: 'con_actualizacion', instalada: '0.9.0', publicada: '0.10.0' } })
  render(<BloqueMod t={t} />)
  expect(await screen.findByRole('button', { name: 'Actualizar' })).toBeTruthy()
  expect(screen.getByText('Versión 0.9.0')).toBeTruthy()
  expect(screen.getByText('Versión 0.10.0')).toBeTruthy()
  expect(screen.getByText('◌')).toBeTruthy()
})

test('sin instalar: botón Instalar y la instalada sin dato', async () => {
  simular({ estado_mod: { estado: 'sin_instalar', publicada: '0.10.0' } })
  render(<BloqueMod t={t} />)
  expect(await screen.findByRole('button', { name: 'Instalar' })).toBeTruthy()
  expect(screen.getByText('sin dato')).toBeTruthy()
  expect(screen.getByText(/sin instalar/)).toBeTruthy()
})

test('sin `claude`: dice qué hacer y deja ver el mensaje de detalle (criterio 5, errores)', async () => {
  simular({ estado_mod: () => Promise.reject({ tipo: 'sin_claude', mensaje: 'claude: not found' }) })
  render(<BloqueMod t={t} />)
  const alerta = await screen.findByRole('alert')
  expect(alerta.textContent).toContain(t.global.estadoMod)
  expect(alerta.textContent).toContain(t.mod.sinClaude)
  expect(alerta.textContent).toContain('claude: not found')
  expect(alerta.textContent).toContain('✗')
})

test('versión no válida: el texto de su tipo y el mensaje', async () => {
  simular({ estado_mod: () => Promise.reject({ tipo: 'version_invalida', mensaje: 'la versión «x.y» no es semver' }) })
  render(<BloqueMod t={t} />)
  const alerta = await screen.findByRole('alert')
  expect(alerta.textContent).toContain(t.errores.version_invalida)
  expect(alerta.textContent).toContain('la versión «x.y» no es semver')
})

// T7 criterio 5: mientras corre una orden, botón desactivado y «en marcha»; luego su resultado con icono.
test('instalar: «en marcha» y botón desactivado mientras la promesa está pendiente, y luego ✓', async () => {
  const espera = pendiente<null>()
  let estado: unknown = { estado: 'sin_instalar', publicada: '0.10.0' }
  const invocar = simular({ estado_mod: () => estado, instalar_mod: () => espera.promesa })
  render(<BloqueMod t={t} />)
  const boton = (await screen.findByRole('button', { name: 'Instalar' })) as HTMLButtonElement
  fireEvent.click(boton)
  await screen.findByText(t.marcha.instalando)
  expect((screen.getByRole('button', { name: 'Instalar' }) as HTMLButtonElement).disabled).toBe(true)
  expect(screen.getByRole('status').textContent).toContain('●')
  estado = ALDIA
  await act(async () => espera.resolver(null))
  await waitFor(() => expect(screen.getByText(t.resultado.ok)).toBeTruthy())
  expect(invocar).toHaveBeenCalledWith('instalar_mod', undefined)
  expect(screen.queryByText(t.marcha.instalando)).toBeNull()
})

test('una orden que falla muestra ✗, su texto y el mensaje', async () => {
  simular({
    estado_mod: { estado: 'con_actualizacion', instalada: '0.9.0', publicada: '0.10.0' },
    actualizar_mod: () => Promise.reject({ tipo: 'orden_fallida', mensaje: 'exit 1: sin red' }),
  })
  render(<BloqueMod t={t} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Actualizar' }))
  const alerta = await screen.findByRole('alert')
  expect(alerta.textContent).toContain('✗')
  expect(alerta.textContent).toContain(t.errores.orden_fallida)
  expect(alerta.textContent).toContain('exit 1: sin red')
  expect(vi.mocked(invoke)).toHaveBeenCalledWith('actualizar_mod', undefined)
})
