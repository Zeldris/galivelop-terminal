<!-- galivelop-workflow v0.10.1 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/1.0.0` |
| **Fase / tarea** | 1.0 — MVP: T25: pasos 1 a 7 hechos (fusión cc5a076); `paquetes.yml` en verde a mano (run 47584065313) (pantalla en Freya, fusionada en 774e086; aviso «sin GPU utilizable», fusionado en 4b9cd58). Q-138 y Q-139 contestadas (a) y aplicadas; diseño cerrado (ficha `docs/tasks/T25.md`, ADR 0006). Presupuesto de compactaciones: 3 (implementación). T14 a medias (PR #29 en `version/1.0.0`): faltan `main`, tag `v1.0.0` y release, después de T25 y T13. T13 (la hace la persona): Temas y Mod probados en SteamOS; el Instalador se prueba de nuevo con el de Freya en Linux y Windows; falta GNOME Terminal con `dconf` real y el paquete de Debian/Ubuntu. Pendiente de la persona: monograma (Q-66) y ver en pantalla T9, T18, T23 y T24 |
| **Último punto estable** | 0.3.0 en `main` (PR #26 y PR #27 con la versión, `2532479`) con tag `v0.3.0` y release preliminar (AppImage, deb, exe de Windows y `SHA256SUMS`; `paquetes.yml` en verde) |
| **Siguiente paso** | T13 dada por hecha por la persona (2026-12-06: lo prueba todo el rato en el proceso). Fase 1 hecha (revisión en sesión del diff desde 1c6d32d, solo T26: SHIP, 0 hallazgos). Faltan: fase 2 (`gw-opt-tokens`, luego `retro`, presentada a la persona), fase 3 (`reviewed.sh`, `git push`, descripción del PR con la skill `pr`) y T14 (PR #29 a `main` con confirmación de la persona, tag `v1.0.0`, release) |
| **Check** | T26: `cargo test -p gvterm` en verde en local. T25 (paso 5): check completo en local en la fusión 4b9cd58; revisión con 1 medio arreglado; código de Windows sin compilar en local. T25 (paso 4): check completo en local en la fusión 774e086; revisión por trozos con 3 medios arreglados y leves en pendientes. T25 (paso 3): check completo en local; tests de marca, tipografías y dibujo vistos en rojo. T25 (paso 2): en 8daa192 `check.yml` y `windows.yml` en verde. T14: CI en verde en el PR #29 |

## Para la próxima publicación

- T8: textos del glosario en el Mod; en pantalla lo mira la persona.
- T9: paleta Galivelop en el Mod; las dos, oscura y clara, las mira la persona.
- T18: Proyecto con el nombre del repo en una sesión abierta en un worktree; en pantalla lo mira la persona.
- T23: Modelos de IA locales en el Panel; con un Ollama real en pantalla lo mira la persona.

## Hecho (5 últimas)

1. 2026-12-05 — T25 paso 4: pantalla del Instalador en Freya (textos, banda del Mod, fichas de Temas y disposición), 774e086.
2. 2026-12-05 — T25: diseño del Instalador en Freya (Q-131 a Q-136, ADR 0006 y ficha).
3. 2026-12-05 — T24: barrido de `usoIA`, `hostOllama` y el sondeo de modelos de IA; 3 arreglos de su revisión.
4. 2026-12-05 — 0.3.0 en main (PR #26 y #27, 2532479), tag v0.3.0 y release preliminar; la primera release falló por la versión del Instalador sin subir.
5. 2026-12-05 — Cierre de la 0.3: revisión de fase 1 (T19 revisado en sesión, sin hallazgos) y retro aprobada (P1 a P4; T24 a la 1.0).

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin validate mod`, `claude plugin test mod`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
