<!-- galivelop-workflow v0.10.2 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/1.0.6` (desde `main` con la 1.0.5, `0c0d045`) |
| **Fase / tarea** | 1.0.6 — Arreglos de la 1.0.5: T39 (barrido de `scripts/check_changelog.py`, Q-157) sin empezar. Pendiente de la persona: D4-D5 (Windows, Ubuntu), C32 (doble clic desde el escritorio) y ver en pantalla T9, T18, T23 y T24. GVSDealer montado: skills `gvsd-inbox` y `gvsd-send`, suscrito a `galivelop-workflow`, Anuncio de la 1.0.5 (N-a97gmz) y Petición P-h0qgvs al flujo (ver `pending.md`). T40 (recursos de marca del Instalador: sección en `docs/marca.md` y Petición `activo` a galivelop-image-generator con gvsd; sin fila en el roadmap aún): sección «Recursos» escrita en `docs/marca.md` (Q-159 a Q-161 respondidas); la Petición, redactada y esperando el visto bueno de la persona para enviarla |
| **Último punto estable** | 1.0.5 en `main` (PR #36, `0c0d045`, fusionado con confirmación de la persona el 2026-12-08 y CI en verde), tag `v1.0.5` y release publicada (AppImage, deb, exe y `SHA256SUMS`) |
| **Siguiente paso** | T40: con el visto bueno de la persona, `gvsd send image-generator --type activo` con las 6 piezas de «Recursos» de `docs/marca.md`, y su id en `pending.md`. Luego T39: barrido de `scripts/check_changelog.py` (`python3 .claude/gw/scripts/roadmap.py show T39`); antes, entrada `## 1.0.6` en curso en el CHANGELOG y versión 1.0.6 en `installer/Cargo.toml`, `Cargo.lock` y `mod/.claude-plugin/plugin.json`, que exige `check_changelog.py` en esta rama |
| **Check** | 1.0.5: CI en verde en el PR #36 (`95895c3`) y en `main` (`0c0d045`); `paquetes.yml` del tag `v1.0.5` en verde |

## Para la próxima publicación

- T8: textos del glosario en el Mod; en pantalla lo mira la persona.
- T9: paleta Galivelop en el Mod; las dos, oscura y clara, las mira la persona.
- T18: Proyecto con el nombre del repo en una sesión abierta en un worktree; en pantalla lo mira la persona.
- T23: Modelos de IA locales en el Panel; con un Ollama real en pantalla lo mira la persona.

## Hecho (5 últimas)

1. 2026-12-08 — 1.0.5 en main (PR #36, 0c0d045), tag v1.0.5 y release: T38 (leves de limpiar.py; check_changelog compara la versión de Cargo.toml y plugin.json con la rama), Q-153 (miniNoPuesto nuevo), flujo v0.10.2, retro (test_main_al_final.py) y GVSDealer activo.
2. 2026-12-08 — 1.0.4 en main (PR #34 c67ee72 y #35 f1bc3b5), tag v1.0.4 y release: T36 (Mod puesto a mano), T37 (barrido de limpiar.py) y R1 de la retro (check_changelog en ramas de arreglos).
3. 2026-12-07 — 1.0.3 en main (PR #33, f17bff5), tag v1.0.3 y release: T33, T34 (limpieza del disco) y T35 (H14, `~/.local/bin` en el `PATH`).
4. 2026-12-07 — 1.0.2 en main (PR #32, 4dc3e17), tag v1.0.2 y release: T32, barrido de los leves de register.tsx.
5. 2026-12-07 — T32 (1.0.2): barrido de los leves de register.tsx en tres bloques — a, c, d, h (7f3d17f): temperatura máxima por tipo, id de rama por soloId, primer id del ámbito, compactaciones a 0 en session.end con reason clear; e, f, g (70eb376): el Panel no se reabre tras /gvterm mini, mini fiel a ui.close con aviso miniNoPuesto, panelSinLleno con «Claude Code's»; b, i, j (a6834b3): scripts/test_paletas_marca.py ata las paletas a marca.md, finSustitucion salta heredoc dentro de «"$(…)"» en trocear, elegirLinea acorta con «…» bajo 31 columnas.

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin validate mod`, `claude plugin test mod`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
