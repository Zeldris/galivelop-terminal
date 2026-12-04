import { invoke } from '@tauri-apps/api/core'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import BloqueTemas from './BloqueTemas'
import { emulador, pendiente, simular } from './simulacion'
import { diccionarios } from './textos'

vi.mock('@tauri-apps/api/core')
const t = diccionarios.es

const LISTA = [
  emulador('kitty'),
  emulador('konsole', { nombre: 'Konsole', estado: 'aplicado' }),
  emulador('alacritty', { estado: 'no_encontrado' }),
  emulador('konsole-flatpak-org.kde.konsole', { nombre: 'Konsole', flatpak: true }),
  emulador('windows-terminal-preview', { nombre: 'Windows Terminal', preview: true }),
  emulador('gnome-terminal', {
    error: { tipo: 'config_ilegible', mensaje: 'copia ilegible: /tmp/x' },
  }),
]
const casilla = (id: string) => screen.getByRole('checkbox', { name: id }) as HTMLInputElement
const boton = (n: string) => screen.getByRole('button', { name: n }) as HTMLButtonElement
const cargada = async () => {
  render(<BloqueTemas t={t} />)
  await screen.findByRole('list', { name: t.temas.lista })
}

// T7 criterio 5: un emulador no encontrado no tiene casilla activa; estados con su icono; flatpak y Preview.
test('lista: encontrado, aplicado, no encontrado (casilla desactivada), flatpak y Preview', async () => {
  simular({ emuladores: LISTA })
  await cargada()
  expect(screen.getAllByRole('checkbox')).toHaveLength(6)
  expect(casilla('alacritty').disabled).toBe(true)
  expect(casilla('kitty').disabled).toBe(false)
  const lista = screen.getByRole('list', { name: t.temas.lista })
  const filas = within(lista).getAllByRole('listitem')
  expect(filas[2].textContent).toContain('◌')
  expect(filas[2].textContent).toContain(t.temas.noEncontrado)
  expect(filas[1].textContent).toContain('✓')
  expect(filas[1].textContent).toContain(t.temas.aplicado)
  expect(filas[3].textContent).toContain('(flatpak)')
  expect(filas[4].textContent).toContain('Preview')
})

test('el error de un emulador (copia ilegible) se ve en su fila con su mensaje', async () => {
  simular({ emuladores: LISTA })
  await cargada()
  const fila = screen.getByRole('checkbox', { name: 'gnome-terminal' }).closest('li')!
  expect(fila.textContent).toContain('✗')
  expect(fila.textContent).toContain(t.errores.config_ilegible)
  expect(fila.textContent).toContain('copia ilegible: /tmp/x')
})

test('las notas fijas: Windows Terminal, Konsole y ventanas nuevas', async () => {
  simular({ emuladores: LISTA })
  await cargada()
  for (const n of [t.temas.notas.windowsTerminal, t.temas.notas.konsole, t.temas.notas.ventanasNuevas])
    expect(screen.getByText(n)).toBeTruthy()
})

test('sin Windows Terminal ni Konsole, solo la nota de ventanas nuevas', async () => {
  simular({ emuladores: [emulador('kitty')] })
  await cargada()
  expect(screen.queryByText(t.temas.notas.windowsTerminal)).toBeNull()
  expect(screen.queryByText(t.temas.notas.konsole)).toBeNull()
  expect(screen.getByText(t.temas.notas.ventanasNuevas)).toBeTruthy()
})

test('Aplicar manda los ids marcados y el modo elegido; sin marcar, está desactivado', async () => {
  const invocar = simular({ emuladores: LISTA, aplicar_tema: [] })
  await cargada()
  expect(boton('Aplicar').disabled).toBe(true)
  fireEvent.click(casilla('kitty'))
  fireEvent.click(casilla('Konsole'))
  fireEvent.click(screen.getByRole('radio', { name: 'claro' }))
  fireEvent.click(boton('Aplicar'))
  await waitFor(() => expect(invocar).toHaveBeenCalledWith('aplicar_tema', { ids: ['kitty', 'konsole'], modo: 'claro' }))
})

