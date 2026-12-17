<!-- galivelop-workflow v0.11.0 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/1.4.2` (sale de `version/1.4.1`, ya fusionada) |
| **Fase / tarea** | T83 hecha en `version/1.4.2` (a950498 y subida de versión); revisión hecha (SHIP, 0 hallazgos; `origin/main...b99b56a`); retro de la 1.4.2 decidida y aplicada (P1-P3; P4 aplazada, `docs/records/retro-2026-12-17-version-1.4.2.md`); faltan `reviewed.sh` y el PR a `main`. Compaction budget: 1 |
| **Último punto estable** | T83 en `version/1.4.2`, check local en verde (mod 348, scripts 175); 1.4.1 en `main` (PR #57, `d69fbe6`) |
| **Siguiente paso** | `reviewed.sh`, `git push` y el PR a `main` con la skill `pr` (fusiona la persona o con su confirmación y el CI en verde); luego tag v1.4.2, release y quitar de la bitácora lo publicado. Desde ahora `branchCheck` es `related`. Sin ver en pantalla: el aviso de fin con el pico y `cargo` en distrobox (B49), y el tope de una medida de carpeta por minuto (B50). Pendiente de la persona: decidir si los procesos van también a la General, al mini y al estado del botón; Windows (T60 y T61 sin lectura). Siguen pendientes de la 1.3.x: G1-G3, G8, T28, AppImage en WSL (T46), D4-D5, C32 y ver T9, T18, T23, T24, T47, T49, T53, T41, T44 y T75 |
| **Check** | 1.4.1: CI en verde en el PR #57, Windows incluido, y paquetes de `v1.4.1` en verde |

## Para la próxima publicación

- T8: textos del glosario en el Mod; en pantalla lo mira la persona.
- T9: paleta Galivelop en el Mod; las dos, oscura y clara, las mira la persona.
- T18: Proyecto con el nombre del repo en una sesión abierta en un worktree; en pantalla lo mira la persona.
- T23: Modelos de IA locales en el Panel; con un Ollama real en pantalla lo mira la persona.
- T47: aviso del Instalador antes de sustituir un marketplace de carpeta; en pantalla lo mira la persona.
- T49: aviso de carpetas omitidas en la banda del Mod; en pantalla lo mira la persona.
- T53: aviso de carpetas que no contestan y error «No se sabe si el Mod está instalado» en la banda del Mod; en pantalla lo mira la persona.

## Hecho (5 últimas)

1. 2026-12-16 — 1.4.1 en main (PR #57, d69fbe6), tag v1.4.1 y release: T82 (barrido de los procesos), flujo v0.11.0 y retro aplicada (T83 en la 1.4.2)
2. 2026-12-16 — 1.4.0 en main (PR #56, 48404e1), tag v1.4.0 y release: T60 y T61 (procesos en segundo plano) y retro aplicada (T82 en la 1.4.1)
3. 2026-12-14 — 1.3.0 en main (PR #54, eb423f3): T58 (Máquina), T59 (Modelos de IA locales), T80 (check_reviewed_pr) y retro aplicada (T81 en la 1.3.1)
4. 2026-12-13 — 1.2.3 en main (PR #51, c8fd430), tag v1.2.3 y release: T77 (leves de panel.test.ts) y retro aplicada (T78 en la 1.2.4)
5. 2026-12-13 — 1.2.1 en main (PR #49, 704b555), tag v1.2.1: T75 (barrido de register.tsx) y retro aplicada (T76 en la 1.2.2)

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin validate mod`, `claude plugin test mod`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
