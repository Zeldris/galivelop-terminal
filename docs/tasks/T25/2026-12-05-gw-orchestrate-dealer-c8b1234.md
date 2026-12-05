# 2026-12-05 · gw-orchestrate-dealer · pending · T25

<!-- Campo commit (el tercero del título): `pending` hasta que el trabajo está en un commit; luego, su sha. -->

## Why

Paso 3 de T25 (primera mitad): los tokens, las tipografías del binario y el test de marca van antes que la pantalla.

## Alternatives

Un TTF por peso (se descartó: los variables de google/fonts dan los pesos en Freya 0.5.4, comprobado en `tests/fuentes.rs`); colores de Estado públicos y un test que mire su uso (se descartó: privados, solo salen con su icono).

## Changed because

El test de marca rechaza además por nombre los componentes de Freya con radios, sombras o movimiento propios.
