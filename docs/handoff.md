<!-- galivelop-workflow v0.10.1 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `agent/T14-publicacion`, desde `version/1.0.0` |
| **Fase / tarea** | 1.0 — MVP: T14 a medias (2026-12-05): README, CHANGELOG y versiones `1.0.0` preparados; faltan PR a `version/1.0.0`, cierre y `main`, tag `v1.0.0` y release. Presupuesto de compactaciones: 0. T13 (prueba en máquinas reales, la hace la persona) abierta. Pendiente de la persona: el monograma real (Q-66); ver en pantalla los Modelos de IA locales con un Ollama real (T23, T24), las paletas del Mod (T9) y el Proyecto en un worktree (T18). Pendiente en T13: GNOME Terminal con `dconf` real, Windows Terminal, `claude.cmd` y los paquetes en máquinas reales |
| **Último punto estable** | 0.3.0 en `main` (PR #26 y PR #27 con la versión, `2532479`) con tag `v0.3.0` y release preliminar (AppImage, deb, exe de Windows y `SHA256SUMS`; `paquetes.yml` en verde) |
| **Siguiente paso** | Fusionar el PR de T14 en `version/1.0.0` (CI en verde). Decidido por la persona (2026-12-05): `main`, tag `v1.0.0` y release solo después de T13, que hace con los artefactos de `paquetes.yml` lanzado a mano sobre la rama |
| **Check** | T14: check completo en local y CI en verde en `ee081ef` |

## Para la próxima publicación

- T8: textos del glosario en el Mod; en pantalla lo mira la persona.
- T9: paleta Galivelop en el Mod; las dos, oscura y clara, las mira la persona.
- T18: Proyecto con el nombre del repo en una sesión abierta en un worktree; en pantalla lo mira la persona.
- T23: Modelos de IA locales en el Panel; con un Ollama real en pantalla lo mira la persona.

## Hecho (5 últimas)

1. 2026-12-05 — T24: barrido de `usoIA`, `hostOllama` y el sondeo de modelos de IA; 3 arreglos de su revisión.
2. 2026-12-05 — 0.3.0 en main (PR #26 y #27, 2532479), tag v0.3.0 y release preliminar; la primera release falló por la versión del Instalador sin subir.
3. 2026-12-05 — Cierre de la 0.3: revisión de fase 1 (T19 revisado en sesión, sin hallazgos) y retro aprobada (P1 a P4; T24 a la 1.0).
4. 2026-12-05 — T23: Modelos de IA locales en la Tabla de trabajo en segundo plano (PR #25 a `version/0.3.0`).
5. 2026-12-05 — T20: check de `Findings:` en los PR a `version/*`.

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin validate mod`, `claude plugin test mod`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
