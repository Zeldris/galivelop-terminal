<!-- galivelop-workflow v0.10.1 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/0.2.0`, creada desde `main` en `25b2005` (fusión de la 0.1.0) |
| **Fase / tarea** | 0.2 — Lenguaje y marca en el Mod: T8 hecha y fusionada (PR #12, `cb97767`); T9 hecha y fusionada (PR #13, `6117b73`; 2 leves a pendientes; las paletas, sin ver en pantalla); T16 hecha y fusionada (PR #14, `184818d`; leves a pendientes); T17 en la rama `agent/T17-medir-pantalla`, PR #15 a `version/0.2.0` (su bitácora está en esa rama). T18 hecha en `agent/T18-proyecto-worktree` (Proyecto en un worktree), ya copiada a `~/.claude/mods/gvterm`, sin revisión ni PR. Presupuesto de compactaciones: 0 (T18). Pendiente de la persona: el monograma real (Q-66; el icono «GVT» es provisional). Pendiente en T13: GNOME Terminal con `dconf` real, Windows Terminal en Windows, `claude.cmd` y los paquetes de la release `v0.1.0` en máquinas reales |
| **Último punto estable** | 0.1.0 en `main` (PR #11, `25b2005`) con tag `v0.1.0` y release preliminar (AppImage, deb, exe de Windows y `SHA256SUMS`; `paquetes.yml` en verde) |
| **Siguiente paso** | 1) CI del PR #15 (`gh pr checks 15`); en verde, fusionarlo en `version/0.2.0`. 2) `git merge origin/version/0.2.0` en `agent/T18-proyecto-worktree` (worktree `.claude/worktrees/T18`), revisión con `gw-reviewer` y PR a `version/0.2.0` |
| **Check** | T18: `claude plugin test mod` verde (9 tests); check entero sin correr. T17: CI de `c28ad4f` en marcha |

## Para la próxima publicación

- T8: textos del glosario en el Mod; en pantalla lo mira la persona.
- T9: paleta Galivelop en el Mod; las dos, oscura y clara, las mira la persona.

## Hecho (5 últimas)

1. 2026-12-04 — T16: barrido del test de marca del Instalador (PR #14 a `version/0.2.0`).
2. 2026-12-04 — T9: paleta Galivelop en el Mod, oscura o clara según el tema (PR #13 a `version/0.2.0`).
3. 2026-12-04 — T8: ronda 1 de T2 en el Mod (textos, «sin subir» en ámbar, Tarea en curso solo con ids).
4. 2026-12-04 — 0.1.0 publicada: PR #11 a `main`, tag `v0.1.0` y release con los paquetes.
5. 2026-12-04 — T7: interfaz Tauri del Instalador, PR #10 a `version/0.1.0`.

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin validate mod`, `claude plugin test mod`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
