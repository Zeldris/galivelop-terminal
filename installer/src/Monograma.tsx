// Monograma provisional: el cuadrado índigo vivo con la esquina superior derecha cortada, el contorno del monograma de
// la familia (Portal-Galivelop `src/components/Logo.tsx`: `M0 0H100L128 28V128H0Z`). Sin texto dentro: el GVT de verdad
// lo hace `galivelop-image-generator` (Q-66) y sustituirá este dibujo. Su color sale de `.monograma` en base.css.
export default function Monograma({ nombre }: { nombre: string }) {
  return (
    <svg className="monograma" viewBox="0 0 128 128" role="img" aria-label={nombre}>
      <path d="M0 0H100L128 28V128H0Z" />
    </svg>
  )
}
