<!-- galivelop-workflow v0.10.2 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/1.4.0` (desde `origin/main` más los commits de documentación de cierre de la 1.3.1) |
| **Fase / tarea** | 1.4 «Procesos en segundo plano»: T60 hecha, revisada y con sus 4 arreglos fusionados en `version/1.4.0` (`db3a9e8`, `Findings: 4`); 7 leves en `pending.md`. T61 hecha (trozos A, B y C fusionados; C: `c049901`, `Findings: 0`, 8 leves en `pending.md`; B: `91fa44a`, `Findings: 1`, 2 leves). Presupuesto de compactaciones: 1 |
| **Último punto estable** | 1.3.1 en `main` con tag y release `v1.3.1` |
| **Siguiente paso** | T61 cerrada en `version/1.4.0` (CI de `6f9f554` en verde); fase 1 cubierta (solo documentación desde `c049901`) y `gw-opt-tokens` hecho; retro decidida y aplicada (`docs/records/retro-2026-12-16-version-1.4.0.md`); B49-B50 vistas en la Deck con 4 arreglos; revisión en marcha de `bf7119e..HEAD` (solo `mod/`), luego `reviewed.sh`, PR a `main`, tag y release (confirmados por la persona el 2026-12-16); después, `/gw-update` a la v0.11.0 y T82 en la 1.4.1. Pendiente de la persona: ver en pantalla la Vista Procesos (sección de la Sesión, fila del check con paso, tiempo y carpeta) y el pico de un shell; decidir si los procesos van también a la General, al mini y al estado del botón; Windows (T60 y T61 sin lectura). Siguen pendientes de la 1.3.x: G1-G3, G8, T28, AppImage en WSL (T46), D4-D5, C32 y ver T9, T18, T23, T24, T47, T49, T53, T41, T44 y T75 |
| **Check** | T81: `check.sh` en verde. 1.3.0: CI en verde en el PR #54, Windows incluido |

## Para la próxima publicación

- T8: textos del glosario en el Mod; en pantalla lo mira la persona.
- T9: paleta Galivelop en el Mod; las dos, oscura y clara, las mira la persona.
- T18: Proyecto con el nombre del repo en una sesión abierta en un worktree; en pantalla lo mira la persona.
- T23: Modelos de IA locales en el Panel; con un Ollama real en pantalla lo mira la persona.
- T47: aviso del Instalador antes de sustituir un marketplace de carpeta; en pantalla lo mira la persona.
- T49: aviso de carpetas omitidas en la banda del Mod; en pantalla lo mira la persona.
- T53: aviso de carpetas que no contestan y error «No se sabe si el Mod está instalado» en la banda del Mod; en pantalla lo mira la persona.

## Hecho (5 últimas)

1. 2026-12-14 — 1.3.0 en main (PR #54, eb423f3): T58 (Máquina), T59 (Modelos de IA locales), T80 (check_reviewed_pr) y retro aplicada (T81 en la 1.3.1)
2. 2026-12-13 — 1.2.3 en main (PR #51, c8fd430), tag v1.2.3 y release: T77 (leves de panel.test.ts) y retro aplicada (T78 en la 1.2.4)
3. 2026-12-13 — 1.2.1 en main (PR #49, 704b555), tag v1.2.1: T75 (barrido de register.tsx) y retro aplicada (T76 en la 1.2.2)
4. 2026-12-11 — 1.1.0 en main (PR #45, b3dfd4c), tag v1.1.0 y release: T44 (vista Ayuda), T41 (grun status) y retro aplicada (T54 en la 1.1.1)
5. 2026-12-10 — 1.0.12 en main (PR #44, 8a9b6ec), tag v1.0.12 y release: T53 (carpetas sin respuesta a la vista y traducidas) y retro aplicada (P1)

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin validate mod`, `claude plugin test mod`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
