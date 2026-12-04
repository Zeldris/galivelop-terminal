import type { ReactNode } from 'react'
import Estado from './Estado'
import { textoDeError, type Textos } from './textos'

// Un fallo: ✗, su texto por tipo (el que da la pantalla) y el mensaje de Rust como detalle.
export default function ErrorTexto({
  t,
  tipo,
  mensaje,
  titulo,
  children,
}: {
  t: Textos
  tipo: string
  mensaje: string
  titulo?: string
  children?: ReactNode
}) {
  return (
    <p role="alert" className="aviso">
      <Estado tono="fallo">{titulo ?? t.resultado.error}</Estado> {textoDeError(t, tipo)}
      {tipo === 'sin_claude' && <> {t.mod.sinClaude}</>}
      {mensaje && (
        <>
          <br />
          <span className="dato">
            {t.mod.detalle}: {mensaje}
          </span>
        </>
      )}
      {children && <> {children}</>}
    </p>
  )
}

export function datosDeError(e: unknown): { tipo: string; mensaje: string } {
  const x = e as { tipo?: unknown; message?: unknown }
  return typeof x?.tipo === 'string'
    ? { tipo: x.tipo, mensaje: typeof x.message === 'string' ? x.message : '' }
    : { tipo: 'desconocido', mensaje: String(e) }
}
