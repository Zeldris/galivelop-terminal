import { useEffect, useState } from 'react'
import { actualizarMod, ErrorComando, estadoMod, instalarMod } from './api'
import Estado from './Estado'
import { rellenar, textoDeError, type Textos } from './textos'
import type { EstadoMod } from './tipos'

type Accion = 'instalando' | 'actualizando'
type Resultado = { ok: true } | { ok: false; tipo: string; mensaje: string }

function comoError(e: unknown): Resultado {
  return e instanceof ErrorComando
    ? { ok: false, tipo: e.tipo, mensaje: e.message }
    : { ok: false, tipo: 'desconocido', mensaje: String(e) }
}

function ErrorTexto({ t, tipo, mensaje, titulo }: { t: Textos; tipo: string; mensaje: string; titulo?: string }) {
  return (
    <p role="alert">
      <Estado tono="fallo">{titulo ?? t.resultado.error}</Estado> {textoDeError(t, tipo)}
      {tipo === 'sin_claude' && <> {t.mod.sinClaude}</>}
      <br />
      <span className="dato">{t.mod.detalle}: {mensaje}</span>
    </p>
  )
}

export default function BloqueMod({ t }: { t: Textos }) {
  const [estado, setEstado] = useState<EstadoMod | null>(null)
  const [errorCarga, setErrorCarga] = useState<Resultado | null>(null)
  const [accion, setAccion] = useState<Accion | null>(null)
  const [resultado, setResultado] = useState<Resultado | null>(null)

  const cargar = () =>
    estadoMod().then(
      (e) => {
        setEstado(e)
        setErrorCarga(null)
      },
      (e: unknown) => setErrorCarga(comoError(e)),
    )

  useEffect(() => {
    void cargar()
  }, [])

  const lanzar = async (cual: Accion) => {
    setAccion(cual)
    setResultado(null)
    try {
      await (cual === 'instalando' ? instalarMod() : actualizarMod())
      setResultado({ ok: true })
    } catch (e) {
      setResultado(comoError(e))
    }
    setAccion(null)
    await cargar()
  }

  const instalada = estado && 'instalada' in estado ? estado.instalada : null
  const publicada = estado ? estado.publicada : null
  const version = (v: string | null) => (v ? rellenar(t.mod.version, { version: v }) : t.mod.sinVersion)

  return (
    <section aria-labelledby="titulo-mod" className="panel">
      <h2 id="titulo-mod">{t.mod.titulo}</h2>
      {errorCarga && !errorCarga.ok && (
        <ErrorTexto t={t} tipo={errorCarga.tipo} mensaje={errorCarga.mensaje} titulo={t.global.estadoMod} />
      )}
      {estado && (
        <>
          <dl>
            <dt>{t.mod.instalada}</dt>
            <dd className="dato">{version(instalada)}</dd>
            <dt>{t.mod.publicada}</dt>
            <dd className="dato">{version(publicada)}</dd>
          </dl>
          <p>
            {estado.estado === 'al_dia' && <Estado tono="bien">{t.mod.alDia}</Estado>}
            {estado.estado === 'sin_instalar' && <Estado tono="atencion">{t.mod.sinInstalar}</Estado>}
            {estado.estado === 'con_actualizacion' && <Estado tono="atencion">{t.mod.conActualizacion}</Estado>}
          </p>
          {estado.estado !== 'al_dia' && (
            <button
              type="button"
              className="principal"
              disabled={accion !== null}
              onClick={() => void lanzar(estado.estado === 'sin_instalar' ? 'instalando' : 'actualizando')}
            >
              {estado.estado === 'sin_instalar' ? t.mod.instalar : t.mod.actualizar}
            </button>
          )}
        </>
      )}
      <div role="status">
        {accion && <Estado tono="marcha">{accion === 'instalando' ? t.marcha.instalando : t.marcha.actualizando}</Estado>}
        {resultado?.ok && <Estado tono="bien">{t.resultado.ok}</Estado>}
      </div>
      {resultado && !resultado.ok && <ErrorTexto t={t} tipo={resultado.tipo} mensaje={resultado.mensaje} />}
    </section>
  )
}
