<!-- galivelop-workflow v0.10.2 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/1.2.2`, abierta desde `origin/main` (2026-12-13) |
| **Fase / tarea** | 1.2.2: T76 hecha (tests nuevos en `mod/hooks/panel.test.ts`), revisión de código hecha. Worktrees bloqueados `agent-a316daee23bd66937` y `agent-ac1d6b420d59b7e7e` (ramas ya fusionadas) |
| **Último punto estable** | 1.2.1 en `main` (PR #49, `704b555`), tag `v1.2.1` y release publicada (AppImage, deb, exe y `SHA256SUMS`; `Paquetes` en verde) |
| **Siguiente paso** | fase 1 hecha (1 medio arreglado, 3 leves a `pending.md`); fase 2 hecha: `gw-opt-tokens` sin propuestas; retro `docs/records/retro-2026-12-13-version-1.2.2.md` presentada, **esperando la decisión de la persona** (Q-207 a Q-210 en `docs/questions.md`); con ella se aplica lo aprobado, se escribe su línea `**Estado:**` y se pasa a la fase 3 (`reviewed.sh`) y el PR de la 1.2.2. Pendiente de la persona: ver T28 en pantalla, AppImage en WSL (T46), D4-D5, C32 y ver en pantalla T9, T18, T23, T24, T47, T49, T53, las filas de grun de T41, la vista «Ayuda» de T44 y los botones de Sesión y Máquina de T75 |
| **Check** | 1.2.2: local en verde en `69e1474` (`claude plugin test mod`: 248 pass); fase 1 arreglada en el commit con `Findings: 1` |

## Para la próxima publicación

- T8: textos del glosario en el Mod; en pantalla lo mira la persona.
- T9: paleta Galivelop en el Mod; las dos, oscura y clara, las mira la persona.
- T18: Proyecto con el nombre del repo en una sesión abierta en un worktree; en pantalla lo mira la persona.
- T23: Modelos de IA locales en el Panel; con un Ollama real en pantalla lo mira la persona.
- T47: aviso del Instalador antes de sustituir un marketplace de carpeta; en pantalla lo mira la persona.
- T49: aviso de carpetas omitidas en la banda del Mod; en pantalla lo mira la persona.
- T53: aviso de carpetas que no contestan y error «No se sabe si el Mod está instalado» en la banda del Mod; en pantalla lo mira la persona.

## Hecho (5 últimas)

1. 2026-12-13 — 1.2.1 en main (PR #49, 704b555), tag v1.2.1: T75 (barrido de register.tsx) y retro aplicada (T76 en la 1.2.2)
2. 2026-12-11 — 1.1.0 en main (PR #45, b3dfd4c), tag v1.1.0 y release: T44 (vista Ayuda), T41 (grun status) y retro aplicada (T54 en la 1.1.1)
3. 2026-12-10 — 1.0.12 en main (PR #44, 8a9b6ec), tag v1.0.12 y release: T53 (carpetas sin respuesta a la vista y traducidas) y retro aplicada (P1)
4. 2026-12-10 — 1.0.11 en main (PR #43, 986f61b), tag v1.0.11 y release: T52 (errores del Mod) y retro aplicada (T53 en la 1.0.12)
5. 2026-12-10 — T52: errores del Mod en `plugin.rs` (primero el `install` en `user`, luego las carpetas que no contestan, y se nombran todas las afectadas)

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin validate mod`, `claude plugin test mod`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
