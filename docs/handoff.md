<!-- galivelop-workflow v0.10.1 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/1.0.0` |
| **Fase / tarea** | 1.0 — MVP: T25: pasos 1 y 2 hechos (`nucleo::acciones`, `installer/app`, bibliotecas de Freya, `ciInstall` y `windows.yml`) y paso 3 (`tema.rs` con tipografías en el binario, retícula, chaflán y tema del sistema, y test de marca); diseño cerrado (ficha `docs/tasks/T25.md`, ADR 0006; Instalador en Freya en lugar de Tauri v2 y React, en la 1.0.0; Q-131). Presupuesto de compactaciones: 3 (implementación). T14 a medias (PR #29 en `version/1.0.0`): faltan `main`, tag `v1.0.0` y release, después de T25 y T13. T13 (la hace la persona): Temas y Mod probados en SteamOS; el Instalador se prueba de nuevo con el de Freya en Linux y Windows; falta GNOME Terminal con `dconf` real y el paquete de Debian/Ubuntu. Pendiente de la persona: monograma (Q-66) y ver en pantalla T9, T18, T23 y T24 |
| **Último punto estable** | 0.3.0 en `main` (PR #26 y PR #27 con la versión, `2532479`) con tag `v0.3.0` y release preliminar (AppImage, deb, exe de Windows y `SHA256SUMS`; `paquetes.yml` en verde) |
| **Siguiente paso** | `/clear` y paso 4 de T25 (pantalla y textos, `docs/tasks/T25.md`); T26 (tema del sistema en Linux, Q-137: sí, con `mundy`), después de T25 y antes de T13. En Windows, la persona puede probar ya los Temas y el Mod, no el Instalador |
| **Check** | T25 (paso 3, revisión del 3b): 1 medio arreglado (aserción del borde diagonal, vista en rojo), leves en pendientes. T25 (paso 3, segunda mitad): check completo en local con `check.sh`; los 10 tests de `tests/dibujo.rs` vistos en rojo con violaciones inyectadas. Revisión del paso 3 (primera mitad): 4 medios arreglados, leves en pendientes. T25 (paso 3, primera mitad): check completo en local con `check.sh`; tests de marca y de tipografías vistos en rojo con violaciones inyectadas. T25 (paso 2): check completo en local con `check.sh`; en 8daa192 `check.yml` y `windows.yml` en verde; revisión corta de los pasos 2a y 2b sin graves ni medios (leves en pendientes). T14: CI en verde en el PR #29 |

## Para la próxima publicación

- T8: textos del glosario en el Mod; en pantalla lo mira la persona.
- T9: paleta Galivelop en el Mod; las dos, oscura y clara, las mira la persona.
- T18: Proyecto con el nombre del repo en una sesión abierta en un worktree; en pantalla lo mira la persona.
- T23: Modelos de IA locales en el Panel; con un Ollama real en pantalla lo mira la persona.

## Hecho (5 últimas)

1. 2026-12-05 — T25: diseño del Instalador en Freya (Q-131 a Q-136, ADR 0006 y ficha).
2. 2026-12-05 — T24: barrido de `usoIA`, `hostOllama` y el sondeo de modelos de IA; 3 arreglos de su revisión.
3. 2026-12-05 — 0.3.0 en main (PR #26 y #27, 2532479), tag v0.3.0 y release preliminar; la primera release falló por la versión del Instalador sin subir.
4. 2026-12-05 — Cierre de la 0.3: revisión de fase 1 (T19 revisado en sesión, sin hallazgos) y retro aprobada (P1 a P4; T24 a la 1.0).
5. 2026-12-05 — T23: Modelos de IA locales en la Tabla de trabajo en segundo plano (PR #25 a `version/0.3.0`).

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin validate mod`, `claude plugin test mod`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
