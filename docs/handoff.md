<!-- galivelop-workflow v0.10.1 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/1.0.3` (desde `main` con la 1.0.2, `4dc3e17`) |
| **Fase / tarea** | 1.0.3 — T34 hecha (limpieza del disco; temporizador `gvterm-limpiar.timer` instalado en la Deck el 2026-12-07); T33 hecha (10 leves de T10 y T24 en `register.tsx`, con sus tests). Monograma (Q-66) y redacción de `miniNoPuesto` (es/en) pasan a la 1.0.4 (persona, 2026-12-07). Pendiente de la persona: ver en pantalla T9, T18, T23 y T24 (mod ya copiado en `~/.claude/mods/gvterm`) |
| **Último punto estable** | 1.0.2 en `main` (PR #32, `4dc3e17`, fusionado con confirmación de la persona el 2026-12-07 y CI en verde en `ee5a36b`), tag `v1.0.2` y release publicada (AppImage, deb, exe y `SHA256SUMS`) |
| **Siguiente paso** | 2026-12-07: la persona sigue las recomendaciones: una tanda de pruebas con el AppImage de la 1.0.3 (run 47894478770 de `paquetes.yml`) que junta T9, T18, T23, T24 y las de la 1.0.1 de abajo; luego `gw-opt-tokens`, retro presentada, `reviewed.sh` y PR a `main`. Antes: revisión de bloque de T33 hecha (diff `4c06cd6..f39f284`): 1 medio (durables en `otherOneShots`) y 5 leves arreglados con tests (`Findings: 6`); 1 leve y 1 observación a pendientes. Ahora: pruebas de la persona y cerrar la 1.0.3. Revisión de bloque de T34 hecha: 1 medio y 1 guarda arreglados en `a7c014f` (`Findings: 2`), 5 leves en pendientes. Pruebas de la persona con el AppImage de la 1.0.1 (B16, C3, C7-C10, C15, C16, C24-C27, H13); H7 en Konsole; D4-D5 en Windows o Ubuntu. Al acabar pruebas, cerrar ventanas y `tmux` |
| **Check** | T34: CI en verde en `893346e` (`check.yml` y `windows.yml`); `installer/target` tras un test limpio, de 5,6G a 1,9G. T26: `cargo test -p gvterm` en verde en local. T25 (paso 5): check completo en local en la fusión 4b9cd58; revisión con 1 medio arreglado; código de Windows sin compilar en local. T25 (paso 4): check completo en local en la fusión 774e086; revisión por trozos con 3 medios arreglados y leves en pendientes. T25 (paso 3): check completo en local; tests de marca, tipografías y dibujo vistos en rojo. T25 (paso 2): en 8daa192 `check.yml` y `windows.yml` en verde. T14: CI en verde en el PR #29 |

## Para la próxima publicación

- T8: textos del glosario en el Mod; en pantalla lo mira la persona.
- T9: paleta Galivelop en el Mod; las dos, oscura y clara, las mira la persona.
- T18: Proyecto con el nombre del repo en una sesión abierta en un worktree; en pantalla lo mira la persona.
- T23: Modelos de IA locales en el Panel; con un Ollama real en pantalla lo mira la persona.

## Hecho (5 últimas)

1. 2026-12-07 — 1.0.2 en main (PR #32, 4dc3e17), tag v1.0.2 y release: T32, barrido de los leves de register.tsx.
2. 2026-12-07 — T32 (1.0.2): barrido de los leves de register.tsx en tres bloques — a, c, d, h (7f3d17f): temperatura máxima por tipo, id de rama por soloId, primer id del ámbito, compactaciones a 0 en session.end con reason clear; e, f, g (70eb376): el Panel no se reabre tras /gvterm mini, mini fiel a ui.close con aviso miniNoPuesto, panelSinLleno con «Claude Code's»; b, i, j (a6834b3): scripts/test_paletas_marca.py ata las paletas a marca.md, finSustitucion salta heredoc dentro de «"$(…)"» en trocear, elegirLinea acorta con «…» bajo 31 columnas.
3. 2026-12-05 — T25 paso 4: pantalla del Instalador en Freya (textos, banda del Mod, fichas de Temas y disposición), 774e086.
4. 2026-12-05 — T25: diseño del Instalador en Freya (Q-131 a Q-136, ADR 0006 y ficha).
5. 2026-12-05 — T24: barrido de `usoIA`, `hostOllama` y el sondeo de modelos de IA; 3 arreglos de su revisión.

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin validate mod`, `claude plugin test mod`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
