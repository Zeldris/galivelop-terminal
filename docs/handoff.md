<!-- galivelop-workflow v0.10.2 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/1.0.8` (desde `main` con la 1.0.7 y su bitácora, PR #39 `8a9f1b9`) |
| **Fase / tarea** | 1.0.8 — Arreglos de la 1.0.7: T47 hecha, revisada (4 medios arreglados, `Findings: 4`; 2 leves a `pending.md`) y fusionada (`b9c5c71`). T41 (P-wttvg0, `grun status --json`) en la 1.1; P-q5gb5r y P-h0qgvs al flujo abiertas; Buzón de gvsd vacío el 2026-12-10 |
| **Último punto estable** | 1.0.7 en `main` (PR #38, `c5bad3c`, fusionado con confirmación de la persona el 2026-12-09 y CI en verde), tag `v1.0.7` y release publicada (AppImage, deb, exe y `SHA256SUMS`; `paquetes.yml` en verde, run 48269785471) |
| **Siguiente paso** | La persona decide el alcance y la versión de «lo visible en GitHub, primero en inglés» (`pending.md`; recomendado: README, descripciones, releases y CHANGELOG, dentro de la 1.0.8). Después, o si dice que no, cerrar la 1.0.8 con las tres fases. La persona prueba el AppImage de la 1.0.7 en su WSL (T46). Pendiente de la persona: D4-D5 (Windows, Ubuntu), C32 y ver en pantalla T9, T18, T23, T24 y el aviso de T47 |
| **Check** | 1.0.8: check completo en verde al fusionar T47 (`b9c5c71`). `windows.yml` en rojo en `2254d6e` (la prueba de humo exigía `claude` en el CI de Windows); arreglada, falta su CI |

## Para la próxima publicación

- T8: textos del glosario en el Mod; en pantalla lo mira la persona.
- T9: paleta Galivelop en el Mod; las dos, oscura y clara, las mira la persona.
- T18: Proyecto con el nombre del repo en una sesión abierta en un worktree; en pantalla lo mira la persona.
- T23: Modelos de IA locales en el Panel; con un Ollama real en pantalla lo mira la persona.
- T47: aviso del Instalador antes de sustituir un marketplace de carpeta; en pantalla lo mira la persona.

## Hecho (5 últimas)

1. 2026-12-09 — T40 hecha: piezas de P-pjh5mp (image-generator 09f8801) en installer/app/iconos/, comprobadas en deb, AppImage y NSIS (paquetes.yml run 48184577132: iconos, .ico incrustado en el exe, cabecera y lateral del NSIS); P-pjh5mp cerrada
2. 2026-12-08 — 2026-12-08: 1.0.6 en main (PR #37, aeaa1f5), tag v1.0.6; T40 pasa a la 1.0.7 (Q-163), T42 nueva (retro de la 1.0.6)
3. 2026-12-08 — GVSDealer montado (2026-12-08): skills `gvsd-inbox` y `gvsd-send`, suscrito a `galivelop-workflow`, Anuncio de la 1.0.5 (N-a97gmz)
4. 2026-12-08 — 1.0.5 en main (PR #36, 0c0d045), tag v1.0.5 y release: T38 (leves de limpiar.py; check_changelog compara la versión de Cargo.toml y plugin.json con la rama), Q-153 (miniNoPuesto nuevo), flujo v0.10.2, retro (test_main_al_final.py) y GVSDealer activo.
5. 2026-12-08 — 1.0.4 en main (PR #34 c67ee72 y #35 f1bc3b5), tag v1.0.4 y release: T36 (Mod puesto a mano), T37 (barrido de limpiar.py) y R1 de la retro (check_changelog en ramas de arreglos).

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin validate mod`, `claude plugin test mod`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
