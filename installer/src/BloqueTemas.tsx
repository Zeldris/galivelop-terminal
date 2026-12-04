import { useEffect, useRef, useState } from 'react'
import { aplicarTema, emuladores, quitarTema } from './api'
import ErrorTexto, { datosDeError } from './ErrorTexto'
import Estado from './Estado'
import { rellenar, textoDeError, type Textos } from './textos'
import type { InfoEmulador, ModoTema, ResultadoEmulador } from './tipos'

type Accion = 'aplicando' | 'quitando'
type Fallo = { tipo: string; mensaje: string }

function Fila({ t, e, marcado, bloqueado, alCambiar }: { t: Textos; e: InfoEmulador; marcado: boolean; bloqueado: boolean; alCambiar: () => void }) {
  const id = `emulador-${e.id}`
  return (
    <li className="ficha">
      <div className="ficha-nombre">
        <input type="checkbox" id={id} checked={marcado} disabled={e.estado === 'no_encontrado' || bloqueado} onChange={alCambiar} />
        <label htmlFor={id}>
          {e.nombre}
          {e.preview && ` ${t.temas.preview}`}
          {e.flatpak && ` (${t.temas.flatpak})`}
        </label>
      </div>
      <div className="ficha-estado">
        {e.estado === 'no_encontrado' && <Estado tono="atencion">{t.temas.noEncontrado}</Estado>}
        {e.estado === 'encontrado' && <span className="dato">{t.temas.encontrado}</span>}
        {e.estado === 'aplicado' && <Estado tono="bien">{t.temas.aplicado}</Estado>}
      </div>
      {e.error && (
        <p role="alert" className="ficha-error">
          <Estado tono="fallo">{textoDeError(t, e.error.tipo)}</Estado>
          <br />
          <span className="dato">{e.error.mensaje}</span>
        </p>
      )}
    </li>
  )
}

function Resultados({ t, lista, nombres }: { t: Textos; lista: ResultadoEmulador[]; nombres: Map<string, string> }) {
  return (
    <ul aria-label={t.temas.resultados} className="resultados">
      {lista.map((r) => {
        const nombre = nombres.get(r.id) ?? r.id
        // Solo `ok` decide: un `ok: false` sin `error` es un fallo desconocido, nunca un «hecho».
        const error = r.ok ? null : (r.error ?? { tipo: 'desconocido', mensaje: '' })
        return (
          <li key={r.id}>
            {error ? (
              <>
                <Estado tono="fallo">
                  {rellenar(t.resultado.errorEmulador, { nombre, mensaje: textoDeError(t, error.tipo) })}
                </Estado>
                {error.mensaje && (
                  <>
                    <br />
                    <span className="dato">{error.mensaje}</span>
                  </>
                )}
              </>
            ) : (
              <Estado tono="bien">{rellenar(r.cambio ? t.resultado.okEmulador : t.resultado.sinCambio, { nombre })}</Estado>
            )}
          </li>
        )
      })}
    </ul>
  )
}

