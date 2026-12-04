// Monograma provisional: el cuadrado índigo vivo con la esquina superior derecha cortada, el contorno del monograma de
// la familia (Portal-Galivelop `src/components/Logo.tsx`: `M0 0H100L128 28V128H0Z`). Sin texto dentro: el GVT de verdad
// lo hace `galivelop-image-generator` (Q-66) y sustituirá este dibujo. Su color sale de `.monograma` en base.css.
// Va oculto a los lectores de pantalla: junto a él ya está el nombre «Galivelop Terminal» (el h1) y se leería dos veces.
export default function Monograma() {
  return (
    <svg className="monograma" viewBox="0 0 128 128" aria-hidden="true">
      <path d="M0 0H100L128 28V128H0Z" />
    </svg>
  )
}
