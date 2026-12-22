import { test as deKit, type TestRest } from 'claude-code/testing'

// El `test` de todos los tests del Mod. El kit no tiene un plazo común (solo `timeoutMs` por test, 5 s si no se dice) y
// cada test que llama a `$` carga `register.tsx` de nuevo: con la máquina muy cargada se pasaban de 5 s, cada vez unos
// distintos (T91). Un `timeoutMs` propio manda sobre este.
const PLAZO_MS = 30_000

export function test(nombre: string, ...resto: TestRest): void {
  const [opciones, cuerpo] = resto.length === 2 ? resto : [{}, resto[0]]
  deKit(nombre, { timeoutMs: PLAZO_MS, ...opciones }, cuerpo)
}
