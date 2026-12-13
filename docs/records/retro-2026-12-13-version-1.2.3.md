# Retro de la 1.2.3 (T77, leves de `mod/hooks/panel.test.ts`)

**Estado:** aprobada y aplicada (P1 en `AGENTS.md`, P2 en `gw-opt-tokens.md`, P3 como T78 en el roadmap), 2026-12-13.

## Qué pasó

- T77 la hizo un `gw-worker` Sonnet en un encargo de 9 llamadas. La fase 1 se revisó en la sesión (diff trivial), sin
  hallazgos. CI en verde en `598b228` y `b36dcdb`.
- Gasto (`gw-opt-tokens`, sesión de T77): principal 14 llamadas, 65k de contexto medio, 0,90 M de entrada; el worker,
  0,33 M; total 1,23 M. Sin compactaciones ni resultados grandes.
- Desviaciones del guarda de alcance: ninguna nueva.

## Propuestas

- **P1 (proyecto): un barrido que solo toca tests no abre versión propia.** Va en la rama del siguiente cambio de
  producto. La 1.2.3 solo cambia tests y aun así paga fase 1, retro, PR, tag y release de tres paquetes. Cambio: una
  línea en `AGENTS.md`, «Reglas del proyecto». Riesgo: los leves de tests esperan más.
- **P2 (proyecto): «Referencias medidas» de `.claude/gw/gw-opt-tokens.md` guarda solo las 3 últimas.** El archivo se
  lee entero en cada cierre (4,5k tokens) y esa sección crece con cada versión. Riesgo: las cifras antiguas quedan solo
  en git.
- **P3 (proyecto): barrido T78, los 3 leves de `installer/nucleo/src/ejecutor.rs`, en la 1.2.4.** Es el archivo con más
  leves abiertos:
  - T36: el test `programa_inexistente_da_no_encontrado` se apaga sin `PATH` y solo mira que haya un valor; además
    `path_de_ordenes` se calcula dos veces.
  - T56: `carpeta_legible` usa `read_dir`, que falla en una carpeta `--x` que sí deja leer `settings.local.json`.
  - T6: `ejecutar_con_entrada` ignora cualquier error al escribir la entrada estándar, no solo `BrokenPipe`.
