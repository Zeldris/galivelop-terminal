<!-- galivelop-workflow v0.10.2 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/1.0.11` (desde `main` con la 1.0.10, PR #42 `7ec3a53`) |
| **Fase / tarea** | 1.0.11: T52 a medias (WIP): arreglo y tests de `plugin.rs` hechos; 2 tests de `installer/nucleo/tests/ordenes_claude.rs` afirman el comportamiento anterior y quedan en rojo. Presupuesto de compactaciones: 0 |
| **Último punto estable** | 1.0.10 en `main` (PR #42, `7ec3a53`, fusionado con confirmación de la persona el 2026-12-10 y CI en verde), tag `v1.0.10` y release publicada (AppImage, deb, exe y `SHA256SUMS`; `paquetes.yml` en verde, run 48582502755) |
| **Siguiente paso** | T52: ajustar esos 2 tests (`con_muchos_fallos_…` y `una_carpeta_que_no_se_puede_reponer_…`), pasar `check.sh` y `roadmap.py done T52`. Pendiente de la persona: probar el AppImage en WSL (T46), D4-D5, C32 y ver en pantalla T9, T18, T23, T24, el aviso de T47 y el de omitidas de T49; no ha visto ningún Tema en pantalla (2026-12-10) |
| **Check** | T52 (WIP) en rojo en local: 2 tests de `ordenes_claude.rs`; clippy y los 105 tests de la librería en verde. 1.0.10: CI del PR #42 en verde |

## Para la próxima publicación

- T8: textos del glosario en el Mod; en pantalla lo mira la persona.
- T9: paleta Galivelop en el Mod; las dos, oscura y clara, las mira la persona.
- T18: Proyecto con el nombre del repo en una sesión abierta en un worktree; en pantalla lo mira la persona.
- T23: Modelos de IA locales en el Panel; con un Ollama real en pantalla lo mira la persona.
- T47: aviso del Instalador antes de sustituir un marketplace de carpeta; en pantalla lo mira la persona.
- T49: aviso de carpetas omitidas en la banda del Mod; en pantalla lo mira la persona.

## Hecho (5 últimas)

1. 2026-12-10 — 1.0.10 en main (PR #42, 7ec3a53), tag v1.0.10 y release: T51 (barrido de plugin.rs y su regresión arreglada) y retro aplicada (T52 en la 1.0.11)
2. 2026-12-10 — 1.0.9 en main (PR #41, d481add), tag v1.0.9 y release: T49 (omitidas y fallos del Mod), T50 (se queda Konsole) y retro aplicada (T51 en la 1.0.10)
3. 2026-12-09 — T40 hecha: piezas de P-pjh5mp (image-generator 09f8801) en installer/app/iconos/, comprobadas en deb, AppImage y NSIS (paquetes.yml run 48184577132: iconos, .ico incrustado en el exe, cabecera y lateral del NSIS); P-pjh5mp cerrada
4. 2026-12-08 — 2026-12-08: 1.0.6 en main (PR #37, aeaa1f5), tag v1.0.6; T40 pasa a la 1.0.7 (Q-163), T42 nueva (retro de la 1.0.6)
5. 2026-12-08 — GVSDealer montado (2026-12-08): skills `gvsd-inbox` y `gvsd-send`, suscrito a `galivelop-workflow`, Anuncio de la 1.0.5 (N-a97gmz)

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin validate mod`, `claude plugin test mod`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
