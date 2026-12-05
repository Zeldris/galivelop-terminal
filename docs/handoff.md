<!-- galivelop-workflow v0.10.1 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/1.0.0` |
| **Fase / tarea** | 1.0 — MVP: T25 en diseño (Instalador en Freya en lugar de Tauri v2 y React, en la 1.0.0: decisión de la persona, 2026-12-05, Q-131). Presupuesto de compactaciones: 1 (diseño en Opus; la implementación, tras la spec, en otra sesión en Sonnet). T14 a medias: contenido de la 1.0.0 en `version/1.0.0` (PR #29); faltan `main`, tag `v1.0.0` y release, después de T25 y T13. T13 (prueba en máquinas reales, la hace la persona) abierta: Temas y Mod probados en SteamOS (2026-12-05); el Instalador se vuelve a probar con el de Freya en Linux y Windows. Pendiente de la persona: el monograma real (Q-66); ver en pantalla los Modelos de IA locales con un Ollama real (T23, T24), las paletas del Mod (T9) y el Proyecto en un worktree (T18). Pendiente en T13: GNOME Terminal con `dconf` real y el paquete de Linux en Debian/Ubuntu, que SteamOS no cubre |
| **Último punto estable** | 0.3.0 en `main` (PR #26 y PR #27 con la versión, `2532479`) con tag `v0.3.0` y release preliminar (AppImage, deb, exe de Windows y `SHA256SUMS`; `paquetes.yml` en verde) |
| **Siguiente paso** | Diseño de T25 con la persona (preguntas de `grilling`, a partir del resumen de cómo usa Freya `galivelop-ade`); luego ADR que sustituye al 0003 y spec `docs/tasks/T25.md`, y la implementación en otra sesión en Sonnet. En Windows, la persona puede probar ya los Temas y el Mod, no el Instalador de Tauri |
| **Check** | T14: check completo en local en `ee081ef` y CI en verde en el PR #29 |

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
