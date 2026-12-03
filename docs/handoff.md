<!-- galivelop-workflow v0.10.1 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `agent/T3-marca` (desde `main` en 370dd50) |
| **Fase / tarea** | T3 hecha: `docs/marca.md` escrita con las recomendaciones de Q-34–Q-40 (aceptadas todas); `GLOSSARY.md` «Colores» pasa a ámbar y magenta (sin rojo); T8 dice «en ámbar». El README sigue describiendo el mod actual (amarillo y rojo) hasta T9. Monograma: GVT (glosario y roadmap), no el GT de Q-19. Presupuesto de compactaciones: 1 (llevamos 0) |
| **Último punto estable** | PR #3 fusionado en `version/0.0.0` (97ed7b9, 2026-12-04, CI verde sobre 0cd0522); este commit, en `agent/T3-marca` |
| **Siguiente paso** | Fases previas a `main` de 0.0.0, en `agent/T3-marca` (con `version/0.0.0` fusionada): fase 1 hecha (diff trivial, 2 hallazgos arreglados); retro escrita (`docs/records/retro-2026-12-04-version-0.0.md`), **pendiente de la decisión de la persona** (P1-P3, F1 y si va el tag `v0.0.0`). Después: aplicar, `reviewed.sh`, PR a `version/0.0.0` y PR de `version/0.0.0` a `main`, con confirmación |
| **Check** | `claude plugin validate .`, `claude plugin test .`, `ci-local.py --validate`: verde |

## Para la próxima publicación

- T1: instalación del workflow, fusionada en `main`.
- T2: DDD del repo: glosario, ADR 0001-0005 y `docs/roadmap.md` (de la 0.0 a la 1.0, MVP), en `agent/T2-ddd`.
- T3: `docs/marca.md`, la marca de Galivelop Terminal; 0.0.0 queda completa (`CHANGELOG.md`).

## Hecho (5 últimas)

1. 2026-12-03 — T3: marca en `docs/marca.md`, PR #3 a `version/0.0.0`.
2. 2026-12-03 — T2: DDD del repo (glosario, ADR 0001-0005, roadmap).
3. 2026-12-03 — T1: instalado Galivelop-workflow v0.10.1 (`pr` a `main`, sin firmas de agentes, ids `T<n>`); revisado, retro aplicada, PR #1.

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin test .`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
