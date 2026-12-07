<!-- galivelop-workflow v0.10.1 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/1.0.2` (desde `main` con la 1.0.1, `fe4dc9e`) |
| **Fase / tarea** | 1.0.2 — T32, barrido de los leves de `mod/hooks/register.tsx` (Q-143: todos, a-j). Los tres bloques hechos y revisados en sesión (`7f3d17f`, `70eb376`, `a6834b3`); revisión de fase 1 hecha y sus arreglos en `585f2c9`. Fases 2 (gw-opt-tokens y retro aplicada) y 3 hechas: la fase 2 trajo 15 líneas de configuración (trivial), revisadas en sesión sin hallazgos. Texto nuevo `miniNoPuesto` (es/en) para que la persona revise la redacción. Pendiente de la persona: monograma (Q-66) y ver en pantalla T9, T18, T23 y T24 |
| **Último punto estable** | 1.0.1 en `main` (`fe4dc9e`), tag `v1.0.1` y release publicada |
| **Siguiente paso** | PR #32 (`version/1.0.2` a `main`, marca de revisión en `9c01908`, CI en verde en `fa8187c`): esperar el CI en verde y fusionar con confirmación de la persona; luego tag `v1.0.2` y release. Después, 1.0.3: T34 (limpieza del disco, Q-149 a Q-151; `installer/target` ya borrado a mano el 2026-12-07) y T33. Pruebas de la persona con el AppImage de la 1.0.1 (B16, C3, C7-C10, C15, C16, C24-C27, H13); H7 en Konsole; D4-D5 en Windows o Ubuntu. Al acabar pruebas, cerrar ventanas y `tmux` |
| **Check** | T26: `cargo test -p gvterm` en verde en local. T25 (paso 5): check completo en local en la fusión 4b9cd58; revisión con 1 medio arreglado; código de Windows sin compilar en local. T25 (paso 4): check completo en local en la fusión 774e086; revisión por trozos con 3 medios arreglados y leves en pendientes. T25 (paso 3): check completo en local; tests de marca, tipografías y dibujo vistos en rojo. T25 (paso 2): en 8daa192 `check.yml` y `windows.yml` en verde. T14: CI en verde en el PR #29 |

## Para la próxima publicación

- T8: textos del glosario en el Mod; en pantalla lo mira la persona.
- T9: paleta Galivelop en el Mod; las dos, oscura y clara, las mira la persona.
- T18: Proyecto con el nombre del repo en una sesión abierta en un worktree; en pantalla lo mira la persona.
- T23: Modelos de IA locales en el Panel; con un Ollama real en pantalla lo mira la persona.

## Hecho (5 últimas)

1. 2026-12-07 — T32 (1.0.2): barrido de los leves de register.tsx en tres bloques — a, c, d, h (7f3d17f): temperatura máxima por tipo, id de rama por soloId, primer id del ámbito, compactaciones a 0 en session.end con reason clear; e, f, g (70eb376): el Panel no se reabre tras /gvterm mini, mini fiel a ui.close con aviso miniNoPuesto, panelSinLleno con «Claude Code's»; b, i, j (a6834b3): scripts/test_paletas_marca.py ata las paletas a marca.md, finSustitucion salta heredoc dentro de «"$(…)"» en trocear, elegirLinea acorta con «…» bajo 31 columnas.
2. 2026-12-05 — T25 paso 4: pantalla del Instalador en Freya (textos, banda del Mod, fichas de Temas y disposición), 774e086.
3. 2026-12-05 — T25: diseño del Instalador en Freya (Q-131 a Q-136, ADR 0006 y ficha).
4. 2026-12-05 — T24: barrido de `usoIA`, `hostOllama` y el sondeo de modelos de IA; 3 arreglos de su revisión.
5. 2026-12-05 — 0.3.0 en main (PR #26 y #27, 2532479), tag v0.3.0 y release preliminar; la primera release falló por la versión del Instalador sin subir.

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin validate mod`, `claude plugin test mod`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
