<!-- galivelop-workflow v0.10.1 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `claude/pruebas-manuales` (desde `version/1.0.0`; la 1.0.0 ya está en `main`) |
| **Fase / tarea** | 1.0 — MVP publicada (2026-12-06): PR #30 fusionado en `main` (`a02af6e`), tag `v1.0.0` y release no preliminar con AppImage, deb, exe y `SHA256SUMS`; `paquetes.yml` en verde y los 4 enlaces de «Descargar» dan 200. T14, T13, T24, T25 y T26 hechas. Pendiente de la persona: monograma (Q-66) y ver en pantalla T9, T18, T23 y T24 |
| **Último punto estable** | 1.0.0 en `main` (`a02af6e`) con tag `v1.0.0` y release |
| **Siguiente paso** | Seguir `docs/pruebas-manuales.md` por la sección C que puede hacer Claude (C27-C31; C13-C14 bloqueados por H5), con una sesión `tmux` como dice su «Cómo se prueba aquí». Hechos: A1-A7, B1-B2, B5-B36, B38, B43-B44, B47 (B3, B4, B6, B17, B30, B31 a medias), C4-C6, C12, C16 (con H12), C18-C23, D1-D3. Hallazgos abiertos: H1, H3, H4, H6, H7, H8, H9, H10, H11, H12; H5 arreglado en la rama (falta repetir C12-C14 con un AppImage nuevo). Los arreglos van a `1.0.1`; T27 y T28 a `1.1.0`, después de cerrar la 1.0.x. Prompts al modelo: Haiku (la semana de la cuenta iba al 96 % el 2026-12-06). Al acabar, cerrar ventanas y `tmux`; avisar antes de usar el ratón. Ventana del Instalador: cerrar con un script de KWin (`closeWindow`); para pulsar, AppImage por X11 (`env -u WAYLAND_DISPLAY`) y `xdotool mousemove --window` |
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
