import { invoke } from '@tauri-apps/api/core'
import { beforeEach, expect, test, vi } from 'vitest'
import { aplicarTema, emuladores, ErrorComando, estadoMod, quitarTema } from './api'

vi.mock('@tauri-apps/api/core')
const invocar = vi.mocked(invoke)

beforeEach(() => invocar.mockReset())

test('un comando devuelve lo que responde invoke y llama con su nombre', async () => {
  const estado = { estado: 'al_dia', instalada: '0.1.0', publicada: '0.1.0' }
  invocar.mockResolvedValueOnce(estado)
  expect(await estadoMod()).toEqual(estado)
  expect(invocar).toHaveBeenCalledWith('estado_mod', undefined)
})

test('los argumentos viajan con los nombres de Rust', async () => {
  invocar.mockResolvedValue([])
  await aplicarTema(['kitty'], 'claro')
  await quitarTema(['kitty', 'konsole'])
  await emuladores()
  expect(invocar.mock.calls).toEqual([
    ['aplicar_tema', { ids: ['kitty'], modo: 'claro' }],
    ['quitar_tema', { ids: ['kitty', 'konsole'] }],
    ['emuladores', undefined],
  ])
})

test('el rechazo {tipo, mensaje} se convierte en ErrorComando con su tipo', async () => {
  invocar.mockRejectedValueOnce({ tipo: 'sin_claude', mensaje: 'falta Claude Code' })
  const error = await estadoMod().catch((e: unknown) => e)
  expect(error).toBeInstanceOf(ErrorComando)
  expect(error).toBeInstanceOf(Error)
  expect((error as ErrorComando).tipo).toBe('sin_claude')
  expect((error as ErrorComando).message).toBe('falta Claude Code')
})

test('un rechazo que no es de los nuestros da el tipo desconocido', async () => {
  invocar.mockRejectedValueOnce('el IPC cayó')
  const error = (await estadoMod().catch((e: unknown) => e)) as ErrorComando
  expect(error).toBeInstanceOf(ErrorComando)
  expect(error.tipo).toBe('desconocido')
  expect(error.message).toBe('el IPC cayó')
})
