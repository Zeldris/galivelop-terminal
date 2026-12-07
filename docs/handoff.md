<!-- galivelop-workflow v0.10.1 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/1.0.4` (desde `main` con la 1.0.3, `f17bff5`) |
| **Fase / tarea** | 1.0.4 — T36 hecha (`5a73fa0`, `d876535`). T37 hecha: barrido de `scripts/limpiar.py` (`9f8b0eb`, los 6 puntos con la recomendación que aceptó la persona) y revisión de bloque con 2 medios arreglados (`7489ae9`, `Findings: 2`; 6 leves a `pending.md`). Roadmap 1.0.4 sin filas abiertas; Q-66 (monograma) y `miniNoPuesto` (es/en) salen a la 1.0.5 (la persona, 2026-12-07). Fase 1 antes de `main` hecha: el código ya pasó revisiones de bloque (T36 en `d876535`, T37 en `7489ae9`; el arreglo revisado en la sesión). `CHANGELOG.md` con `## 1.0.4`. Pendiente de la persona: D4-D5 (Windows, Ubuntu), C32 (doble clic desde el escritorio) y ver en pantalla T9, T18, T23 y T24 |
| **Último punto estable** | 1.0.3 en `main` (PR #33, `f17bff5`, fusionado con confirmación de la persona el 2026-12-07 y CI en verde en `afff81f`), tag `v1.0.3` y release publicada (AppImage, deb, exe y `SHA256SUMS`) |
| **Siguiente paso** | PR #34 fusionado en `main` (`c67ee72`, con confirmación de la persona el 2026-12-08), pero el tag `v1.0.4` falló en `paquetes.yml`: la versión seguía en 1.0.3 en `installer/Cargo.toml` y `mod/.claude-plugin/plugin.json`. Tag borrado, sin release. Este commit sube la versión; falta `reviewed.sh`, PR a `main` (confirmación de la persona), fusionar con CI en verde, y de nuevo el tag `v1.0.4` |
| **Check** | T37: CI en verde en `9f8b0eb`; 111 tests de `scripts/` en verde en local en `7489ae9`; unidad validada con `systemd-analyze verify`. T36: CI en verde en `d876535`. T34: CI en verde en `893346e` (`check.yml` y `windows.yml`); `installer/target` tras un test limpio, de 5,6G a 1,9G. T26: `cargo test -p gvterm` en verde en local. T25 (paso 5): check completo en local en la fusión 4b9cd58; revisión con 1 medio arreglado; código de Windows sin compilar en local. T25 (paso 4): check completo en local en la fusión 774e086; revisión por trozos con 3 medios arreglados y leves en pendientes. T25 (paso 3): check completo en local; tests de marca, tipografías y dibujo vistos en rojo. T25 (paso 2): en 8daa192 `check.yml` y `windows.yml` en verde. T14: CI en verde en el PR #29 |

## Para la próxima publicación

- T8: textos del glosario en el Mod; en pantalla lo mira la persona.
- T9: paleta Galivelop en el Mod; las dos, oscura y clara, las mira la persona.
- T18: Proyecto con el nombre del repo en una sesión abierta en un worktree; en pantalla lo mira la persona.
- T23: Modelos de IA locales en el Panel; con un Ollama real en pantalla lo mira la persona.

## Hecho (5 últimas)

1. 2026-12-07 — 1.0.3 en main (PR #33, f17bff5), tag v1.0.3 y release: T33, T34 (limpieza del disco) y T35 (H14, `~/.local/bin` en el `PATH`).
2. 2026-12-07 — 1.0.2 en main (PR #32, 4dc3e17), tag v1.0.2 y release: T32, barrido de los leves de register.tsx.
3. 2026-12-07 — T32 (1.0.2): barrido de los leves de register.tsx en tres bloques — a, c, d, h (7f3d17f): temperatura máxima por tipo, id de rama por soloId, primer id del ámbito, compactaciones a 0 en session.end con reason clear; e, f, g (70eb376): el Panel no se reabre tras /gvterm mini, mini fiel a ui.close con aviso miniNoPuesto, panelSinLleno con «Claude Code's»; b, i, j (a6834b3): scripts/test_paletas_marca.py ata las paletas a marca.md, finSustitucion salta heredoc dentro de «"$(…)"» en trocear, elegirLinea acorta con «…» bajo 31 columnas.
4. 2026-12-05 — T25 paso 4: pantalla del Instalador en Freya (textos, banda del Mod, fichas de Temas y disposición), 774e086.
5. 2026-12-05 — T25: diseño del Instalador en Freya (Q-131 a Q-136, ADR 0006 y ficha).

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin validate mod`, `claude plugin test mod`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
