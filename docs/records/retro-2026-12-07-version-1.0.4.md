# Retro de la 1.0.4 (T36 y T37)

**Estado:** aprobada por la persona el 2026-12-08 y aplicada: R1 en la 1.0.4 (`check_changelog.py` en ramas `version/X.Y.Z`), R2 (T38) a la 1.0.5 y R3 al flujo, abajo.

Sesión de T37 (tras el `/clear` de T36): barrido de `scripts/limpiar.py` con un `gw-worker`, revisión de bloque con
`gw-reviewer` (2 medios arreglados por otro `gw-worker`, 6 leves a pendientes), CI en verde en `9f8b0eb` y `13fb957`.
Gasto (`gw-opt-tokens`): principal 32 llamadas a 67k de media, 2,15 M (41 % arranque fijo); subagentes 30 llamadas,
1,02 M; todo en Sonnet. No hay nada grande que recortar: ni lecturas grandes ni repetidas que pesen, y el contexto
no pasó de 84k.

## Propuestas, de más a menos grave

### R1. `check_changelog.py` no mira las ramas de arreglos (proyecto)

`scripts/check_changelog.py` solo exige `## X.Y.Z` en una rama `version/X.Y.0` (`VERSION_BRANCH`, línea 19); en
`version/1.0.4` dice «no es una rama de versión» y no exige nada. La entrada `## 1.0.4` se añadió a mano, porque la
recordó la sesión. Desde la 1.0.1, las versiones de arreglos van en `version/X.Y.Z`.

Cambio: que la expresión acepte `version/X.Y.Z` y exija `## X.Y.Z` de esa misma rama, con un test que vea el rojo en
`version/1.0.4` sin la entrada. Coste: pequeño (un `gw-worker`). Riesgo: ninguno; un rojo nuevo en ramas de arreglos
sin entrada es justo lo que se busca.

### R2. T38 para la 1.0.5: los leves de `scripts/limpiar.py` (proyecto)

`limpiar.py` sigue siendo el script con más leves abiertos: los 6 de la revisión de bloque de T37 en `pending.md`
(`raiz_principal` en un submódulo o repo bare, huérfanas cuyo proceso sigue vivo, `ABIERTAS` repetida en
`test_pruebas.py`, `tamano` sin los bloques de directorio, la lista «Casos límite» de `test_limpiar.py` y los tests de
umbral que dependen de `st_blocks`). La persona elige cuáles entran. Lo siguiente sería `marca.rs`, con 3 leves.

### R3. El gancho `Stop` frena el turno sin motivo en dos casos (flujo)

Va abajo, para el flujo.

## For Galivelop-workflow

- `before-stop.py`, CI pendiente: pide programar la comprobación del CI aunque ya haya un `ci-status.py --wait`
  corriendo en segundo plano en esa sesión, que ya la despertará. Pasó dos veces y costó un turno cada vez. Cambio:
  que `ci-status.py --wait` deje una marca (pid o archivo con el sha) y que `before-stop.py` no avise si la espera de
  ese commit sigue viva.
- `before-stop.py`, cambios sin bitácora: frena el turno cuando los cambios sin commit son de un `gw-worker` que
  sigue editando el árbol principal. Hacer commit en ese momento partiría su trabajo. Cambio: no avisar mientras haya
  un subagente vivo en la sesión, o que el reparto de `gw-orchestrate-dealer` use worktree por defecto.
- El gancho `PreToolUse:Agent` que manda leer `.claude/gw/gw-orchestrate-dealer.md` avisa cuando el subagente ya
  está lanzado. Cambio: que `gw-selector` nombre esos archivos en su primer paso.
