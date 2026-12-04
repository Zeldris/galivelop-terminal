import { useEffect } from 'react'
import BloqueMod from './BloqueMod'
import BloqueTemas from './BloqueTemas'
import { diccionarios, elegirIdioma } from './textos'

export default function App() {
  const idioma = elegirIdioma(typeof navigator === 'undefined' ? undefined : navigator.language)
  const t = diccionarios[idioma]

  useEffect(() => {
    document.documentElement.lang = idioma
  }, [idioma])

  return (
    <main>
      <h1>{t.cabecera.titulo}</h1>
      <BloqueMod t={t} />
      <BloqueTemas t={t} />
    </main>
  )
}
