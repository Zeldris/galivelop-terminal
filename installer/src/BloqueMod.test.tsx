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
  expect(await screen.findByText('al día')).toBeTruthy()
  expect(screen.getAllByText('0.10.0')).toHaveLength(2)
  expect(screen.getByText('✓').textContent).toBe('✓')
  expect(screen.queryByRole('button')).toBeNull()
})

test('con actualización: instalada y publicada distintas y botón Actualizar', async () => {
  simular({ estado_mod: { estado: 'con_actualizacion', instalada: '0.9.0', publicada: '0.10.0' } })
  render(<BloqueMod t={t} />)
  expect(await screen.findByRole('button', { name: 'Actualizar' })).toBeTruthy()
  expect(screen.getByText('0.9.0')).toBeTruthy()
  expect(screen.getByText('0.10.0')).toBeTruthy()
  expect(screen.getByText('◌')).toBeTruthy()
})

// Q-70: la banda lleva cada cifra con su etiqueta (INSTALADA / PUBLICADA) y el titular con su rótulo.
test('banda: cada versión bajo su etiqueta y el titular con su rótulo invertido', async () => {
  simular({ estado_mod: { estado: 'con_actualizacion', instalada: '0.9.0', publicada: '0.10.0' } })
  render(<BloqueMod t={t} />)
  await screen.findByRole('button', { name: 'Actualizar' })
  expect(screen.getByText(t.mod.instalada).closest('div')!.textContent).toBe(`${t.mod.instalada}0.9.0`)
  expect(screen.getByText(t.mod.publicada).closest('div')!.textContent).toBe(`${t.mod.publicada}0.10.0`)
  const titular = screen.getByRole('heading', { level: 2 })
  expect(titular.textContent).toBe(`${t.mod.titular} ${t.mod.titularDestacado}`)
  expect(titular.querySelector('.destacado')!.textContent).toBe(t.mod.titularDestacado)
  // El antetítulo no es un título: es un párrafo que da nombre a la región y va antes del titular.
  const antetitulo = screen.getByText(t.mod.titulo)
  expect(antetitulo.tagName).toBe('P')
  expect(antetitulo.className).toContain('antetitulo')
  expect(screen.getByRole('region', { name: t.mod.titulo })).toBeTruthy()
  expect(screen.queryByRole('heading', { level: 1 })).toBeNull()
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
  // Relee el estado tras la orden y la pantalla final es la nueva: al día, sin botón (revisión 4B, 13).
  expect(invocar.mock.calls.filter(([c]) => c === 'estado_mod')).toHaveLength(2)
  expect(screen.getByText('al día')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Instalar' })).toBeNull()
})

// Revisión 4B, 3: con la relectura pendiente el botón sigue desactivado (el estado viejo no vale).
test('con la relectura pendiente tras la orden, el botón sigue desactivado', async () => {
  const relectura = pendiente<unknown>()
  let lecturas = 0
  simular({
    estado_mod: () => (++lecturas === 1 ? { estado: 'sin_instalar', publicada: '0.10.0' } : relectura.promesa),
    instalar_mod: null,
  })
  render(<BloqueMod t={t} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Instalar' }))
  await waitFor(() => expect(lecturas).toBe(2))
  expect((screen.getByRole('button', { name: 'Instalar' }) as HTMLButtonElement).disabled).toBe(true)
  await act(async () => relectura.resolver(ALDIA))
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Instalar' })).toBeNull())
})

// Revisión 4B, 1: Reintentar vuelve a leer; con `claude` ausente el texto no manda a un botón que no existe.
test('si la lectura inicial falla hay Reintentar, que vuelve a leer', async () => {
  let lecturas = 0
  simular({
    estado_mod: () => (++lecturas === 1 ? Promise.reject({ tipo: 'sin_claude', mensaje: 'x' }) : ALDIA),
  })
  render(<BloqueMod t={t} />)
  const alerta = await screen.findByRole('alert')
  expect(alerta.textContent).toContain(t.mod.sinClaude)
  expect(alerta.textContent).not.toContain('Instalar')
  fireEvent.click(screen.getByRole('button', { name: t.global.reintentar }))
  expect(await screen.findByText('al día')).toBeTruthy()
  expect(screen.queryByRole('alert')).toBeNull()
  expect(lecturas).toBe(2)
})

// Revisión 4B, 12: ● «comprobando» mientras llega la primera lectura.
test('mientras llega el estado se ve «comprobando» con ●', async () => {
  const espera = pendiente<unknown>()
  simular({ estado_mod: () => espera.promesa })
  render(<BloqueMod t={t} />)
  const estado = screen.getByRole('status')
  expect(estado.textContent).toContain(t.marcha.comprobando)
  expect(estado.textContent).toContain('●')
  await act(async () => espera.resolver(ALDIA))
  await waitFor(() => expect(screen.queryByText(t.marcha.comprobando)).toBeNull())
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
