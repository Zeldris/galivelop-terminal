# Retro de la 1.0.2 (T32, barrido del Mod)

**Estado:** aprobada y aplicada (R1, R2 y R3; Q-146 a Q-148, 2026-12-07): regla del troceador y de la ruta en los leves en `REVIEW.md`, T33 en la 1.0.3 con los 7 leves de T10 y los 3 de opciones de T24; `$[1<<2]` y las comillas inversas, cerrados como fuera de alcance.

Sesión: T32 en tres bloques con `gw-worker` (Sonnet), revisión de bloque en sesión y fase 1 con `gw-reviewer`.
Gasto: 8,7 M de entrada (principal 5,17 M en Opus, 60 llamadas a 86k de media; subagentes 3,54 M). `gw-opt-tokens`
de la fase 2 aplicado: Q-144 (`docs/questions.md` en `wholeReadDenyPaths`) y Q-145 (`gw-reviewer` vale en la fase 1).

## Propuestas, de más a menos grave

### R1. Alcance de `trocear` y `palabrasDe` en `REVIEW.md` (proyecto)

El troceador de órdenes de shell de `mod/hooks/register.tsx` genera leves en cada revisión: T24 dejó cinco
(`pending.md`, T24), el bloque 3 de T32 arregló el heredoc en `$(…)` (b) y la fase 1 encontró `<<<` y `#` en `$(…)`;
queda la observación de las comillas inversas. Cada ronda cuesta una revisión y un arreglo, y la lista no se acaba:
es shell.

Cambio: una regla de criterio en `REVIEW.md`: `trocear` es una heurística para reconocer el uso de una IA local; un
caso entra como hallazgo solo si una orden que una persona escribiría da un resultado equivocado en pantalla
(un uso de IA no visto o uno falso). Los demás (`$[1<<2]`, `let x<<=2`, comillas inversas con heredoc) se cierran
como fuera de alcance. Riesgo: un caso real tomado por raro; contrapeso: el hallazgo lo reabre con la orden real.

### R2. Barrido T33 para la 1.0.3: leves de `register.tsx` que T32 no recogió (proyecto)

`register.tsx` sigue siendo el script con más leves abiertos. Propuesta de T33, la persona elige cuáles entran:

- T10 (7): «desconocido» con «0s»; `Workflow` con `result.error` que se queda «● trabaja»; `CronDelete` y
  `CronCreate` sin `nextFireAt`; `enTiempo` («en 60m»); constantes 6000 y 15000 repetidas; avisos de filas
  «desconocido»; tests de `segundo-plano.test.ts` que pasan sin el código.
- T24 (5): `env -S`; `sudo -r/-t`; `sudo -V|-K|-v|--help` y `--version` que no ejecutan; y, si R1 no los cierra,
  `$[1<<2]`/`let x<<=2` y la continuación `\` en `palabrasDe`.

### R3. Los leves sin ruta se escapan del barrido (flujo; ver abajo)

La R3 de la 1.0.1 agrupó por el script que nombra cada línea: los leves de T10 y T24 no nombran `register.tsx` y T32
no los vio (12 de 22). En el proyecto, mientras el flujo no lo cambie: cada leve nuevo de `pending.md` empieza por la
ruta del archivo que toca.

## For Galivelop-workflow

- `handoff.py add-pending` (y la regla de barrido de `retro`): un leve de revisión lleva la ruta del archivo; sin ella,
  el barrido por script lo pierde (galivelop-terminal 1.0.2: 12 leves de `register.tsx` fuera de T32).
- F1 parece arreglado: en la 1.0.2 un `gw-reviewer` con `/code-review` dejó un solo registro de subagente (23 llamadas,
  1,39 M), sin la revisión doble.
