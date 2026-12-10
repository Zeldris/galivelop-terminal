# Retro de la 1.0.9 (T49, T50)

**Estado:** aprobada y aplicada (P1-P5), 2026-12-10

Fuentes: `gw-opt-tokens` de este cierre (`measure.py` por sesión), registros de los subagentes, `pending.md`,
`task.py deviations` (sin desvíos nuevos) y los commits de `version/1.0.9`.

## Medido

Cuatro sesiones de la rama. Principal: 123 llamadas, 11,4 M de entrada, contexto medio 64-104k. Subagentes: 9,9 M.
Total: ~21,3 M, sin compactaciones.

## Qué fue bien

- T49 se hizo con un `gw-worker` y una ficha corta; la revisión no encontró nada grave ni medio.
- T50 contestó su pregunta (se queda Konsole) sin dejar código en el repo.

## Propuestas

### P1 — La revisión de T49 se pagó dos veces (proyecto)

Se lanzó a las 10:00:36 UTC y el `/clear` llegó 28 s después; la sesión siguiente no sabía que seguía en marcha y
lanzó otra. Unos 1,7 M en Opus (8 % del total). En `.claude/gw/gw-orchestrate-dealer.md`: antes de lanzar una
revisión en segundo plano, la bitácora dice «revisión en marcha» y de qué rango; la sesión que lo lea espera su aviso.
Riesgo: si el aviso no llega, se relanza a mano.

### P2 — Código desechable sin revisión (proyecto)

El script de medida de T50 pasó por un revisor y un worker de arreglos (~1,3 M) y se quitó del repo el mismo día.
En `.claude/gw/gw-selector.md`: un script de un solo uso para tomar una decisión va en `spike/<tema>`, sin revisión
ni arreglos; si se queda en el repo, entra entonces con ficha, test y revisión. Riesgo: una medida errónea que no
cace nadie; la sesión comprueba las cifras contra una segunda fuente antes de darlas.

### P3 — Modelo del revisor: la nota está donde no se lee (proyecto)

`gw-opt-tokens.md` ya dice «Opus solo si el diff toca `.githooks/`, `.claude/gw/scripts/` o seguridad», pero esa
skill se carga al cerrar. T49 y T50 se revisaron en Opus sin tocar nada de eso. Mover la nota a
`.claude/gw/gw-orchestrate-dealer.md`, que se lee al lanzar. Riesgo: menos hallazgos en Sonnet; se vigila con
`metrics.py quality`.

### P4 — `docs/roadmap.md` leído entero (proyecto)

Un `cat` en T50: ~443k arrastrados. Añadirlo a `wholeReadDenyPaths` de `.claude/gw.json` con el aviso
`roadmap.py show T<n>` / `list <versión>`. Riesgo: ninguno.

### P5 — Barrido de los leves de `plugin.rs` (T51, proyecto)

Para la 1.0.10, los cuatro leves de T49 en `plugin.rs` de `pending.md`: `destino()` llamado dos veces por entrada;
`ErrorMod::Varios` sin tope ni deduplicación; el error de `marketplace list --json` descartado; una carpeta ilegible
contada como inexistente. Riesgo: ninguno.

## For Galivelop-workflow

- `before-stop.py` pide `/clear` al cerrar la tarea aunque haya un subagente en segundo plano; en la 1.0.9 acabó en
  una revisión repetida. Propuesta: que no lo pida mientras haya uno en marcha.
- `gw-reviewer` sigue pagando dos registros, cuarta versión seguida: quien lanza el agente aparte es la skill
  `/code-review`. Propuesta ya hecha en la retro de la 1.0.8.
- El aviso «review overdue» contó 2289 líneas en un bloque cuyo diff neto no tiene código (un script añadido y
  quitado). Propuesta: medir el diff neto.
