<!-- galivelop-workflow v0.10.2 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/1.0.12` (desde `main` con la 1.0.11, PR #43 `986f61b`) |
| **Fase / tarea** | 1.0.12 abierta; T53 hecho, fase 1 hecha (`SHIP WITH FIXES`, un leve a pendientes); retro escrita y presentada (`docs/records/retro-2026-12-10-version-1.0.12.md`), esperando la decisión de la persona; falta cerrar. Presupuesto de compactaciones: 0 |
| **Último punto estable** | 1.0.11 en `main` (PR #43, `986f61b`, fusionado con confirmación de la persona el 2026-12-10 y CI en verde), tag `v1.0.11` y release publicada (AppImage, deb, exe y `SHA256SUMS`; `paquetes.yml` en verde, run 48607852195) |
| **Siguiente paso** | Las tres fases antes de `main` (revisión del diff contra `origin/main`, entorno y cierre). Pendiente de la persona: probar el AppImage en WSL (T46), D4-D5, C32 y ver en pantalla T9, T18, T23, T24, el aviso de T47, el de omitidas de T49 y lo de T53; no ha visto ningún Tema en pantalla (2026-12-10) |
| **Check** | T53: `check.sh` en verde en local. 1.0.11: CI del PR #43 en verde |

## Para la próxima publicación

- T8: textos del glosario en el Mod; en pantalla lo mira la persona.
- T9: paleta Galivelop en el Mod; las dos, oscura y clara, las mira la persona.
- T18: Proyecto con el nombre del repo en una sesión abierta en un worktree; en pantalla lo mira la persona.
- T23: Modelos de IA locales en el Panel; con un Ollama real en pantalla lo mira la persona.
- T47: aviso del Instalador antes de sustituir un marketplace de carpeta; en pantalla lo mira la persona.
- T49: aviso de carpetas omitidas en la banda del Mod; en pantalla lo mira la persona.
- T53: aviso de carpetas que no contestan y error «No se sabe si el Mod está instalado» en la banda del Mod; en pantalla lo mira la persona.

## Hecho (5 últimas)

1. 2026-12-10 — 1.0.11 en main (PR #43, 986f61b), tag v1.0.11 y release: T52 (errores del Mod) y retro aplicada (T53 en la 1.0.12)
2. 2026-12-10 — T52: errores del Mod en `plugin.rs` (primero el `install` en `user`, luego las carpetas que no contestan, y se nombran todas las afectadas)
3. 2026-12-10 — 1.0.10 en main (PR #42, 7ec3a53), tag v1.0.10 y release: T51 (barrido de plugin.rs y su regresión arreglada) y retro aplicada (T52 en la 1.0.11)
4. 2026-12-10 — 1.0.9 en main (PR #41, d481add), tag v1.0.9 y release: T49 (omitidas y fallos del Mod), T50 (se queda Konsole) y retro aplicada (T51 en la 1.0.10)
5. 2026-12-09 — T40 hecha: piezas de P-pjh5mp (image-generator 09f8801) en installer/app/iconos/, comprobadas en deb, AppImage y NSIS (paquetes.yml run 48184577132: iconos, .ico incrustado en el exe, cabecera y lateral del NSIS); P-pjh5mp cerrada

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin validate mod`, `claude plugin test mod`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
