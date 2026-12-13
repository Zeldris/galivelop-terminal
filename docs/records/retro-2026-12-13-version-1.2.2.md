# Retro de la 1.2.2 (T76, leves de `mod/hooks/panel.test.ts`)

**Estado:** aprobada y aplicada (P1, P2, P3 con T77 en la 1.2.3 solo para `panel.test.ts`, P4 dejada abajo para el flujo), 2026-12-13.

## Qué pasó

- T76 la hizo un `gw-worker` Sonnet en un encargo. Añadió los tests de T22, T41 y T57 y los comprobó con mutaciones
  a mano, porque `red-without-fix.sh` no sirve cuando no hay arreglo. No destapó fallos en `register.tsx`.
- La revisión la hizo un `gw-reviewer` Sonnet y encontró 1 medio: el test de la GPU a 85 °C podía pasar con la CPU de un
  test anterior. Se arregló en la sesión y una mutación confirmó el arreglo (sin la GPU en `peorEstado`, 1 fail). Los 3
  leves fueron a `pending.md`.
- Gasto (`gw-opt-tokens`): la sesión principal usó Opus, con 17 llamadas, 60k de contexto medio y 1,0 M de entrada; los
  subagentes usaron Sonnet, con 27 llamadas y 1,06 M. No hay propuestas de ahorro: el contexto quedó lejos del corte y lo
  pesado lo hicieron subagentes.

## Propuestas

- **P1 (proyecto): el encargo de un worker que cierra una tarea pide la línea del `CHANGELOG.md`.** El `pre-push` exigió
  una línea de T76 bajo `## 1.2.2` que el encargo no mencionaba. El worker la añadió y rehizo el commit con `--amend`
  antes de subir. Cambio: una línea en `.claude/gw/gw-orchestrate-dealer.md`. Riesgo: ninguno.
- **P2 (proyecto): `checkLockWait` en `.claude/gw.json`.** Un segundo `push.sh` lanzado mientras el `pre-push` del
  anterior seguía con el check falló por el candado (`checkLockWait: 0`) y hubo que repetirlo. Cambio:
  `checkLockWait: 1800`. Riesgo: un push espera hasta 30 min detrás de otro check en vez de fallar enseguida, lo que es
  aceptable en segundo plano.
- **P3 (proyecto): barrido T77 para la 1.2.3.** El archivo con más leves abiertos es `mod/hooks/panel.test.ts`, con 3,
  todos de la revisión de T76:
  - a la Línea de estado le falta el contraste en el test de T41;
  - `miniPuesto` no se restaura;
  - el doble de `process.run` casa por `includes` sobre el JSON.

  Otros archivos tienen 2 leves cada uno (`scripts/test_paletas_marca.py`, `scripts/check_reviewed_pr.py`, `plugin.rs`,
  `palette.test.ts`, `mod/hooks/pane.test.ts`, `installer/nucleo/tests/ordenes_claude.rs`, `ia-local.test.ts`). Un
  barrido de tests del Mod podría juntar `panel.test.ts`, `pane.test.ts`, `palette.test.ts` e `ia-local.test.ts`.
- **P4 (flujo): `push.sh` reconoce el candado del check.** Hoy trata el rechazo por candado como un error no transitorio
  y lo dice solo en la salida del gancho. Podría esperar o decir «hay otro check en marcha» en su última línea. Va en
  la sección de abajo.

## For Galivelop-workflow

- `push.sh`: cuando el `pre-push` falla porque otro check tiene el candado, decirlo en la última línea (o esperar a que
  acabe) en vez de dar el mensaje genérico «a hook or the remote rejected it»; con la salida recortada con `tail`, la
  causa se pierde.
- `red-without-fix.sh` no cubre los tests añadidos sin arreglo (barridos de tests): la comprobación se hace con una
  mutación a mano. Una opción `--mutate '<sed>' <archivo>` haría la mutación y la revertiría sola.
