# Retro de la 1.1.0 (T44 y T41)

**Estado:** aprobada y aplicada (P1; P2 con los puntos 1, 2, 4 y 6; P3), decidida por la persona el 2026-12-11

## Medido

| | Llamadas | Entrada | Modelo |
|---|---:|---:|---|
| T44 (desde el contrato), principal | 63 | 7,55 M (contexto medio 120k, techo 154k) | Sonnet |
| T44, 3 subagentes | 68 | 5,55 M | Sonnet |
| T41, principal | 39 | 3,55 M (contexto medio 91k) | Sonnet |
| T41, 3 subagentes | 35 | 2,32 M | Sonnet |

## Qué fue bien

- Sin compactaciones; cada tarea con un solo `gw-worker` de código y un solo `gw-reviewer`.
- El `pre-push` paró un test del Mod en rojo antes de subir.

## Propuestas

### P1 — `/clear` entre el diseño y la implementación (proyecto, gasto)

El tramo de T44 que empieza al escribir el contrato ya partía de 86k y llegó a 154k, a 6k del corte. Línea en
`.claude/gw/gw-orchestrate-dealer.md`: «Con el contrato en la ficha, subido, pide `/clear` antes de repartir». Ahorro
estimado: ~2 M en una tarea como T44 (63 llamadas × ~35k). Riesgo: se pierde un matiz hablado y no escrito; lo cubre la
ficha, que ya recoge las decisiones.

### P2 — T54 en la 1.1.1: barrido de los leves de la 1.1.0 (proyecto)

La persona elige cuáles entran; cada arreglo de código con su test en rojo.

1. `mod/hooks/pane.test.ts` «table: rows asked, states, effort, cost…» pasó de 5000 ms en el `pre-push` y paró una subida.
2. «grun 0.6 or later» (`README.md`, `docs/tasks/T41.md`) sin fecha ni fuente, y sin etiqueta publicada con `grun status`.
3. `register.tsx` y `T41.md` no citan `grun/status.py` (`TIMEOUT_S`) al hablar de los 2 s.
4. `grun` lee `GRUN_OLLAMA_URL` y el Mod `OLLAMA_HOST`: con otro puerto el aviso no sale o habla de otro Ollama.
5. Ningún test comprueba que las filas de grun no salgan en `/gvterm mini` ni en la Línea de estado.
6. `mod/README.md` conserva el resumen antiguo del Mod.

Las pruebas de humo (`enlace.rs`, `grun` real, botón del manual en AppImage y Windows) quedan en `pending.md`: dependen
de una máquina concreta. Recomendación: 1, 2, 4 y 6.

### P3 — T28 pasa a la 1.2.0 (proyecto)

La 1.1.0 sale sin G1-G12. T28 pasa a una sección `1.2` del roadmap; T27 también, salvo que se quiera como 1.1.x.

## Visto y sin propuesta

- Un `cat` de varios documentos a la vez (`docs/tasks/T23.md` entero entre ellos) arrastró 190k en T41. La regla de las
  fichas ya existe; una vez, se mira si se repite.

## For Galivelop-workflow

- Un commit hecho mientras `push.sh` corre el check sube sin pasar por el `pre-push` (pasó con `eb2c602`, 2026-12-10; el
  CI salió verde). `push.sh` debería subir el SHA que comprobó, no la punta de la rama.
