<!-- galivelop-workflow v0.10.1 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `agent/T7-interfaz-instalador`, desde `origin/version/0.1.0` (`3f82b87`); vuelve a `version/0.1.0` por PR |
| **Fase / tarea** | T7, interfaz Tauri del Instalador: pasos 1 a 4 hechos y revisados (comandos, pantalla, tokens, 42 tests de vitest); paso 5 hecho, revisión cerrada (Findings: 9): icono «GVT» provisional (Q-66), `bundle` de `tauri.conf.json` y `paquetes.yml` (lanzado una vez, run 47324415687 verde; el tag tiene que ser `vX.Y.Z` y casar con `tauri.conf.json`). Pendiente de la persona: el monograma real (Q-66). Pendiente en T13: GNOME Terminal con `dconf` real, Windows Terminal en Windows y `claude.cmd`. Presupuesto de compactaciones: 3 |
| **Último punto estable** | 0.0.0 en `main` (PR #5, 7dfa275) con tag `v0.0.0` subido |
| **Siguiente paso** | Rehacer la composición de la pantalla con la «banda índigo» (Q-70: la primera salió genérica, solo tokens), en la rama `agent/T7-composicion` de un subagente; se junta aquí, se revisa y la persona la mira con `bash installer/dev.sh`. Después, paso 6 de la ficha de T7: revisión de bloque y cierre. Nota: `workflow_dispatch` solo existe desde `main`; hasta entonces `paquetes.yml` se lanza por tag o con un disparo temporal por push a la rama |
| **Check** | `check` de la configuración del flujo (9 órdenes, con `cargo fmt`, `clippy` y `test` de `installer/`): verde; CI verde en `934fa57` y en el PR #9 |

## Para la próxima publicación

- T1: instalación del workflow, fusionada en `main`.
- T2: DDD del repo: glosario, ADR 0001-0005 y `docs/roadmap.md` (de la 0.0 a la 1.0, MVP), en `agent/T2-ddd`.
- T3: `docs/marca.md`, la marca de Galivelop Terminal; 0.0.0 queda completa (`CHANGELOG.md`).
- T4: repo partido en `mod/`, `installer/` y `themes/`, y check del `CHANGELOG.md`.
- T5: Temas de terminal en `themes/`, oscuro y claro, para los 6 emuladores.
- T15: temperatura de la Máquina también con `coretemp` y `radeon`.

## Hecho (5 últimas)

1. 2026-12-04 — T15: temperatura con `coretemp` y `radeon`, PR #8 a `version/0.1.0`.
2. 2026-12-04 — T5: generador y Temas de terminal en `themes/`, con tests.
3. 2026-12-04 — T4: repo partido y check del `CHANGELOG.md`, PR #6 a `version/0.1.0`.
4. 2026-12-04 — 0.0.0 en `main` (PR #4 y #5) y tag `v0.0.0`.
5. 2026-12-03 — T3: marca en `docs/marca.md`, PR #3 a `version/0.0.0`.

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin validate mod`, `claude plugin test mod`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