test('el modo por defecto es oscuro', async () => {
  const invocar = simular({ emuladores: LISTA, aplicar_tema: [] })
  await cargada()
  fireEvent.click(casilla('kitty'))
  fireEvent.click(boton('Aplicar'))
  await waitFor(() => expect(invocar).toHaveBeenCalledWith('aplicar_tema', { ids: ['kitty'], modo: 'oscuro' }))
})

// T7 criterio 5: Quitar pide confirmación con el aviso.
test('Quitar pide confirmación con el aviso y solo llama a quitar_tema al confirmar', async () => {
  const invocar = simular({ emuladores: LISTA, quitar_tema: [] })
  await cargada()
  fireEvent.click(casilla('Konsole'))
  fireEvent.click(boton('Quitar'))
  expect(screen.getByRole('alertdialog').textContent).toContain(t.temas.avisoQuitar)
  expect(invocar).not.toHaveBeenCalledWith('quitar_tema', expect.anything())
  fireEvent.click(boton('Cancelar'))
  expect(screen.queryByRole('alertdialog')).toBeNull()
  expect(invocar).not.toHaveBeenCalledWith('quitar_tema', expect.anything())
  fireEvent.click(boton('Quitar'))
  fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Quitar' }))
  await waitFor(() => expect(invocar).toHaveBeenCalledWith('quitar_tema', { ids: ['konsole'] }))
})

// T7 criterio 5: «en marcha» y botones desactivados mientras corre; resultados con icono.
test('aplicar: «en marcha» y botones desactivados mientras está pendiente; luego ✓ por emulador', async () => {
  const espera = pendiente<unknown>()
  simular({ emuladores: LISTA, aplicar_tema: () => espera.promesa })
  await cargada()
  fireEvent.click(casilla('kitty'))
  fireEvent.click(boton('Aplicar'))
  await screen.findByText(t.marcha.aplicando)
  expect(boton('Aplicar').disabled).toBe(true)
  expect(boton('Quitar').disabled).toBe(true)
  await act(async () => espera.resolver([{ id: 'kitty', ok: true, cambio: true, error: null }]))
  const hecho = await screen.findByText('kitty: hecho')
  expect(hecho.closest('span')!.textContent).toContain('✓')
  expect(screen.queryByText(t.marcha.aplicando)).toBeNull()
})

test('el fallo de uno se ve con ✗ y su mensaje, y el otro sale ✓', async () => {
  simular({
    emuladores: LISTA,
    aplicar_tema: [
      { id: 'kitty', ok: false, cambio: false, error: { tipo: 'io', mensaje: 'permiso denegado' } },
      { id: 'konsole', ok: true, cambio: true, error: null },
    ],
  })
  await cargada()
  fireEvent.click(casilla('kitty'))
  fireEvent.click(casilla('Konsole'))
  fireEvent.click(boton('Aplicar'))
  const mal = await screen.findByText(`kitty: ${t.errores.io}`)
  expect(mal.closest('span')!.textContent).toContain('✗')
  expect(screen.getByText('permiso denegado')).toBeTruthy()
  expect(screen.getByText('Konsole: hecho')).toBeTruthy()
})

test('un comando que falla entero muestra su texto de error y el mensaje', async () => {
  simular({ emuladores: LISTA.slice(0, 5), quitar_tema: () => Promise.reject({ tipo: 'tarea_interrumpida', mensaje: 'join error' }) })
  await cargada()
  fireEvent.click(casilla('Konsole'))
  fireEvent.click(boton('Quitar'))
  fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Quitar' }))
  const alerta = await screen.findByRole('alert')
  expect(alerta.textContent).toContain(t.errores.tarea_interrumpida)
  expect(alerta.textContent).toContain('join error')
})

test('si emuladores() falla, error global con ✗ y mensaje, sin lista', async () => {
  simular({ emuladores: () => Promise.reject({ tipo: 'sin_carpeta_personal', mensaje: 'HOME vacío' }) })
  render(<BloqueTemas t={t} />)
  const alerta = await screen.findByRole('alert')
  expect(alerta.textContent).toContain(t.global.emuladores)
  expect(alerta.textContent).toContain('✗')
  expect(alerta.textContent).toContain('HOME vacío')
  expect(screen.queryByRole('list', { name: t.temas.lista })).toBeNull()
  expect(vi.mocked(invoke)).toHaveBeenCalledWith('emuladores', undefined)
})
