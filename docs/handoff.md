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
| **Siguiente paso** | Rondas 1-4 respondidas (Q-1 a Q-33). Hecho: glosario, ADR 0001-0005, `docs/roadmap.md` (versiones 0.0 a 1.0, declarado en `roadmapFiles` y `plan`) y `languages.code` = `es`. La persona dio el diseño por cerrado («sí, cierra T2»). Revisión de fase 1 hecha en sesión (diff trivial: solo `.claude/gw.json`, sin hallazgos). Retro (`docs/records/retro-2026-12-03-ddd.md`) aprobada entera: P1 y P2 aplicadas (reglas del proyecto en `AGENTS.md`, nota en `.claude/gw/gw-opt-tokens.md`), P3-P5 para el flujo. T2 marcada hecha en el roadmap. Falta: `reviewed.sh`, PR de `agent/T2-ddd` a `main` y fusión solo con confirmación de la persona y CI en verde. Después, T3 (`docs/marca.md`) en `agent/T3-marca` desde `main` |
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
