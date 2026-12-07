# Retro de la 1.0.3 (T33, T34, T35 y pruebas de la persona)

**Estado:** aprobada por la persona el 2026-12-07 y aplicada: R1 (cómo lanzar el Instalador con el `PATH` del escritorio y prueba C32), R2 (T36) y R3 (T37, los cinco leves) en la 1.0.4; R4 al flujo, abajo.

Sesión: pruebas de la persona con el AppImage de la 1.0.3 (A y B bien), H14 hallado por la persona y arreglado en T35,
fase 1 con `gw-reviewer` (3 leves: 2 arreglados por `gw-worker`, 1 a pendientes). Gasto: principal 84 llamadas a
92k de media, 7,75 M; subagentes 0,3 M. `gw-opt-tokens` de la fase 2 aplicado (P1, P3; P4 a la 1.0.4; P2 abajo, al
flujo).

## Propuestas, de más a menos grave

### R1. Probar el Instalador como lo abre la persona: desde el escritorio (proyecto)

H14 (sin `claude` al abrir el AppImage con doble clic) pasó tres versiones sin verse: todas las pruebas del agente
lanzan el AppImage desde una terminal, cuyo `PATH` lleva `~/.local/bin`; el de Plasma no. Lo vio la persona con una
captura, y el diagnóstico costó ~300k (dos capturas y lecturas de `plugin.rs`).

Cambio: en `docs/pruebas-manuales.md`, «Cómo se prueba aquí», una línea: el AppImage se prueba con el entorno del
escritorio, `env PATH="$(tr '\0' '\n' < /proc/$(pgrep -x plasmashell)/environ | sed -n 's/^PATH=//p')" <AppImage>`, y
una prueba C nueva: «Abierto con doble clic desde el escritorio, el bloque del Mod lee el estado». Riesgo: ninguno.

### R2. T36 para la 1.0.4: el Instalador y el Mod puesto a mano (proyecto)

Con el Mod copiado en `~/.claude/mods/gvterm` (`gvterm@inline` en `claude plugin list`), el Instalador dice
instalada «sin dato» y ofrece INSTALAR, que lo cargaría dos veces; y el «Detalle» de «no encuentro claude» no dice en
qué `PATH` buscó (P4 de `gw-opt-tokens`). Los dos están en `pending.md`. Cambio: fila T36 en la 1.0.4 que los recoge.
Riesgo: ninguno; es una tarea con su revisión.

### R3. Barrido T37 para la 1.0.4: los leves de `scripts/limpiar.py` (proyecto)

`scripts/limpiar.py` (T34) es el script con más leves abiertos, cinco con su test:

- cerrojo no retenido entre `cerrojo_tomado()` y el borrado de `installer/target`;
- `tamano` cuenta dos veces los hard links de cargo;
- `ExecStart` sin comillas ni `%%`;
- la unidad sin `Nice=` ni `IOSchedulingClass=idle`, y `instalar` desde un worktree apunta a esa copia;
- `scripts/test_limpiar.py`: enlaces simbólicos y prueba de humo de `git worktree prune`.

La persona elige cuáles entran. Riesgo: ninguno.

### R4. Esperar el CI en el mismo turno del push (flujo)

Ver «For Galivelop-workflow».

## For Galivelop-workflow

- **`push.sh` deja lanzada la espera del CI.** Tras cada push, el gancho `Stop` (`before-stop.py`) obliga a volver si
  el CI sigue en marcha; en la 1.0.3 eso fueron 4 turnos extra (~12 llamadas a 92k, ~1 M). Propuesta: que `push.sh`
  termine imprimiendo la orden exacta para dejar en segundo plano (`ci-status.py --wait`), o una opción
  `push.sh --wait-ci` que la lance, y que la regla de `AGENTS.md` («Relevos») diga lanzarla en el mismo turno del push.
- **`red-without-fix.sh` y tests en el mismo archivo que el arreglo.** En Rust el test vive en el `mod tests` del
  archivo del arreglo; revertir el archivo revierte el test y el script no puede decir nada útil. Propuesta: una
  opción `--keep-tests` que restaure solo lo de fuera del `#[cfg(test)]`, o decir en la regla que entonces se quita a
  mano la línea del arreglo (como se hizo en T35).
