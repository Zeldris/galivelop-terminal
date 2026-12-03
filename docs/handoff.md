<!-- galivelop-workflow v0.10.1 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `agent/T2-ddd` (desde `main` en 84db11e) |
| **Fase / tarea** | T2: DDD del repo (`grilling` + `domain-modeling`, Opus alto). Presupuesto de compactaciones: 1 (0 usadas) |
| **Último punto estable** | 84db11e, fusión del PR #1 en `main` |
| **Siguiente paso** | Ronda 1 respondida (todo ok): glosario escrito y `languages.code` = `es`. La persona amplió el alcance (instalador que detecta terminales e instala y actualiza el mod, marca Galivelop propia en `docs/marca.md`, trabajo en segundo plano de los agentes, encaje con el flujo) y pidió versionar todo en un `docs/roadmap.md` al cerrar el DDD. Ronda 2 respondida (todo ok): glosario ampliado y ADR 0001-0004 en `docs/adr/`; el monograma es GVT (la persona cambió GT). Ronda 3 respondida: ok, pero la persona pide versionar como los demás repos, desde la 0.0.0 y con el MVP en la 1.0.0; falta la ronda 4 para repartir las tareas en esas versiones. Falta: `docs/roadmap.md` con `roadmapFiles`, y cerrar T2 (la marca es T3) |
| **Check** | `claude plugin validate .`, `claude plugin test .`, `ci-local.py --validate`: verde |

## Para la próxima publicación

- T1: instalación del workflow, fusionada en `main`.
- T2: DDD del repo (glosario, modelo de dominio, ADR), sin empezar.

## Hecho (5 últimas)

1. 2026-12-03 — T1: instalado Galivelop-workflow v0.10.1 (`pr` a `main`, sin firmas de agentes, ids `T<n>`); revisado, retro aplicada, PR #1.

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin test .`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
