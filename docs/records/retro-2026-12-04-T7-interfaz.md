# Retro de T7: interfaz Tauri del Instalador

**Fecha:** 2026-12-04 · **Rama:** `agent/T7-interfaz-instalador` · **Antes de:** PR a `version/0.1.0`

**Estado:** aprobada por la persona el 2026-12-04 (P1 a P7). Aplicadas en la rama: P1 (`designReferences`), P2
(`installer/scripts/medir-pantalla.py` y su línea en `REVIEW.md`), P3 (T16 en el roadmap, para la 0.2), P7 (notas de
`gw-opt-tokens`). P4 a P6, para el flujo, en «For Galivelop-workflow». También decidido: el Emulador no encontrado
lleva la casilla desactivada (la ficha de T7 cambia, no el código).

## Medidas (gw-opt-tokens)

- Sesión principal (Opus): 173 llamadas, contexto medio 114k, 19,8 M de entrada, 2 compactaciones (presupuesto 3).
  Tramos de 118k/167k, 116k/165k y 104k/124k (medio/techo).
- Subagentes: 21, 417 llamadas, 26,5 M. Al que hizo la composición se le reanudó para los arreglos y llegó a
  52 llamadas con 119k de contexto medio (6,2 M), más que ningún otro.
- Arranque fijo de cada llamada: ~28k (25 %).

## Propuestas

**P1 · medio · proyecto · composición en los encargos de pantalla.** La primera pantalla salió «genérica»: el encargo
pasó los tokens de `docs/marca.md` pero no cómo compone el Portal. Hubo que rehacerla (composición y arreglos:
~8,5 M de entrada). Ya existe la sección «Composición del Instalador» en `docs/marca.md`. Falta ponerla en
`designReferences` de `.claude/gw.json`, junto con `Portal-Galivelop/src/estilos/`, para que `gw-selector` y `grilling`
contrasten cada propuesta de pantalla con ella.
Riesgo: ninguno. Contrapeso: la revisión compara el resultado con esa sección.

**P2 · medio · proyecto · medir la pantalla en un navegador.** El escritor no tenía navegador y dio la altura por
cálculo (781 px reales frente a 720). El revisor sí la midió con Chromium y su script. Propuesta: subir ese script
(build de Vite con `invoke` simulado, 6 emuladores, 960×720, claro y oscuro) a `installer/scripts/medir-pantalla.py`.
Su orden irá en la ficha de cada tarea de pantalla y en `REVIEW.md`. No entra en el check, porque haría falta Chromium
en el CI.
Riesgo: que se quede sin correr. Contrapeso: el revisor lo corre siempre que haya cambios en `installer/src/estilos/`.

**P3 · leve · proyecto · barrido de `marca.test.ts`.** Es el archivo con más hallazgos leves abiertos en
`docs/records/pending.md`: 4, todos del paso 4A.
- `clip-path` que no sea `polygon`, `filter`, `mask` y `scroll-behavior`.
- Estilos en línea por `el.style` o `setAttribute`.
- `PERMITIDOS` global en lugar de un mapa por token.
- Medidas negativas y otras unidades.

Se propone T16 para la 0.2.0, que los cierre los cuatro.

**P4 · medio · flujo · `/code-review` dentro de `gw-reviewer` eligió otro rango.** En la revisión de la composición
revisó `23a29f4` (solo documentos) en vez de la rama del encargo. El revisor lo notó, lo descartó y revisó a mano.
Es el mismo coste ya apuntado como F1 (dos revisiones del mismo diff).

**P5 · leve · flujo · arreglos al escritor con el contexto ya alto.** La regla de devolverle los arreglos al
escritor (SendMessage) ahorra rehacer lo que ya sabe. Con 100k de contexto o más, un subagente nuevo con el archivo de
hallazgos arranca con ~19k. Propuesta: un umbral en `gw-orchestrate-dealer`.

**P6 · leve · flujo · `push.sh` falla en falso.** Un commit local hecho mientras `push.sh` corría el `pre-push` dejó
el remoto en un descendiente del commit esperado, y `push.sh` salió con 1. Debería dar por bueno un remoto que contiene
el commit que se quería subir.

**P7 · medio · proyecto · modelo de la sesión principal.** La sesión orquestó casi siempre en Opus; `gw-selector`
recomienda Sonnet `medium` para orquestar, salvo en diseño. Propuesta: en la 0.2.0, orquestar en Sonnet y pasar a Opus
solo en las decisiones de diseño (como la composición).
Riesgo: peores decisiones al juntar o revisar. Contrapeso: las revisiones siguen en `gw-reviewer`, y
`metrics.py quality` compara los hallazgos por modelo.

## For Galivelop-workflow

- P4: `gw-reviewer` tiene que pasar a `/code-review` la base y la rama del encargo, y comprobar que el rango
  revisado es ese.
- P5: umbral de contexto (~100k) para dejar de reanudar al escritor y repartir los arreglos a uno nuevo.
- P6: `push.sh` acepta un remoto que desciende del commit esperado (`git merge-base --is-ancestor`).
