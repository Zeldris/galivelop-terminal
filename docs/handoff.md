<!-- galivelop-workflow v0.10.1 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `agent/T15-temperaturas` (PR a `version/0.1.0`); T6 sigue en `agent/T6-nucleo-instalador` |
| **Fase / tarea** | T15 hecha (coretemp y radeon en la temperatura de la Máquina). T6: diseño cerrado (Q-51 a Q-57), sin código |
| **Último punto estable** | 0.0.0 en `main` (PR #5, 7dfa275) con tag `v0.0.0` subido |
| **Siguiente paso** | PR de T15 a `version/0.1.0`; luego volver a `agent/T6-nucleo-instalador`: comprobar el contenedor `gvterm-dev` y escribir `docs/tasks/T6.md`. Q-50: se confirma en T13 |
| **Check** | `check` de `.claude/gw.json` (6 órdenes): verde |

## Para la próxima publicación

- T1: instalación del workflow, fusionada en `main`.
- T2: DDD del repo: glosario, ADR 0001-0005 y `docs/roadmap.md` (de la 0.0 a la 1.0, MVP), en `agent/T2-ddd`.
- T3: `docs/marca.md`, la marca de Galivelop Terminal; 0.0.0 queda completa (`CHANGELOG.md`).
- T4: repo partido en `mod/`, `installer/` y `themes/`, y check del `CHANGELOG.md`.
- T5: Temas de terminal en `themes/`, oscuro y claro, para los 6 emuladores.
- T15: temperatura de la Máquina también con `coretemp` y `radeon`.

## Hecho (5 últimas)

1. 2026-12-04 — T5: generador y Temas de terminal en `themes/`, con tests.
2. 2026-12-04 — T4: repo partido y check del `CHANGELOG.md`, PR #6 a `version/0.1.0`.
3. 2026-12-04 — 0.0.0 en `main` (PR #4 y #5) y tag `v0.0.0`.
4. 2026-12-03 — T3: marca en `docs/marca.md`, PR #3 a `version/0.0.0`.
5. 2026-12-03 — T2: DDD del repo (glosario, ADR 0001-0005, roadmap).

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin validate mod`, `claude plugin test mod`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
