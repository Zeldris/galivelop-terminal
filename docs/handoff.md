<!-- galivelop-workflow v0.10.1 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `agent/T3-marca` (desde `main` en 370dd50) |
| **Fase / tarea** | T3: `docs/marca.md` (ver su fila con `roadmap.py show T3`). Sin empezar |
| **Último punto estable** | 370dd50, fusión del PR #2 (T2, DDD) en `main` con confirmación de la persona y CI en verde |
| **Siguiente paso** | Empezar T3 tras un `/clear`: `gw-selector` (diseño de marca: Opus alto), leer la marca canónica del Portal con un subagente (informe de 350 palabras como mucho) y las decisiones de T2 en `GLOSSARY.md` («Colores») y `docs/questions.md`; escribir `docs/marca.md` |
| **Check** | `claude plugin validate .`, `claude plugin test .`, `ci-local.py --validate`: verde |

## Para la próxima publicación

- T1: instalación del workflow, fusionada en `main`.
- T2: DDD del repo: glosario, ADR 0001-0005 y `docs/roadmap.md` (de la 0.0 a la 1.0, MVP), en `agent/T2-ddd`.

## Hecho (5 últimas)

1. 2026-12-03 — T1: instalado Galivelop-workflow v0.10.1 (`pr` a `main`, sin firmas de agentes, ids `T<n>`); revisado, retro aplicada, PR #1.

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin test .`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
