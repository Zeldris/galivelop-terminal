<!-- galivelop-workflow v0.10.1 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/0.2.0`, creada desde `main` en `25b2005` (fusión de la 0.1.0) |
| **Fase / tarea** | 0.2 — Lenguaje y marca en el Mod: T8 hecha y fusionada (PR #12, `cb97767`); T9 hecha y fusionada (PR #13, `6117b73`; 2 leves a pendientes; las paletas, sin ver en pantalla); T16 hecha y fusionada (PR #14, `184818d`; leves a pendientes); T17 hecha y fusionada (PR #15, `61ea30b`: cuatro arreglos y prueba de humo con Playwright en el CI, Q-82, con el sandbox de Chromium permitido en el runner, Q-83; leves a pendientes); T18 hecha y fusionada (PR #16, `95c50e1`; revisada en la sesión sin hallazgos). La 0.2 no tiene filas abiertas. Presupuesto de compactaciones: 0 (T17). Pendiente de la persona: el monograma real (Q-66; el icono «GVT» es provisional). Pendiente en T13: GNOME Terminal con `dconf` real, Windows Terminal en Windows, `claude.cmd` y los paquetes de la release `v0.1.0` en máquinas reales |
| **Último punto estable** | 0.1.0 en `main` (PR #11, `25b2005`) con tag `v0.1.0` y release preliminar (AppImage, deb, exe de Windows y `SHA256SUMS`; `paquetes.yml` en verde) |
| **Siguiente paso** | Llevar la 0.2.0 a `main` cuando la persona lo confirme: las tres fases de `AGENTS.md` (revisión del diff contra `origin/main`, `gw-opt-tokens` y `retro` presentadas a la persona, `reviewed.sh`) y PR de `version/0.2.0` a `main` |
| **Check** | verde en `798a14f` (CI del PR #16) |

## Para la próxima publicación

- T8: textos del glosario en el Mod; en pantalla lo mira la persona.
- T9: paleta Galivelop en el Mod; las dos, oscura y clara, las mira la persona.
- T18: Proyecto con el nombre del repo en una sesión abierta en un worktree; en pantalla lo mira la persona.

## Hecho (5 últimas)

1. 2026-12-04 — T18: el Proyecto del Mod sale del repo principal también en un worktree (PR #16 a `version/0.2.0`).
2. 2026-12-04 — T17: barrido de `medir-pantalla.py` y humo con Playwright en el CI (PR #15 a `version/0.2.0`).
3. 2026-12-04 — T16: barrido del test de marca del Instalador (PR #14 a `version/0.2.0`).
4. 2026-12-04 — T9: paleta Galivelop en el Mod, oscura o clara según el tema (PR #13 a `version/0.2.0`).
5. 2026-12-04 — T8: ronda 1 de T2 en el Mod (textos, «sin subir» en ámbar, Tarea en curso solo con ids).

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin validate mod`, `claude plugin test mod`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
