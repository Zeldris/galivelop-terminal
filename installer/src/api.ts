// Una función tipada por comando de Tauri. Un comando que falla rechaza con `{ tipo, mensaje }`; aquí se convierte en
// `ErrorComando`, con `tipo` para decidir y `mensaje` solo para mostrar.
import { invoke } from '@tauri-apps/api/core'
import type {
  ErrorComandoDatos,
  EstadoMod,
  InfoEmulador,
  ModoTema,
  ResultadoEmulador,
} from './tipos'

export class ErrorComando extends Error {
  readonly tipo: string

  constructor(tipo: string, mensaje: string) {
    super(mensaje)
    this.name = 'ErrorComando'
    this.tipo = tipo
  }
}

function esDatosDeError(e: unknown): e is ErrorComandoDatos {
  return (
    typeof e === 'object' &&
    e !== null &&
    typeof (e as ErrorComandoDatos).tipo === 'string' &&
    typeof (e as ErrorComandoDatos).mensaje === 'string'
  )
}

async function llamar<T>(comando: string, args?: Record<string, unknown>): Promise<T> {
  try {
    return await invoke<T>(comando, args)
  } catch (e) {
    if (esDatosDeError(e)) throw new ErrorComando(e.tipo, e.mensaje)
    // Un rechazo que no es de los nuestros (el IPC cayó, por ejemplo).
    throw new ErrorComando('desconocido', e instanceof Error ? e.message : String(e))
  }
}

export const estadoMod = () => llamar<EstadoMod>('estado_mod')
export const instalarMod = () => llamar<null>('instalar_mod')
export const actualizarMod = () => llamar<null>('actualizar_mod')
export const emuladores = () => llamar<InfoEmulador[]>('emuladores')
export const aplicarTema = (ids: string[], modo: ModoTema) =>
  llamar<ResultadoEmulador[]>('aplicar_tema', { ids, modo })
export const quitarTema = (ids: string[]) => llamar<ResultadoEmulador[]>('quitar_tema', { ids })
