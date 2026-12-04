import Monograma from './Monograma'
import type { Idioma, Textos } from './textos'

// Cabecera: monograma y nombre a la izquierda; a la derecha, el cambio de idioma (Q-70): botones cuadrados con el
// activo relleno de tinta, como el ES/GL/EN del Portal. No se guarda: cada arranque sale del sistema (Q-62).
export default function Cabecera({
  t,
  idioma,
  alCambiar,
}: {
  t: Textos
  idioma: Idioma
  alCambiar: (i: Idioma) => void
}) {
  const opciones: [Idioma, string, string][] = [
    ['es', 'ES', t.cabecera.idiomaEs],
    ['en', 'EN', t.cabecera.idiomaEn],
  ]
  return (
    <header className="cabecera">
      <p className="marca">
        <Monograma nombre={t.cabecera.monograma} />
        <span className="marca-nombre">{t.cabecera.titulo}</span>
      </p>
      <div role="group" aria-label={t.cabecera.idioma} className="idiomas">
        {opciones.map(([i, corto, nombre]) => (
          <button key={i} type="button" lang={i} aria-label={nombre} aria-pressed={idioma === i} onClick={() => alCambiar(i)}>
            {corto}
          </button>
        ))}
      </div>
    </header>
  )
}
