<!-- galivelop-workflow v0.10.1 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `agent/T21-diseno-panel`, desde `version/0.3.0` en `34ecfe9` (esta sesión); `version/0.3.0` se creó desde `main` en `7f79c6d` |
| **Fase / tarea** | 0.3 — Saber qué se espera: T10 fusionado en `version/0.3.0` (PR #18, `b6fc9d0`) (Q-84…Q-90 respondidas «a»; spec `docs/tasks/T10.md`; registro en `$.state` con contrato `mod/types/index.d.ts`; copiado a `~/.claude/mods/gvterm`; la persona lo vio en pantalla el 2026-12-04 y pidió fusionar el #18, con la columna Tipo ajustada a su texto más largo); T11, T12, T19 y T20 sin empezar. Pendiente de la persona: el monograma real (Q-66; el icono «GVT» es provisional); ver en pantalla las paletas del Mod (T9) y el Proyecto en un worktree (T18). Pendiente en T13: GNOME Terminal con `dconf` real, Windows Terminal en Windows, `claude.cmd` y los paquetes de las releases en máquinas reales. Presupuesto de compactaciones: 1 (T10) |
| **Último punto estable** | 0.2.0 en `main` (PR #17, `7f79c6d`) con tag `v0.2.0` y release preliminar (AppImage, deb, exe de Windows y `SHA256SUMS`; `paquetes.yml` en verde) |
| **Siguiente paso** | T21: prototipo en `mod/prototype-T21-panel.py` (`python3 mod/prototype-T21-panel.py [ancho]`; variantes de tabla 0 hoy / A / B y mini M1 / M2) enseñado a la persona, falta que elija. Además, pedido por la persona el 2026-12-04 en esta rama: el segundo plano tiene que reflejar el estado real (filas que siguen «● trabaja» tras terminar; se investiga qué da la API de mods) y lo terminado sale de la tabla como mucho a los 30 s (hoy `RESTO_MS` = 120 s). Después reglas en `docs/tasks/T21.md`, tests de anchos, `/gvterm full`, `/gvterm mini`. Luego T11 |
| **Check** | verde en `d61eec2` (local: `claude plugin test mod` 37 pass, validate, unittest) y CI verde en `84b2033` |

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
