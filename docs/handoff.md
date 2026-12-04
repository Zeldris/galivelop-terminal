<!-- galivelop-workflow v0.10.1 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `agent/T11-espera` (desde `version/0.3.0` en `130ac74`; `version/0.3.0` creada desde `main` en `7f79c6d`) |
| **Fase / tarea** | 0.3 — Saber qué se espera: T10 (PR #18) y T21 (PR #19) fusionados en `version/0.3.0`. T11 hecho en `agent/T11-espera` (spec `docs/tasks/T11.md`, Q-96…Q-100 «a», visto en pantalla el 2026-12-04, revisión con `Findings: 4` en `bf707e2`), en PR a `version/0.3.0`. T22 nuevo (`/gvterm` descubrible y honesto, Q-101 y Q-102 «a»). T12, T19 y T20 sin empezar. Pendiente de la persona: el monograma real (Q-66); ver en pantalla las paletas del Mod (T9) y el Proyecto en un worktree (T18). Pendiente en T13: GNOME Terminal con `dconf` real, Windows Terminal, `claude.cmd` y los paquetes en máquinas reales. Presupuesto de compactaciones: 1 (T11) |
| **Último punto estable** | 0.2.0 en `main` (PR #17, `7f79c6d`) con tag `v0.2.0` y release preliminar (AppImage, deb, exe de Windows y `SHA256SUMS`; `paquetes.yml` en verde) |
| **Siguiente paso** | Fusionar el PR de T11 a `version/0.3.0` con el CI en verde (la persona lo pide). Luego T22: rama `agent/T22-…` desde `version/0.3.0`; `argumentHint` `[full|mini]`, `/gvterm-full` y `/gvterm-mini` (Q-101); fuera de la disposición fullscreen (`presentation.isFullscreen`), `full` lo dice; el mini y el Panel nunca a la vez (Q-102). En tmux se vio que `full` abre donde `/gvterm` |
| **Check** | local en `bf707e2`: `claude plugin test mod` 81 pass, validate mod y ., unittest OK; CI verde en `cafa50f` |

## Para la próxima publicación

- T8: textos del glosario en el Mod; en pantalla lo mira la persona.
- T9: paleta Galivelop en el Mod; las dos, oscura y clara, las mira la persona.
- T18: Proyecto con el nombre del repo en una sesión abierta en un worktree; en pantalla lo mira la persona.

## Hecho (5 últimas)

1. 2026-12-04 — 0.2.0 publicada: PR #17 a `main`, tag `v0.2.0` y release con los paquetes.
2. 2026-12-04 — T18: el Proyecto del Mod sale del repo principal también en un worktree (PR #16 a `version/0.2.0`).
3. 2026-12-04 — T17: barrido de `medir-pantalla.py` y humo con Playwright en el CI (PR #15 a `version/0.2.0`).
4. 2026-12-04 — T16: barrido del test de marca del Instalador (PR #14 a `version/0.2.0`).
5. 2026-12-04 — T9: paleta Galivelop en el Mod, oscura o clara según el tema (PR #13 a `version/0.2.0`).

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin validate mod`, `claude plugin test mod`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
