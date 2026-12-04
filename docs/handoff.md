<!-- galivelop-workflow v0.10.1 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `agent/T11-espera` (desde `version/0.3.0` en `130ac74`; `version/0.3.0` creada desde `main` en `7f79c6d`) |
| **Fase / tarea** | 0.3 — Saber qué se espera: T10 fusionado en `version/0.3.0` (PR #18, `b6fc9d0`) y T21 fusionado (PR #19, `2d2e502`; spec `docs/tasks/T21.md`, Q-91…Q-95 «a»; la persona lo vio en pantalla en WezTerm el 2026-12-04 y pidió fusionar el #19); T11 implementado en `agent/T11-espera` (spec `docs/tasks/T11.md`, Q-96…Q-100 «a»; `6bfcd3d`, copiado a `~/.claude/mods/gvterm`), la persona lo vio en pantalla el 2026-12-04 («se ve todo bien»); en revisión de código antes del PR a `version/0.3.0`; T12, T19 y T20 sin empezar. Pendiente de la persona: el monograma real (Q-66; el icono «GVT» es provisional); ver en pantalla las paletas del Mod (T9) y el Proyecto en un worktree (T18). Pendiente en T13: GNOME Terminal con `dconf` real, Windows Terminal en Windows, `claude.cmd` y los paquetes de las releases en máquinas reales. Presupuesto de compactaciones: 1 (T11) |
| **Último punto estable** | 0.2.0 en `main` (PR #17, `7f79c6d`) con tag `v0.2.0` y release preliminar (AppImage, deb, exe de Windows y `SHA256SUMS`; `paquetes.yml` en verde) |
| **Siguiente paso** | T11: arreglos de la revisión en curso (2 medios y 2 leves, con un gw-worker; los otros leves en `docs/records/pending.md`), commit con `Findings: 4` y PR de `agent/T11-espera` a `version/0.3.0`. T22 nuevo (Related: T21): la persona no ve diferencia entre `/gvterm full` y `/gvterm mini`; causas probables: `full` solo es ventana entera con la disposición fullscreen, y el mini queda tapado por el Panel abierto. Q-101 «a» (argumentHint y `/gvterm-full`, `/gvterm-mini`); Q-102 «a»; la persona lo vio bien en pantalla; en tmux (pantalla normal) `full` abre donde `/gvterm` y dice «a ventana entera», que es lo que arregla Q-102 «a» |
| **Check** | local en `6bfcd3d`: `claude plugin test mod` 78 pass, validate mod y ., unittest OK, ci-local y changelog OK; CI verde en `db04a63` |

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
