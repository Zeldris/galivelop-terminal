import { useEffect, useState } from 'react'
import { actualizarMod, estadoMod, instalarMod } from './api'
import ErrorTexto, { datosDeError } from './ErrorTexto'
import Estado from './Estado'
import type { Textos } from './textos'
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
  const version = (v: string | null) => v ?? t.mod.sinVersion

  // La banda (docs/marca.md «Composición del Instalador»): antetítulo, titular con rótulo invertido, y bajo el filete las
  // dos versiones en cifras grandes con el Estado en un chip de fondo de panel y la acción.
  return (
    <section aria-labelledby="titulo-mod" className="banda">
      <div className="banda-contenido">
        <p id="titulo-mod" className="antetitulo">
          {t.mod.titulo}
        </p>
        <h2 className="titular">
          {t.mod.titular} <span className="destacado">{t.mod.titularDestacado}</span>
        </h2>
        {errorCarga && (
          <ErrorTexto t={t} tipo={errorCarga.tipo} mensaje={errorCarga.mensaje} titulo={t.global.estadoMod}>
            <button type="button" disabled={leyendo} onClick={() => void cargar()}>
              {t.global.reintentar}
            </button>
          </ErrorTexto>
        )}
        <div className="banda-fila">
          {estado && (
            <>
              <dl className="cifras">
                <div>
                  <dt>{t.mod.instalada}</dt>
                  <dd>{version(instalada)}</dd>
                </div>
                <div>
                  <dt>{t.mod.publicada}</dt>
                  <dd>{version(estado.publicada)}</dd>
                </div>
              </dl>
              <div className="banda-accion">
                <p className="chip">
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
              </div>
            </>
          )}
        </div>
        <div role="status" className="banda-vivo">
          {accion && (
            <span className="chip">
              <Estado tono="marcha">{accion === 'instalando' ? t.marcha.instalando : t.marcha.actualizando}</Estado>
            </span>
          )}
          {!accion && leyendo && (
            <span className="chip">
              <Estado tono="marcha">{t.marcha.comprobando}</Estado>
            </span>
          )}
          {hecho && !accion && (
            <span className="chip">
              <Estado tono="bien">{t.resultado.ok}</Estado>
            </span>
          )}
        </div>
        {fallo && <ErrorTexto t={t} tipo={fallo.tipo} mensaje={fallo.mensaje} />}
      </div>
    </section>
  )
}
