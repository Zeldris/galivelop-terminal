# Retro · 1.2.1 (T75)

**Estado:** decidida y aplicada (2026-12-13, la persona sigue las recomendaciones, Q-203 a Q-206): P1 aplicada (✗ con contexto o límite ≥85 % se queda), P2 aplicada (comentario de los 2 s de `grun` cerrado en la 1.2.1), P3 aceptada como T76 en la 1.2.2, P4 apuntada para el flujo

T75 (barrido de `register.tsx`) se hizo en una sesión en Sonnet: 47 llamadas, contexto medio 76k, techo 97k, 3,58 M
de entrada; revisión con un `gw-reviewer` (Sonnet, 4 llamadas, 0,12 M) sin graves ni medios, 3 leves (2 arreglados,
el tercero lo decide la persona). Sin desvíos de alcance nuevos. Es la versión más barata de las últimas.

## Propuestas

1. **P1 · ✗ con contexto o límite ≥85 %** (proyecto, leve 3 de la fase 1). T75 cambió el botón de Sesión de ◌ a ✗
   con contexto o límite ≥85 %, como el magenta de la barra. La persona lo confirma (Q-203).
2. **P2 · Cerrar el comentario de los 2 s de `grun`** (proyecto). El leve de T41 llevaba abierto desde la 1.1.0 porque
   pedía leer `grun/status.py` de galivelop-runtime. Un subagente Haiku lo lee y el comentario de `register.tsx` y la
   ficha `docs/tasks/T41.md` citan el archivo, la línea y el commit (Q-204). T75 queda hecha entera.
3. **P3 · Barrido T76 en la 1.2.2** (proyecto). El archivo con más leves abiertos tras T75 es
   `mod/hooks/panel.test.ts` (3 en `pending.md`): `/gvterm-full` con `isFullscreen` falso (T22); las filas de grun no
   salen en `/gvterm mini` ni en la Línea de estado (T41); el peor Estado por botón solo cubre ✗ en Procesos, faltan ◌
   y ✗ de Máquina (T57). Id: `T76` (`handoff.py next-id T`). Aceptada (Q-205).
4. **P4 · El guarda de lecturas enteras no ve los rangos** (flujo, ver abajo). Aceptada (Q-206).

## Gasto (`gw-opt-tokens`)

- ~260k arrastrados por lecturas a trozos: `docs/roadmap.md` 7 veces con `sed -n` por rangos (61k), `pending.md` 7
  (59k), `handoff.md` 4 (47k). `roadmap.py show T75` daba la fila; `wholeReadDenyPaths` solo para la lectura entera.
- `register.tsx` 9 lecturas (91k): razonable para un barrido que toca 5 sitios; sin propuesta.
- Arranque fijo: ~25,6k por llamada (34 %); solo baja con menos llamadas.

## Skills

`gw-selector` y `gw-reviewer` (Sonnet) cumplieron; el arreglo de leves pequeños en la sesión (regla de la 1.2.0, P2)
salió bien. Sin cambios a `gw-orchestrate-dealer` ni `pr`.

## For Galivelop-workflow

- **`whole-read.py` y los rangos.** `wholeReadDenyPaths` bloquea leer entera una ruta (`docs/roadmap.md`), pero no
  `sed -n a,bp`, `head` ni `tail` sobre ella; en la 1.2.1 eso fueron 7 lecturas y 61k arrastrados con `roadmap.py
  show` a mano. Propuesta: que el guarda avise (no bloquee) de una lectura por rangos de una ruta denegada y repita la
  alternativa que ya da para la lectura entera. Ahorro estimado ~60k por sesión; riesgo para la calidad: ninguno.
