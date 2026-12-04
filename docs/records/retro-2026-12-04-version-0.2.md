# Retro del cierre de la 0.2.0: Lenguaje y marca en el Mod

**Fecha:** 2026-12-04 · **Rama:** `version/0.2.0` · **Antes de:** PR a `main`

**Estado:** aprobada por la persona el 2026-12-04 (P1 a P5). Aplicadas en la rama: P4 (`handoff.py done` en
`.claude/gw/gw-opt-tokens.md`), P2 y P5 como T20 y T19 en la 0.3 del roadmap. P1 y P3, para el flujo, en «For
Galivelop-workflow».

## Medidas (gw-opt-tokens)

- Sesión del cierre (Opus): 51 llamadas, contexto medio 75k (suelo 49k, techo 101k), 3,84 M de entrada, sin
  compactaciones. Arranque fijo: ~27k por llamada (36 %). Subagentes: la revisión de la fase 1 (`gw-reviewer` y su
  `/code-review`, los dos en Opus), 24 llamadas y 1,45 M.
- Unas 6 llamadas (~450k de entrada) se fueron en sortear el ledger de métricas sin commit al traer `version/0.2.0`
  tras fusionar cada PR (tres veces: rama de versión, worktree de T18 y otra vez la rama de versión). En el worktree
  de T18, el apaño a mano descartó un cambio del ledger que no era una línea añadida.
- `docs/handoff.md` se leyó 14 veces por trozos (134k arrastrados); la celda «Fase / tarea» pasó del límite de 800
  caracteres y costó un commit más.
- Referencia anterior: cierre de la 0.1.0, 0,87 M (retro de la 0.1.0).

## Propuestas

**P1 · medio · flujo · traer la rama de trabajo con el ledger sin commit.** `merge-main.py` solo trae
`origin/<rama protegida>`. Tras fusionar un PR en `version/X.Y.0`, `git pull` choca con `docs/metrics/ledger.jsonl`
modificado y la sesión lo sortea a mano, con riesgo de perder líneas. Propuesta para el flujo: `merge-main.py --branch
<rama>` (o `pull.sh <rama>`) hace lo mismo que con `main` (commit del ledger y merge) para cualquier rama del remoto.
Ahorro: ~2 llamadas por PR fusionado (~150k en esta sesión). Riesgo: ninguno; hoy el apaño a mano es lo que pierde
datos.

**P2 · medio · proyecto · un PR a la rama de versión sin revisión de bloque.** T8 (PR #12) entró en `version/0.2.0`
sin commit `Findings:`, como T15 en la 0.1.0 (P2 de aquella retro, propuesto al flujo como `review-scope.py
--unreviewed` y aún sin llegar). Es la segunda vez: la regla se convierte en comprobación. Propuesta para el proyecto:
`scripts/check_reviewed_pr.py`, en el CI de cada PR a `version/*`, sale en rojo si el PR cambia código (`content` de
`.claude/gw.json` fuera) y ninguno de sus commits lleva `Findings:`. Con sus tests, en rojo sin el arreglo. Riesgo: un
arreglo de una línea pide un commit `Findings: 0` tras revisarlo en la sesión; es lo que ya pide `AGENTS.md`.

**P3 · leve · flujo · cuerpo del PR en un archivo del mismo comando.** El gancho `agent-signatures.py` lee el archivo
de `gh pr create --body-file` antes de que el heredoc del mismo comando lo cree, y rechaza la llamada. Propuesta para
el flujo: que la skill `pr` diga «escribe el cuerpo con Write y luego `gh pr create --body-file`», o que el gancho
acepte un archivo creado por un heredoc del mismo comando. Ahorro: 1 llamada por PR.

**P4 · leve · proyecto · notas de gasto.** Apuntar en `.claude/gw/gw-opt-tokens.md` como herramienta que ya ahorra
`handoff.py done "<texto>"` (añade a «Hecho» y deja 5) en vez de reescribir la sección con un script propio, que esta
sesión hizo dos veces. Riesgo: ninguno.

**P5 · leve · proyecto · barrido de `scripts/build_themes.py` (T19, para la 0.3).** Es el único script con dos leves
abiertos en `docs/records/pending.md`: no fecha ni da la fuente de los datos que caducan (versiones de Alacritty y
Konsole, límites de Konsole y Windows Terminal), y acaba en `IsADirectoryError` si hay una carpeta donde va un tema
(capturar `OSError`, dar la ruta y probarlo). Riesgo: ninguno; no toca el formato de los temas.

**Modelo de la sesión.** La regla en vigor (retro de T7, P7) es orquestar en Sonnet `medium`; esta sesión fue en Opus.
Lo elige la persona; no es una propuesta nueva.

## For Galivelop-workflow

- P1: `merge-main.py --branch <rama>` para traer cualquier rama del remoto con el ledger sin commit.
- P3: cuerpo del PR con Write antes de `gh pr create --body-file`, o el gancho acepta el heredoc del mismo comando.
- Recordatorio de P2 de la retro de la 0.1.0 (`review-scope.py --unreviewed`): se ha repetido con T8.
