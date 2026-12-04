import { useEffect, useState } from 'react'
import BloqueMod from './BloqueMod'
import BloqueTemas from './BloqueTemas'
import Cabecera from './Cabecera'
import { diccionarios, elegirIdioma, type Idioma } from './textos'

export default function App() {
  // El idioma parte del sistema (Q-62) y se cambia desde la cabecera; no se guarda.
  const [idioma, setIdioma] = useState<Idioma>(() =>
    elegirIdioma(typeof navigator === 'undefined' ? undefined : navigator.language),
  )
  const t = diccionarios[idioma]

  useEffect(() => {
    document.documentElement.lang = idioma
  }, [idioma])

  return (
    <div className="pantalla papel-cuadriculado">
      <Cabecera t={t} idioma={idioma} alCambiar={setIdioma} />
      <main>
        <BloqueMod t={t} />
        <BloqueTemas t={t} />
      </main>
    </div>
  )
}
