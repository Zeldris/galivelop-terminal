# Retro del cierre de la 0.3.0: Saber qué se espera

**Fecha:** 2026-12-05 · **Rama:** `version/0.3.0` · **Antes de:** PR a `main`

**Estado:** aprobada por la persona el 2026-12-05 (P1 a P4, Q-127 a Q-130). Aplicadas en la rama: P1 en
`.claude/gw/gw-selector.md`, P2 en `.claude/gw/gw-opt-tokens.md` y P3 como T24 en la 1.0 del roadmap. P4, para el
flujo, en «For Galivelop-workflow».

## Medidas (gw-opt-tokens)

- Sesión de T23 (la última de la 0.3, sin compactaciones): principal 88 llamadas, 85 en Opus, contexto medio 113k (suelo
  51k, techo 164k), 9,94 M de entrada. Arranque fijo: ~28k por llamada (25 %). Subagentes: 3, 87 llamadas y 6,25 M
  (el `gw-worker` en Sonnet, 57 llamadas y 4,46 M; la revisión de fase 1, `gw-reviewer` y su `/code-review`, los dos en
  Opus, 30 llamadas y 1,79 M). Total, 16,2 M.
- T23 empezó con diseño (grilling, Opus bien elegido) y siguió en la misma sesión con la implementación y la revisión:
  la conversación pesaba 114k al cerrar la tarea. `GLOSSARY.md` se leyó 6 veces (103k arrastrados) y
  `mod/hooks/register.tsx` 7 (218k).
- `ci-status.py --wait` se corrió 4 veces en primer plano (cada llamada, ~113k de contexto), cuando `AGENTS.md` pide
  `--wait` en segundo plano.
- Cierre de la 0.3 (esta sesión, tras `/clear`): ~5 llamadas para comprobar a mano que T19 (PR #23) tenía revisión;
  no llevaba commit `Findings:` porque entró antes de `check_reviewed_pr.py` (T20). Su código (15 líneas) se revisó
  en la sesión: sin hallazgos.
- Referencias anteriores: T7 entera, 46,2 M; cierre de la 0.2.0, 3,84 M en la sesión principal.

## Propuestas

**P1 · medio · proyecto · diseño e implementación en dos sesiones.** Cuando una tarea empieza con diseño, el commit de
su spec cierra el diseño y lleva `Siguiente: /clear y /model sonnet para implementar`; la implementación la orquesta
Sonnet `medium` (regla P7 de la retro de T7, que T23 no siguió porque el selector vio «diseño» al empezar y nadie
volvió a mirarlo). Forma: una línea en `.claude/gw/gw-selector.md` (notas del selector para el proyecto, nuevo):
«una tarea con diseño cambia de fila al cerrar su spec: vuelve a pasar el selector». Ahorro estimado en T23: unas 45
llamadas a ~60k en Sonnet en vez de ~113k en Opus, unos 2,4 M de entrada y el precio menor del modelo. Riesgo: la
sesión de implementación no tiene la conversación del diseño; lo cubre la spec (`docs/tasks/T<n>.md`), que es lo que
ya se pasa a los subagentes. Si se olvida algo, saldrá en la revisión de fase 1 como hallazgo de spec.

**P2 · medio · proyecto · revisión de fase 1 sin el envoltorio `gw-reviewer`.** En T23, `gw-reviewer` (16 llamadas,
0,94 M) solo lanzó `/code-review` en otro subagente (14 llamadas, 0,85 M): el coste doble ya apuntado (F1 de la retro
del 2026-12-03) sigue ahí. Mientras el flujo no lo arregle, la revisión de fase 1 de cada tarea se lanza con
`/code-review --max-findings all` desde la sesión principal tras el `/clear` de cierre (lo que el selector permite y
lo que hizo este cierre), no con un `gw-reviewer`. Forma: una línea en `.claude/gw/gw-opt-tokens.md` («Ajustes en
vigor»). Ahorro: ~0,9 M por tarea revisada. Riesgo: la revisión corre en un contexto con la bitácora del arranque
(~15k), no limpio del todo; no lleva la conversación de la implementación, que es lo que importa.

**P3 · leve · proyecto · barrido de `usoIA` y el sondeo de modelos de IA (T24, para la 1.0).** `mod/hooks/register.tsx`
es el script con más leves abiertos (10 en la 0.3); el bloque de T23 tiene 6 del mismo trozo, recién escrito:
`--think` con valor por omisión en `SIN_VALOR_OLLAMA`; `palabrasDe` corta dentro de un heredoc; `usoIA` no salta
envoltorios con opciones (`timeout 60`, `env X=y`, `nice -n 5`, `sudo -u x`); una palabra entre comillas que empieza por
`<` o `>` se toma por redirección; `hostOllama` con host vacío, `::1` sin corchetes y `[::]`; un sondeo de más de 1 s
borra las filas durante 60 s (conservar lo último hasta el segundo fallo). Todos con su test en rojo sin el arreglo.
Riesgo: ninguno; no cambia lo que se ve con un servidor que responde.

**P4 · leve · flujo · `ci-status.py --wait` en primer plano.** La regla está en `AGENTS.md` y se rompió 4 veces en
una sesión. Propuesta para el flujo: que `ci-status.py --wait` sin terminal de segundo plano (o con la variable que
deje Claude Code) avise «córrelo en segundo plano» y salga, o que el gancho de Bash lo rechace en primer plano. Ahorro:
~3 llamadas de contexto largo por tarea.

**Recordatorio para el flujo:** `review-scope.py --unreviewed` (P2 de la retro de la 0.1.0) habría ahorrado las ~5
llamadas de comprobar T19 en este cierre; en el proyecto, `check_reviewed_pr.py` ya lo cubre desde T20.

## For Galivelop-workflow

- P4: `ci-status.py --wait` en primer plano, que avise o lo rechace un gancho.
- F1 (retro del 2026-12-03), otra vez: `gw-reviewer` lanza `/code-review` en otro subagente y la revisión se paga dos
  veces (~0,9 M en T23).
- Recordatorio: `review-scope.py --unreviewed` (retro de la 0.1.0, P2).
