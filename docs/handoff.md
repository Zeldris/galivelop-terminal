<!-- galivelop-workflow v0.10.2 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/1.0.10` (desde `main` con la 1.0.9, PR #41 `d481add`) |
| **Fase / tarea** | 1.0.10: T51 fusionada en la rama (revisada, CI de `ef3423b` en verde). Presupuesto de compactaciones: 0 |
| **Último punto estable** | 1.0.9 en `main` (PR #41, `d481add`, fusionado con confirmación de la persona el 2026-12-10 y CI en verde), tag `v1.0.9` y release publicada (AppImage, deb, exe y `SHA256SUMS`; `paquetes.yml` en verde, run 48564577493) |
| **Siguiente paso** | Fases de la 1.0.10 antes de `main`: fase 1 hecha (`origin/main...b34139d`, la regresión de T51 ya está arreglada y quedan 3 leves de fase 1 en `pending.md`), y revisada (`4a3e0e1..b4dcf5b`, sin graves ni medios; 2 leves más en `pending.md`); `gw-opt-tokens` y `retro` hechas (P1 y P2 aplicadas; T52 en la 1.0.11); cierre hecho (marca de revisión); queda la confirmación de la persona para el PR a `main`. Pendiente de la persona: probar el AppImage en WSL (T46), D4-D5, C32 y ver en pantalla T9, T18, T23, T24, el aviso de T47 y el de omitidas de T49; no ha visto ningún Tema en pantalla (2026-12-10) |
| **Check** | 1.0.9: CI del PR #41 en verde (`check` y `windows`) sobre `7fe7d46` |

## Para la próxima publicación

- T8: textos del glosario en el Mod; en pantalla lo mira la persona.
- T9: paleta Galivelop en el Mod; las dos, oscura y clara, las mira la persona.
- T18: Proyecto con el nombre del repo en una sesión abierta en un worktree; en pantalla lo mira la persona.
- T23: Modelos de IA locales en el Panel; con un Ollama real en pantalla lo mira la persona.
- T47: aviso del Instalador antes de sustituir un marketplace de carpeta; en pantalla lo mira la persona.
- T49: aviso de carpetas omitidas en la banda del Mod; en pantalla lo mira la persona.

## Hecho (5 últimas)

1. 2026-12-10 — 1.0.9 en main (PR #41, d481add), tag v1.0.9 y release: T49 (omitidas y fallos del Mod), T50 (se queda Konsole) y retro aplicada (T51 en la 1.0.10)
2. 2026-12-09 — T40 hecha: piezas de P-pjh5mp (image-generator 09f8801) en installer/app/iconos/, comprobadas en deb, AppImage y NSIS (paquetes.yml run 48184577132: iconos, .ico incrustado en el exe, cabecera y lateral del NSIS); P-pjh5mp cerrada
3. 2026-12-08 — 2026-12-08: 1.0.6 en main (PR #37, aeaa1f5), tag v1.0.6; T40 pasa a la 1.0.7 (Q-163), T42 nueva (retro de la 1.0.6)
4. 2026-12-08 — GVSDealer montado (2026-12-08): skills `gvsd-inbox` y `gvsd-send`, suscrito a `galivelop-workflow`, Anuncio de la 1.0.5 (N-a97gmz)
5. 2026-12-08 — 1.0.5 en main (PR #36, 0c0d045), tag v1.0.5 y release: T38 (leves de limpiar.py; check_changelog compara la versión de Cargo.toml y plugin.json con la rama), Q-153 (miniNoPuesto nuevo), flujo v0.10.2, retro (test_main_al_final.py) y GVSDealer activo.

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin validate mod`, `claude plugin test mod`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
