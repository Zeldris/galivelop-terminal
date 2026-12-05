<!-- galivelop-workflow v0.10.1 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/0.3.0` |
| **Fase / tarea** | 0.3 — Saber qué se espera: T10, T21, T11, T22, T12, T19 y T20 fusionados en `version/0.3.0` (T12: PR #22, `9b56afe`, spec `docs/tasks/T12.md`). T19: PR #23, `5dc4e32`. T20: PR #24, `06d0f87`. T23: PR #25, `4227377` (spec `docs/tasks/T23.md`); en pantalla con un Ollama real lo mira la persona. Todas las filas de la 0.3 hechas. Pendiente de la persona: el monograma real (Q-66); ver en pantalla las paletas del Mod (T9) y el Proyecto en un worktree (T18). Pendiente en T13: GNOME Terminal con `dconf` real, Windows Terminal, `claude.cmd` y los paquetes en máquinas reales. Presupuesto de compactaciones: 1 (T23) |
| **Último punto estable** | 0.2.0 en `main` (PR #17, `7f79c6d`) con tag `v0.2.0` y release preliminar (AppImage, deb, exe de Windows y `SHA256SUMS`; `paquetes.yml` en verde) |
| **Siguiente paso** | Cierre de la 0.3: PR #26 fusionado (`e8cef7a`), pero la release de `v0.3.0` falló porque el Instalador y el Mod seguían en 0.2.0. Commit de versión 0.3.0 en `version/0.3.0`; falta marca de revisión, PR a `main`, fusión con el CI en verde, y borrar y recrear el tag `v0.3.0` sobre la nueva fusión (la persona lo confirmó) |
| **Check** | T23: CI en verde en el PR #25 (`cae733d`) |

## Para la próxima publicación

- T8: textos del glosario en el Mod; en pantalla lo mira la persona.
- T9: paleta Galivelop en el Mod; las dos, oscura y clara, las mira la persona.
- T18: Proyecto con el nombre del repo en una sesión abierta en un worktree; en pantalla lo mira la persona.
- T23: Modelos de IA locales en el Panel; con un Ollama real en pantalla lo mira la persona.

## Hecho (5 últimas)

1. 2026-12-05 — Cierre de la 0.3: revisión de fase 1 (T19 revisado en sesión, sin hallazgos) y retro aprobada (P1 a P4; T24 a la 1.0).
2. 2026-12-05 — T23: Modelos de IA locales en la Tabla de trabajo en segundo plano (PR #25 a `version/0.3.0`).
3. 2026-12-05 — T20: check de `Findings:` en los PR a `version/*`.
4. 2026-12-05 — T12: columna FLUJO en el Panel (PR #22 a `version/0.3.0`).
5. 2026-12-04 — 0.2.0 publicada: PR #17 a `main`, tag `v0.2.0` y release con los paquetes.

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin validate mod`, `claude plugin test mod`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
