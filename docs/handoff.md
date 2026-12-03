<!-- galivelop-workflow v0.10.1 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `agent/T3-marca` (desde `main` en 370dd50) |
| **Fase / tarea** | T3 hecha: `docs/marca.md` escrita con las recomendaciones de Q-34–Q-40 (aceptadas todas); `GLOSSARY.md` «Colores» pasa a ámbar y magenta (sin rojo); T8 dice «en ámbar». El README sigue describiendo el mod actual (amarillo y rojo) hasta T9. Monograma: GVT (glosario y roadmap), no el GT de Q-19. Presupuesto de compactaciones: 1 (llevamos 0) |
| **Último punto estable** | este commit (T3 hecha), en `agent/T3-marca` |
| **Siguiente paso** | Flujo de ramas (persona, 2026-12-03; en la «Regla de versiones» del roadmap): rama de trabajo → PR → `version/0.0.0` → PR → `main`. T1 y T2 entraron directos a `main`; desde T3 no. PR #3 de `agent/T3-marca` a `version/0.0.0` (creada desde `main` en 370dd50) abierto, CI verde sobre c8a12e1; Q-41 (fusionarlo: sí) y Q-42 (Sonnet medium para lo que sigue) respondidas; se fusiona cuando el CI de esta subida esté en verde. Con él fusionado, 0.0 está completa: tres fases antes de `main` (`gw-opt-tokens` y `retro` presentadas a la persona, `reviewed.sh`) y PR de `version/0.0.0` a `main`, con confirmación |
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
