import type { ReactNode } from 'react'

// Un Estado lleva siempre color e icono (docs/marca.md): este es el único sitio donde se ponen las clases de color.
export type Tono = 'bien' | 'marcha' | 'atencion' | 'fallo'

const ICONO: Record<Tono, string> = { bien: '✓', marcha: '●', atencion: '◌', fallo: '✗' }
const CLASE: Record<Tono, string> = {
  bien: 'estado-bien',
  marcha: 'estado-marcha',
  atencion: 'estado-atencion',
  fallo: 'estado-fallo',
}

export default function Estado({ tono, children }: { tono: Tono; children: ReactNode }) {
  return (
    <span className={`dato ${CLASE[tono]}`}>
      <span aria-hidden="true">{ICONO[tono]}</span> {children}
    </span>
  )
}
