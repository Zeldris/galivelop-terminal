<!-- galivelop-workflow v0.10.1 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/1.0.5` (desde `main` con la 1.0.4, `f1bc3b5`) |
| **Fase / tarea** | 1.0.5 — T38 hecha (leves de `scripts/limpiar.py`; `check_changelog.py` compara la versión de `installer/Cargo.toml` y `mod/.claude-plugin/plugin.json` con la rama; versión en 1.0.5); Q-152: la 1.0.5 sale con el monograma provisional; Q-153: texto nuevo de `miniNoPuesto` (es/en) aplicado. Pendiente de la persona: D4-D5 (Windows, Ubuntu), C32 (doble clic desde el escritorio) y ver en pantalla T9, T18, T23 y T24 |
| **Último punto estable** | 1.0.4 en `main` (PR #34, `c67ee72`, y PR #35 con la versión, `f1bc3b5`, fusionados con confirmación de la persona el 2026-12-08 y CI en verde), tag `v1.0.4` y release publicada (AppImage, deb, exe y `SHA256SUMS`). El primer tag `v1.0.4` falló porque la versión seguía en 1.0.3 y se borró sin publicar nada |
| **Siguiente paso** | Actualización del flujo 0.10.1 → 0.10.2 (`/gw-update`, plan hecho con el clon de `v0.10.2` en el scratchpad porque `../Galivelop-workflow` tiene su ledger sin commit): esperando Q-154 (rama) y Q-155 (aprobar `apply.py --update`, línea de `branchCheck` en `AGENTS.md`, `core.hooksPath`, `.gitignore`). Después, las tres fases antes de `main` para la 1.0.5 (revisión del diff contra `origin/main`, `gw-opt-tokens` y retro presentadas a la persona, `reviewed.sh`) |
| **Check** | T38: `unittest discover -s scripts` (123 OK), `cargo metadata --locked` OK, `check_changelog.py` y `claude plugin validate .` en verde en local. 1.0.4: CI en verde en los PR #34 y #35 |

## Para la próxima publicación

- T8: textos del glosario en el Mod; en pantalla lo mira la persona.
- T9: paleta Galivelop en el Mod; las dos, oscura y clara, las mira la persona.
- T18: Proyecto con el nombre del repo en una sesión abierta en un worktree; en pantalla lo mira la persona.
- T23: Modelos de IA locales en el Panel; con un Ollama real en pantalla lo mira la persona.

## Hecho (5 últimas)

1. 2026-12-08 — 1.0.4 en main (PR #34 c67ee72 y #35 f1bc3b5), tag v1.0.4 y release: T36 (Mod puesto a mano), T37 (barrido de limpiar.py) y R1 de la retro (check_changelog en ramas de arreglos).
2. 2026-12-07 — 1.0.3 en main (PR #33, f17bff5), tag v1.0.3 y release: T33, T34 (limpieza del disco) y T35 (H14, `~/.local/bin` en el `PATH`).
3. 2026-12-07 — 1.0.2 en main (PR #32, 4dc3e17), tag v1.0.2 y release: T32, barrido de los leves de register.tsx.
4. 2026-12-07 — T32 (1.0.2): barrido de los leves de register.tsx en tres bloques — a, c, d, h (7f3d17f): temperatura máxima por tipo, id de rama por soloId, primer id del ámbito, compactaciones a 0 en session.end con reason clear; e, f, g (70eb376): el Panel no se reabre tras /gvterm mini, mini fiel a ui.close con aviso miniNoPuesto, panelSinLleno con «Claude Code's»; b, i, j (a6834b3): scripts/test_paletas_marca.py ata las paletas a marca.md, finSustitucion salta heredoc dentro de «"$(…)"» en trocear, elegirLinea acorta con «…» bajo 31 columnas.
5. 2026-12-05 — T25 paso 4: pantalla del Instalador en Freya (textos, banda del Mod, fichas de Temas y disposición), 774e086.

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin validate mod`, `claude plugin test mod`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