export default function BloqueTemas({ t }: { t: Textos }) {
  const [lista, setLista] = useState<InfoEmulador[] | null>(null)
  const [errorCarga, setErrorCarga] = useState<Fallo | null>(null)
  const [leyendo, setLeyendo] = useState(true)
  const [marcados, setMarcados] = useState<string[]>([])
  const [modo, setModo] = useState<ModoTema>('oscuro')
  const [accion, setAccion] = useState<Accion | null>(null)
  const [confirmando, setConfirmando] = useState(false)
  const [resultados, setResultados] = useState<ResultadoEmulador[] | null>(null)
  const [errorAccion, setErrorAccion] = useState<Fallo | null>(null)
  const quitarRef = useRef<HTMLButtonElement>(null)
  const devolverFoco = useRef(false)

  const cargar = async () => {
    setLeyendo(true)
    try {
      const l = await emuladores()
      setLista(l)
      setErrorCarga(null)
      // Un Emulador que ya no está (o que no se puede marcar) deja de estar marcado.
      setMarcados((m) => m.filter((id) => l.some((e) => e.id === id && e.estado !== 'no_encontrado')))
    } catch (e) {
      setErrorCarga(datosDeError(e))
    }
    setLeyendo(false)
  }

  useEffect(() => {
    void cargar()
  }, [])

  // El foco vuelve al botón Quitar cuando el aviso se cierra (cancelado, o confirmado y terminada la orden).
  useEffect(() => {
    if (devolverFoco.current && !confirmando && accion === null) {
      devolverFoco.current = false
      quitarRef.current?.focus()
    }
  }, [confirmando, accion])

  const lanzar = async (cual: Accion) => {
    devolverFoco.current = cual === 'quitando'
    setConfirmando(false)
    setAccion(cual)
    setResultados(null)
    setErrorAccion(null)
    try {
      setResultados(await (cual === 'aplicando' ? aplicarTema(marcados, modo) : quitarTema(marcados)))
    } catch (e) {
      setErrorAccion(datosDeError(e))
    }
    // Los botones siguen desactivados hasta que la lista nueva llega.
    await cargar()
    setAccion(null)
  }

  const cancelar = () => {
    devolverFoco.current = true
    setConfirmando(false)
  }
  const alternar = (id: string) => {
    setResultados(null)
    setMarcados((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]))
  }
  const elegirModo = (m: ModoTema) => {
    setResultados(null)
    setModo(m)
  }
  const bloqueado = accion !== null || confirmando || leyendo
  const sinMarcar = marcados.length === 0
  const hay = (prefijo: string) => lista?.some((e) => e.id.startsWith(prefijo)) ?? false
  const nombres = new Map((lista ?? []).map((e) => [e.id, e.nombre]))
  const nombresMarcados = marcados.map((id) => nombres.get(id) ?? id).join(', ')

  return (
    <section aria-labelledby="titulo-temas" className="temas">
      <h2 id="titulo-temas">{t.temas.titulo}</h2>
      {errorCarga && (
        <ErrorTexto t={t} tipo={errorCarga.tipo} mensaje={errorCarga.mensaje} titulo={t.global.emuladores}>
          <button type="button" disabled={leyendo} onClick={() => void cargar()}>
            {t.global.reintentar}
          </button>
        </ErrorTexto>
      )}
      {lista && lista.length === 0 && <p>{t.temas.sinEmuladores}</p>}
      {lista && lista.length > 0 && (
        <>
          <ul aria-label={t.temas.lista} className="fichas">
            {lista.map((e) => (
              <Fila key={e.id} t={t} e={e} marcado={marcados.includes(e.id)} bloqueado={bloqueado} alCambiar={() => alternar(e.id)} />
            ))}
          </ul>
          <div className="temas-acciones">
            <fieldset disabled={bloqueado}>
              <legend>{t.temas.modo}</legend>
              {(['oscuro', 'claro'] as const).map((m) => (
                <span key={m}>
                  <input type="radio" name="modo" id={`modo-${m}`} checked={modo === m} onChange={() => elegirModo(m)} />
                  <label htmlFor={`modo-${m}`}>{t.temas[m]}</label>
                </span>
              ))}
            </fieldset>
            <div className="botones">
              <button type="button" ref={quitarRef} disabled={bloqueado || sinMarcar} onClick={() => setConfirmando(true)}>
                {t.temas.quitar}
              </button>
              <button type="button" className="principal" disabled={bloqueado || sinMarcar} onClick={() => void lanzar('aplicando')}>
                {t.temas.aplicar}
              </button>
            </div>
          </div>
          {sinMarcar && <p className="dato">{t.temas.sinMarcar}</p>}
          {confirmando && (
            <div
              role="alertdialog"
              aria-modal="true"
              aria-label={t.temas.confirmarQuitar}
              aria-describedby="aviso-quitar"
              className="dialogo"
              onKeyDown={(ev) => ev.key === 'Escape' && cancelar()}
            >
              <p id="aviso-quitar">
                {t.temas.avisoQuitar} {rellenar(t.temas.afectados, { nombres: nombresMarcados })}
              </p>
              <div className="botones">
                <button type="button" autoFocus onClick={cancelar}>
                  {t.temas.cancelar}
                </button>
                <button type="button" className="principal" onClick={() => void lanzar('quitando')}>
                  {t.temas.confirmar}
                </button>
              </div>
            </div>
          )}
        </>
      )}
      <div role="status">
        {accion && <Estado tono="marcha">{accion === 'aplicando' ? t.marcha.aplicando : t.marcha.quitando}</Estado>}
        {!accion && leyendo && <Estado tono="marcha">{t.marcha.comprobando}</Estado>}
        {!accion && resultados && <Resultados t={t} lista={resultados} nombres={nombres} />}
      </div>
      {errorAccion && <ErrorTexto t={t} tipo={errorAccion.tipo} mensaje={errorAccion.mensaje} />}
      {lista && lista.length > 0 && (
        <ul className="notas">
          {hay('windows-terminal') && <li>{t.temas.notas.windowsTerminal}</li>}
          {hay('konsole') && <li>{t.temas.notas.konsole}</li>}
          <li>{t.temas.notas.ventanasNuevas}</li>
        </ul>
      )}
    </section>
  )
}
