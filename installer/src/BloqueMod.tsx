import { useEffect, useState } from 'react'
import { actualizarMod, estadoMod, instalarMod } from './api'
import ErrorTexto, { datosDeError } from './ErrorTexto'
import Estado from './Estado'
import { rellenar, type Textos } from './textos'
import type { EstadoMod } from './tipos'

type Accion = 'instalando' | 'actualizando'
type Fallo = { tipo: string; mensaje: string }

export default function BloqueMod({ t }: { t: Textos }) {
  const [estado, setEstado] = useState<EstadoMod | null>(null)
  const [errorCarga, setErrorCarga] = useState<Fallo | null>(null)
  const [leyendo, setLeyendo] = useState(true)
  const [accion, setAccion] = useState<Accion | null>(null)
  const [hecho, setHecho] = useState(false)
  const [fallo, setFallo] = useState<Fallo | null>(null)

  const cargar = async () => {
    setLeyendo(true)
    try {
      setEstado(await estadoMod())
      setErrorCarga(null)
    } catch (e) {
      setErrorCarga(datosDeError(e))
    }
    setLeyendo(false)
  }

  useEffect(() => {
    void cargar()
  }, [])

  const lanzar = async (cual: Accion) => {
    setAccion(cual)
    setHecho(false)
    setFallo(null)
    try {
      await (cual === 'instalando' ? instalarMod() : actualizarMod())
      setHecho(true)
    } catch (e) {
      setFallo(datosDeError(e))
    }
    // El botón sigue desactivado mientras se relee el estado: `estado_mod` tarda (red) y el viejo no vale.
    await cargar()
    setAccion(null)
  }

  const instalada = estado && 'instalada' in estado ? estado.instalada : null
  const version = (v: string | null) => (v ? rellenar(t.mod.version, { version: v }) : t.mod.sinVersion)

  return (
    <section aria-labelledby="titulo-mod" className="panel">
      <h2 id="titulo-mod">{t.mod.titulo}</h2>
      {errorCarga && (
        <ErrorTexto t={t} tipo={errorCarga.tipo} mensaje={errorCarga.mensaje} titulo={t.global.estadoMod}>
          <button type="button" disabled={leyendo} onClick={() => void cargar()}>
            {t.global.reintentar}
          </button>
        </ErrorTexto>
      )}
      {estado && (
        <>
          <dl>
            <dt>{t.mod.instalada}</dt>
            <dd className="dato">{version(instalada)}</dd>
            <dt>{t.mod.publicada}</dt>
            <dd className="dato">{version(estado.publicada)}</dd>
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
              disabled={accion !== null || leyendo}
              onClick={() => void lanzar(estado.estado === 'sin_instalar' ? 'instalando' : 'actualizando')}
            >
              {estado.estado === 'sin_instalar' ? t.mod.instalar : t.mod.actualizar}
            </button>
          )}
        </>
      )}
      <div role="status">
        {accion && <Estado tono="marcha">{accion === 'instalando' ? t.marcha.instalando : t.marcha.actualizando}</Estado>}
        {!accion && leyendo && <Estado tono="marcha">{t.marcha.comprobando}</Estado>}
        {hecho && !accion && <Estado tono="bien">{t.resultado.ok}</Estado>}
      </div>
      {fallo && <ErrorTexto t={t} tipo={fallo.tipo} mensaje={fallo.mensaje} />}
    </section>
  )
}
