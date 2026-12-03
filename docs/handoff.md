<!-- galivelop-workflow v0.10.1 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `agent/T1-instalar-workflow` |
| **Fase / tarea** | T1: instalar Galivelop-workflow v0.10.1 |
| **Último punto estable** | el commit de T1: workflow instalado, check en verde |
| **Siguiente paso** | que la persona decida la retro (`docs/records/retro-2026-12-03-instalar-workflow.md`); después aplicar, `reviewed.sh` y PR de T1. Luego, el DDD del repo |
| **Check** | `claude plugin validate .`, `claude plugin test .`: verde |

## Para la próxima publicación

- T1: instalación del workflow, pendiente de retro y PR.

## Hecho (5 últimas)

1. 2026-12-03 — T1: instalado Galivelop-workflow v0.10.1 (`pr` a `main`, sin firmas de agentes, ids `T<n>`).

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin test .`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
