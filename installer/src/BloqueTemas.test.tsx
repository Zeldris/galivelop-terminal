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
  fireEvent.click(boton('Confirmar'))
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
  fireEvent.click(boton('Confirmar'))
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

// Revisión 4B, 2: Reintentar vuelve a leer la lista.
test('si emuladores() falla al arrancar hay Reintentar, que vuelve a leer', async () => {
  let lecturas = 0
  simular({ emuladores: () => (++lecturas === 1 ? Promise.reject({ tipo: 'io', mensaje: 'x' }) : [emulador('kitty')]) })
  render(<BloqueTemas t={t} />)
  await screen.findByRole('alert')
  fireEvent.click(boton(t.global.reintentar))
  expect(await screen.findByRole('list', { name: t.temas.lista })).toBeTruthy()
  expect(screen.queryByRole('alert')).toBeNull()
  expect(lecturas).toBe(2)
})

// Revisión 4B, 12.
test('mientras llega la lista se ve «comprobando» con ●', async () => {
  const espera = pendiente<unknown>()
  simular({ emuladores: () => espera.promesa })
  render(<BloqueTemas t={t} />)
  expect(screen.getByRole('status').textContent).toContain(`● ${t.marcha.comprobando}`)
  await act(async () => espera.resolver([]))
  await waitFor(() => expect(screen.queryByText(t.marcha.comprobando)).toBeNull())
})

// Revisión 4B, 3 y 13: relee `emuladores` tras la orden, con los botones desactivados hasta que llegue, y desmarca
// al Emulador que pasó a no encontrado.
test('tras aplicar se relee la lista: botones desactivados mientras tanto y casilla desmarcada si ya no está', async () => {
  const relectura = pendiente<unknown>()
  let lecturas = 0
  const invocar = simular({
    emuladores: () => (++lecturas === 1 ? LISTA : relectura.promesa),
    aplicar_tema: [{ id: 'kitty', ok: true, cambio: true, error: null }],
  })
  await cargada()
  fireEvent.click(casilla('kitty'))
  fireEvent.click(boton('Aplicar'))
  await waitFor(() => expect(lecturas).toBe(2))
  expect(boton('Aplicar').disabled).toBe(true)
  expect(casilla('Konsole').disabled).toBe(true)
  const nueva = LISTA.map((e) => (e.id === 'kitty' ? { ...e, estado: 'no_encontrado' as const } : e))
  await act(async () => relectura.resolver(nueva))
  await waitFor(() => expect(boton('Aplicar').disabled).toBe(true)) // sin marcas: kitty ya no está
  expect(casilla('kitty').checked).toBe(false)
  expect(casilla('kitty').disabled).toBe(true)
  expect(invocar.mock.calls.filter(([c]) => c === 'emuladores')).toHaveLength(2)
})

test('tras aplicar, la fila pasa a «aplicado» con la lista releída', async () => {
  let lecturas = 0
  simular({
    emuladores: () => (++lecturas === 1 ? [emulador('kitty')] : [emulador('kitty', { estado: 'aplicado' })]),
    aplicar_tema: [{ id: 'kitty', ok: true, cambio: true, error: null }],
  })
  await cargada()
  expect(screen.queryByText(t.temas.aplicado)).toBeNull()
  fireEvent.click(casilla('kitty'))
  fireEvent.click(boton('Aplicar'))
  expect(await screen.findByText(t.temas.aplicado)).toBeTruthy()
})

// Revisión 4B, 5: la confirmación es modal y nombra los Emuladores.
test('con la confirmación abierta nada más se puede tocar; el aviso nombra los Emuladores; foco inicial en Cancelar', async () => {
  simular({ emuladores: LISTA, quitar_tema: [] })
  await cargada()
  fireEvent.click(casilla('Konsole'))
  fireEvent.click(boton('Quitar'))
  const dialogo = screen.getByRole('alertdialog')
  expect(dialogo.getAttribute('aria-modal')).toBe('true')
  expect(dialogo.textContent).toContain(t.temas.avisoQuitar)
  expect(dialogo.textContent).toContain('Konsole')
  expect(document.activeElement).toBe(boton('Cancelar'))
  expect(casilla('kitty').disabled).toBe(true)
  expect(screen.getByRole('radio', { name: 'claro' }).matches(':disabled')).toBe(true)
  expect(boton('Aplicar').disabled).toBe(true)
  expect(boton('Quitar').disabled).toBe(true)
})

test('Escape cancela la confirmación y devuelve el foco a Quitar sin llamar a quitar_tema', async () => {
  const invocar = simular({ emuladores: LISTA, quitar_tema: [] })
  await cargada()
  fireEvent.click(casilla('Konsole'))
  fireEvent.click(boton('Quitar'))
  fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' })
  expect(screen.queryByRole('alertdialog')).toBeNull()
  expect(document.activeElement).toBe(boton('Quitar'))
  expect(invocar).not.toHaveBeenCalledWith('quitar_tema', expect.anything())
})

test('al cancelar con el botón, el foco vuelve a Quitar', async () => {
  simular({ emuladores: LISTA })
  await cargada()
  fireEvent.click(casilla('Konsole'))
  fireEvent.click(boton('Quitar'))
  fireEvent.click(boton('Cancelar'))
  expect(document.activeElement).toBe(boton('Quitar'))
})

// Revisión 4B, 6 y 7: resultados en la región viva, con su nombre, que se vacían al cambiar marcas o modo.
test('los resultados van dentro de role=status con su propio nombre y se vacían al cambiar marcas o modo', async () => {
  simular({ emuladores: LISTA, aplicar_tema: [{ id: 'kitty', ok: true, cambio: true, error: null }] })
  await cargada()
  fireEvent.click(casilla('kitty'))
  fireEvent.click(boton('Aplicar'))
  const resultado = await screen.findByRole('list', { name: t.temas.resultados })
  expect(screen.getByRole('status').contains(resultado)).toBe(true)
  fireEvent.click(screen.getByRole('radio', { name: 'claro' }))
  expect(screen.queryByRole('list', { name: t.temas.resultados })).toBeNull()
  fireEvent.click(boton('Aplicar'))
  await screen.findByRole('list', { name: t.temas.resultados })
  fireEvent.click(casilla('Konsole'))
  expect(screen.queryByRole('list', { name: t.temas.resultados })).toBeNull()
})

test('un resultado ok:false sin error es un fallo desconocido, no un «hecho»', async () => {
  simular({ emuladores: LISTA, aplicar_tema: [{ id: 'kitty', ok: false, cambio: false, error: null }] })
  await cargada()
  fireEvent.click(casilla('kitty'))
  fireEvent.click(boton('Aplicar'))
  const mal = await screen.findByText(`kitty: ${t.errores.desconocido}`)
  expect(mal.closest('span')!.textContent).toContain('✗')
  expect(screen.queryByText('kitty: hecho')).toBeNull()
})

// Revisión 4B, 8: el tipo que da installer/nucleo/src/acciones/mod.rs tiene su texto en pantalla.
test('un Emulador que desapareció (emulador_no_encontrado) sale con su texto, no como desconocido', async () => {
  simular({
    emuladores: LISTA,
    aplicar_tema: [{ id: 'kitty', ok: false, cambio: false, error: { tipo: 'emulador_no_encontrado', mensaje: 'kitty' } }],
  })
  await cargada()
  fireEvent.click(casilla('kitty'))
  fireEvent.click(boton('Aplicar'))
  expect(await screen.findByText(`kitty: ${t.errores.emulador_no_encontrado}`)).toBeTruthy()
})
