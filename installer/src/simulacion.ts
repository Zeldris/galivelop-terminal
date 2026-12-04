// Ayuda de los tests de la pantalla: simula `invoke` de Tauri por nombre de comando.
import { invoke } from '@tauri-apps/api/core'
import { vi } from 'vitest'
import type { EstadoMod, InfoEmulador } from './tipos'

type Respuesta = unknown | ((args?: Record<string, unknown>) => unknown)

export const ALDIA: EstadoMod = { estado: 'al_dia', instalada: '0.10.0', publicada: '0.10.0' }
export const emulador = (id: string, extra: Partial<InfoEmulador> = {}): InfoEmulador => ({
  id,
  nombre: id,
  estado: 'encontrado',
  flatpak: false,
  preview: false,
  error: null,
  ...extra,
})

/** Cada comando responde con su valor, o con la función (puede devolver una promesa o lanzar); uno sin respuesta rechaza. */
export function simular(respuestas: Record<string, Respuesta>) {
  const invocar = vi.mocked(invoke)
  invocar.mockReset()
  invocar.mockImplementation(async (comando: string, args?: unknown) => {
    if (!(comando in respuestas)) throw { tipo: 'desconocido', mensaje: `sin simular: ${comando}` }
    const r = respuestas[comando]
    return typeof r === 'function' ? (r as (a?: unknown) => unknown)(args) : r
  })
  return invocar
}

/** Una promesa que se resuelve a mano: sirve para ver la pantalla «en marcha». */
export function pendiente<T>() {
  let resolver!: (v: T) => void
  const promesa = new Promise<T>((r) => (resolver = r))
  return { promesa, resolver }
}
