import { useEffect, useState } from 'react'
import { aplicarTema, emuladores, ErrorComando, quitarTema } from './api'
import Estado from './Estado'
import { rellenar, textoDeError, type Textos } from './textos'
import type { InfoEmulador, ModoTema, ResultadoEmulador } from './tipos'

type Accion = 'aplicando' | 'quitando'

function Fila({ t, e, marcado, alCambiar }: { t: Textos; e: InfoEmulador; marcado: boolean; alCambiar: () => void }) {
  const hallado = e.estado !== 'no_encontrado'
  const id = `emulador-${e.id}`
  return (
    <li>
      <input type="checkbox" id={id} checked={marcado} disabled={!hallado} onChange={alCambiar} />
      <label htmlFor={id}>
        {e.nombre}
        {e.preview && ` ${t.temas.preview}`}
        {e.flatpak && ` (${t.temas.flatpak})`}
      </label>{' '}
      {e.estado === 'no_encontrado' && <Estado tono="atencion">{t.temas.noEncontrado}</Estado>}
      {e.estado === 'encontrado' && <span className="dato">{t.temas.encontrado}</span>}
      {e.estado === 'aplicado' && <Estado tono="bien">{t.temas.aplicado}</Estado>}
      {e.error && (
        <p role="alert">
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
    <ul aria-label={t.temas.titulo}>
      {lista.map((r) => {
        const nombre = nombres.get(r.id) ?? r.id
        return (
          <li key={r.id}>
            {!r.ok && r.error ? (
              <>
                <Estado tono="fallo">
                  {rellenar(t.resultado.errorEmulador, { nombre, mensaje: textoDeError(t, r.error.tipo) })}
                </Estado>
                <br />
                <span className="dato">{r.error.mensaje}</span>
              </>
            ) : (
              <Estado tono="bien">
                {rellenar(r.cambio ? t.resultado.okEmulador : t.resultado.sinCambio, { nombre })}
              </Estado>
            )}
          </li>
        )
      })}
    </ul>
  )
}

export default function BloqueTemas({ t }: { t: Textos }) {
  const [lista, setLista] = useState<InfoEmulador[] | null>(null)
  const [errorCarga, setErrorCarga] = useState<{ tipo: string; mensaje: string } | null>(null)
  const [marcados, setMarcados] = useState<string[]>([])
  const [modo, setModo] = useState<ModoTema>('oscuro')
  const [accion, setAccion] = useState<Accion | null>(null)
  const [confirmando, setConfirmando] = useState(false)
  const [resultados, setResultados] = useState<ResultadoEmulador[] | null>(null)
  const [errorAccion, setErrorAccion] = useState<{ tipo: string; mensaje: string } | null>(null)

  const cargar = () =>
    emuladores().then(
      (l) => {
        setLista(l)
        setErrorCarga(null)
        // Un Emulador que ya no está (o que no se puede marcar) deja de estar marcado.
        setMarcados((m) => m.filter((id) => l.some((e) => e.id === id && e.estado !== 'no_encontrado')))
      },
      (e: unknown) =>
        setErrorCarga(e instanceof ErrorComando ? { tipo: e.tipo, mensaje: e.message } : { tipo: 'desconocido', mensaje: String(e) }),
    )

  useEffect(() => {
    void cargar()
  }, [])

  const lanzar = async (cual: Accion) => {
    setConfirmando(false)
    setAccion(cual)
    setResultados(null)
    setErrorAccion(null)
    try {
      setResultados(await (cual === 'aplicando' ? aplicarTema(marcados, modo) : quitarTema(marcados)))
    } catch (e) {
      setErrorAccion(e instanceof ErrorComando ? { tipo: e.tipo, mensaje: e.message } : { tipo: 'desconocido', mensaje: String(e) })
    }
    setAccion(null)
    await cargar()
  }

  const alternar = (id: string) => setMarcados((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]))
  const ocupado = accion !== null
  const sinMarcar = marcados.length === 0
  const hay = (prefijo: string) => lista?.some((e) => e.id.startsWith(prefijo)) ?? false
  const nombres = new Map((lista ?? []).map((e) => [e.id, e.nombre]))

  return (
    <section aria-labelledby="titulo-temas" className="panel">
      <h2 id="titulo-temas">{t.temas.titulo}</h2>
      {errorCarga && (
        <p role="alert">
          <Estado tono="fallo">{t.global.emuladores}</Estado> {textoDeError(t, errorCarga.tipo)}
          <br />
          <span className="dato">{errorCarga.mensaje}</span>
        </p>
      )}
      {lista && lista.length === 0 && <p>{t.temas.sinEmuladores}</p>}
      {lista && lista.length > 0 && (
        <>
          <ul aria-label={t.temas.lista}>
            {lista.map((e) => (
              <Fila key={e.id} t={t} e={e} marcado={marcados.includes(e.id)} alCambiar={() => alternar(e.id)} />
            ))}
          </ul>
          <fieldset disabled={ocupado}>
            <legend>{t.temas.modo}</legend>
            {(['oscuro', 'claro'] as const).map((m) => (
              <span key={m}>
                <input type="radio" name="modo" id={`modo-${m}`} checked={modo === m} onChange={() => setModo(m)} />
                <label htmlFor={`modo-${m}`}>{t.temas[m]}</label>{' '}
              </span>
            ))}
          </fieldset>
          <p>
            <button type="button" className="principal" disabled={ocupado || sinMarcar} onClick={() => void lanzar('aplicando')}>
              {t.temas.aplicar}
            </button>{' '}
            <button type="button" disabled={ocupado || sinMarcar} onClick={() => setConfirmando(true)}>
              {t.temas.quitar}
            </button>
          </p>
          {sinMarcar && <p className="dato">{t.temas.sinMarcar}</p>}
          {confirmando && (
            <div role="alertdialog" aria-label={t.temas.confirmarQuitar} aria-describedby="aviso-quitar" className="panel">
              <p id="aviso-quitar">{t.temas.avisoQuitar}</p>
              <button type="button" className="principal" autoFocus onClick={() => void lanzar('quitando')}>
                {t.temas.confirmar}
              </button>{' '}
              <button type="button" onClick={() => setConfirmando(false)}>
                {t.temas.cancelar}
              </button>
            </div>
          )}
        </>
      )}
      <div role="status">
        {accion && <Estado tono="marcha">{accion === 'aplicando' ? t.marcha.aplicando : t.marcha.quitando}</Estado>}
      </div>
      {errorAccion && (
        <p role="alert">
          <Estado tono="fallo">{t.resultado.error}</Estado> {textoDeError(t, errorAccion.tipo)}
          <br />
          <span className="dato">{errorAccion.mensaje}</span>
        </p>
      )}
      {resultados && <Resultados t={t} lista={resultados} nombres={nombres} />}
      {lista && lista.length > 0 && (
        <ul>
          {hay('windows-terminal') && <li>{t.temas.notas.windowsTerminal}</li>}
          {hay('konsole') && <li>{t.temas.notas.konsole}</li>}
          <li>{t.temas.notas.ventanasNuevas}</li>
        </ul>
      )}
    </section>
  )
}
