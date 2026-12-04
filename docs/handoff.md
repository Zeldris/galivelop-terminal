<!-- galivelop-workflow v0.10.1 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/0.1.0` (PR #10 de T7 fusionado en `83918f1`) |
| **Fase / tarea** | 0.1.0: todas sus filas hechas (T4, T5, T6, T15, T7). Pendiente de la persona: el monograma real (Q-66; el icono «GVT» es provisional). Pendiente en T13: GNOME Terminal con `dconf` real, Windows Terminal en Windows y `claude.cmd`. Presupuesto de compactaciones: 3 |
| **Último punto estable** | 0.0.0 en `main` (PR #5, 7dfa275) con tag `v0.0.0` subido |
| **Siguiente paso** | Llevar la 0.1.0 a `main`, **con la confirmación de la persona**. Fase 1 hecha: `CHANGELOG.md` cerrado (sin «(en curso)», con T6 y T7) y revisión desde la última de bloque (solo docs) más el commit de T15 que no tenía revisión (`c5986f3`, 0 aceptados, un leve a `pending.md`). Falta: fase 2 (`gw-opt-tokens` y `retro` presentadas a la persona), fase 3 (`reviewed.sh`, descripción con `pr`) y PR de `version/0.1.0` a `main`; después, tag `v0.1.0` (lanza `paquetes.yml`) |
| **Check** | `check` de la configuración del flujo (9 órdenes, con `cargo fmt`, `clippy` y `test` de `installer/`): verde; CI verde en `ad58f0d` y en el PR #10 |

## Para la próxima publicación

- T1: instalación del workflow, fusionada en `main`.
- T2: DDD del repo: glosario, ADR 0001-0005 y `docs/roadmap.md` (de la 0.0 a la 1.0, MVP), en `agent/T2-ddd`.
- T3: `docs/marca.md`, la marca de Galivelop Terminal; 0.0.0 queda completa (`CHANGELOG.md`).
- T4: repo partido en `mod/`, `installer/` y `themes/`, y check del `CHANGELOG.md`.
- T5: Temas de terminal en `themes/`, oscuro y claro, para los 6 emuladores.
- T15: temperatura de la Máquina también con `coretemp` y `radeon`.
- T6: núcleo del Instalador (detección, Mod con la CLI, aplicar y quitar los Temas).
- T7: interfaz Tauri del Instalador, con icono provisional y `paquetes.yml`.

## Hecho (5 últimas)

1. 2026-12-04 — T7: interfaz Tauri del Instalador, PR #10 a `version/0.1.0`.
2. 2026-12-04 — T6: núcleo del Instalador, PR #9 a `version/0.1.0`.
3. 2026-12-04 — T15: temperatura con `coretemp` y `radeon`, PR #8 a `version/0.1.0`.
4. 2026-12-04 — T5: generador y Temas de terminal en `themes/`, con tests.
5. 2026-12-04 — T4: repo partido y check del `CHANGELOG.md`, PR #6 a `version/0.1.0`.

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin validate mod`, `claude plugin test mod`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
