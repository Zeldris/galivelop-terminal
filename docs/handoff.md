<!-- galivelop-workflow v0.10.2 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/1.1.2`, abierta desde `version/1.1.1` (`main` más la bitácora) |
| **Fase / tarea** | 1.1.2: T55, manifiesto del marketplace (Petición P-ws75p0, aceptada, Q-177 a). Quedan los worktrees bloqueados `agent-a316daee23bd66937` y `agent-ac1d6b420d59b7e7e` (ramas ya fusionadas). Presupuesto de compactaciones: 1 |
| **Último punto estable** | 1.1.1 en `main` (PR #46, `ce796e7`, fusionado con la confirmación de la persona el 2026-12-11, CI del PR en verde); tag `v1.1.1` y release publicada (AppImage, deb, exe y `SHA256SUMS`; `paquetes.yml` en verde, run 48779127914). Antes: 1.1.0, tag `v1.1.0` con release publicada |
| **Siguiente paso** | La persona confirmó el 2026-12-11 (Q-178 a Q-181): retro aplicada (P1 `worktreeDir`, P2 test del manifiesto, P3 es T56) y PR de `version/1.1.2` a `main`, fusión con el CI en verde, tag `v1.1.2` y `gvsd deliver --version 1.1.2` para P-ws75p0. Después: abrir `version/1.2.0`. Pendiente de la persona: probar el AppImage en WSL (T46), D4-D5, C32 y ver en pantalla T9, T18, T23, T24, el aviso de T47, el de omitidas de T49, lo de T53, las filas de grun de T41 (necesita `grun` instalado) y la vista «Ayuda» de T44 con su botón del manual; no ha visto ningún Tema en pantalla (2026-12-10) |
| **Check** | 1.1.2: revisión de fase 1 (`origin/main..f405272`): 1 leve, corregido con la retro (P2); lo posterior, revisado en la sesión sin hallazgos. Check completo en verde sobre `cd91185` (`pre-push`) |

## Para la próxima publicación

- T8: textos del glosario en el Mod; en pantalla lo mira la persona.
- T9: paleta Galivelop en el Mod; las dos, oscura y clara, las mira la persona.
- T18: Proyecto con el nombre del repo en una sesión abierta en un worktree; en pantalla lo mira la persona.
- T23: Modelos de IA locales en el Panel; con un Ollama real en pantalla lo mira la persona.
- T47: aviso del Instalador antes de sustituir un marketplace de carpeta; en pantalla lo mira la persona.
- T49: aviso de carpetas omitidas en la banda del Mod; en pantalla lo mira la persona.
- T53: aviso de carpetas que no contestan y error «No se sabe si el Mod está instalado» en la banda del Mod; en pantalla lo mira la persona.

## Hecho (5 últimas)

1. 2026-12-11 — 1.1.0 en main (PR #45, b3dfd4c), tag v1.1.0 y release: T44 (vista Ayuda), T41 (grun status) y retro aplicada (T54 en la 1.1.1)
2. 2026-12-10 — 1.0.12 en main (PR #44, 8a9b6ec), tag v1.0.12 y release: T53 (carpetas sin respuesta a la vista y traducidas) y retro aplicada (P1)
3. 2026-12-10 — 1.0.11 en main (PR #43, 986f61b), tag v1.0.11 y release: T52 (errores del Mod) y retro aplicada (T53 en la 1.0.12)
4. 2026-12-10 — T52: errores del Mod en `plugin.rs` (primero el `install` en `user`, luego las carpetas que no contestan, y se nombran todas las afectadas)
5. 2026-12-10 — 1.0.10 en main (PR #42, 7ec3a53), tag v1.0.10 y release: T51 (barrido de plugin.rs y su regresión arreglada) y retro aplicada (T52 en la 1.0.11)

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin validate mod`, `claude plugin test mod`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
