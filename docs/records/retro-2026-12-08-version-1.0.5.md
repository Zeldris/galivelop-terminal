# Retro de la 1.0.5 (T38 y flujo 0.10.2)

**Estado:** aprobada y aplicada (2026-12-08, Q-156 a Q-158 ok): P1 aplicada (`scripts/test_main_al_final.py`), P2 aplicada (T39 en la 1.0.6 del roadmap), P3 aprobada y dejada para el flujo en «For Galivelop-workflow». Además, la persona pidió activar GVSDealer: `gvsd` 0.1.0 instalado con `uv tool install` y `gvsd.enabled: true` en `.claude/gw.json`.

## Qué pasó

- T38: leves de `scripts/limpiar.py`; `scripts/check_changelog.py` compara la versión de `installer/Cargo.toml` y
  `mod/.claude-plugin/plugin.json` con la rama (el primer tag `v1.0.4` falló por una versión sin subir: el fallo ya es una
  comprobación). Texto nuevo de `miniNoPuesto` (Q-153). Flujo actualizado a Galivelop-workflow 0.10.2 (Q-154, Q-155).
- Fase 1: un `gw-reviewer`, 45k tokens. 1 media arreglada (`46eb8f2`: el `if __name__ == "__main__"` de
  `scripts/test_check_changelog.py` quedaba antes de la clase nueva `FileVersions` y sus 8 tests no corrían al lanzar el
  archivo) y 3 leves a `pending.md`.
- Gasto medido (`measure.py --since f1bc3b5`): principal 35 llamadas en Opus, contexto medio 73k, 2,56 M de entrada (97 % de
  caché); arranque fijo 31 %. El mayor arrastre: leer el `CHANGELOG.md`, `plugin.json` y `config.py` del repo del flujo en la
  sesión principal durante la actualización (3k tokens, 98k arrastrados), y el `dryrun.txt` y los diffs de `templates/`
  (~75k más).

## Propuestas

1. **Comprobación de que el `__main__` es lo último de cada `scripts/test_*.py`** (proyecto). Es un fallo mecánico que la
   revisión cazó a mano: un test en `scripts/` que recorra los `test_*.py` con `ast` y falle si hay sentencias después del
   bloque `if __name__ == "__main__"`. Coste: unas 20 líneas. Riesgo: ninguno.
2. **Barrido T39 para la 1.0.6: los leves de los guardias de versión** (proyecto). `scripts/check_changelog.py` es el script
   con más leves abiertos (3) y lo cambió este bloque. T39 los cierra:
   - T4: con HEAD separado, el `pre-push` mira la rama local y no la de destino.
   - T38: `installer/Cargo.lock` no se compara con la rama (con `--locked` en `paquetes.yml`, un lock sin subir rompe el
     tag).
   - T38: `workspace_version` está duplicada con `scripts/check_tag_version.py:20-25`; importarla de ahí.
3. **Leer el repo del flujo con un subagente durante `gw-update`** (para Galivelop-workflow). `AGENTS.md` ya dice que
   otros repos se leen con un subagente, pero la skill `gw-update` lleva a leer en la sesión principal el `CHANGELOG.md`,
   el `dryrun.txt` y los diffs de `templates/`. Propuesta: que `apply.py --dry-run` imprima un resumen (archivos
   nuevos, cambios en archivos editados en el proyecto, entradas del CHANGELOG entre versiones) o que la skill mande esa
   lectura a un subagente. Ahorro: ~170k de arrastre por actualización (~7 % de esta sesión). Riesgo: que el resumen
   oculte un cambio en un archivo editado en el proyecto; contrapeso: `apply.py --check` al final, que ya existe.

## For Galivelop-workflow

- Propuesta 3: `gw-update` con un resumen de la actualización (o la lectura del repo del flujo en un subagente), en vez de
  leer `CHANGELOG.md`, el dry-run y los diffs de `templates/` en la sesión principal.
