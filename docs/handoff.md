<!-- galivelop-workflow v0.10.1 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/1.0.1` (desde `claude/pruebas-manuales`; la 1.0.0 ya está en `main`) |
| **Fase / tarea** | 1.0 — MVP publicada (2026-12-06): PR #30 fusionado en `main` (`a02af6e`), tag `v1.0.0` y release no preliminar con AppImage, deb, exe y `SHA256SUMS`; `paquetes.yml` en verde y los 4 enlaces de «Descargar» dan 200. T14, T13, T24, T25 y T26 hechas. Pendiente de la persona: monograma (Q-66) y ver en pantalla T9, T18, T23 y T24 |
| **Último punto estable** | 1.0.0 en `main` (`a02af6e`) con tag `v1.0.0` y release |
| **Siguiente paso** | Decidido con la persona (Q-140 a Q-142, 2026-12-06): la `1.0.1` lleva H1, H3, H10, H11, H12 y H13 (más H5, ya arreglado); H4, H8 y H9 van a `1.1.0`; H7 se comprueba antes en Konsole real (si no se repite, se cierra como de `tmux`); H6 se cierra como límite de Claude Code. Abierta `version/1.0.1` con T29 (H1, H12), T30 (H3, H10, H11) y T31 (H13). T31 y T30 revisadas y fusionadas (`44b98b7`, `2f8374d`; check aplazado con `--defer-check`); T29 en un worktree (`agent/T29-ordenes-claude`): al volver, revisión y fusión sin `--defer-check` (corre el check completo de la tanda). Leves de la revisión de T30 que quedan: la Línea de estado usa `viewport.columns` (ver en pantalla a 40/80/120 si se pierde el último %) y por debajo de 40 columnas los % se cortan sin «…». Las pruebas de la persona (B16, C3, C7-C10, C24-C26) se hacen con el AppImage de la `1.0.1`; D4-D5 cuando tenga Windows o Ubuntu. T27 y T28 van a `1.1.0`. Al acabar, cerrar ventanas y `tmux`; avisar antes de usar el ratón |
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
