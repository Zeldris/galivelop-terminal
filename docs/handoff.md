<!-- galivelop-workflow v0.10.2 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/1.0.7` (desde `main` con la 1.0.6, `aeaa1f5`) |
| **Fase / tarea** | 1.0.7 — Recursos de marca del Instalador: versión subida a 1.0.7 (`installer/Cargo.toml`, `Cargo.lock` solo `gvterm` y `gvterm-nucleo`, `plugin.json`, copiado a `~/.claude/mods/gvterm`). T40 hecha (P-pjh5mp cerrada). T42 hecha: `check_changelog.py` compara solo los miembros del workspace en `Cargo.lock` y hay test del error de `detached_branches`; el tercer leve (el `pre-push` no da la rama de destino) espera P-q5gb5r al flujo. T41 (P-wttvg0, `grun status --json`) en la 1.1. P-h0qgvs al flujo abierta. Pendiente de la persona: D4-D5 (Windows, Ubuntu), C32 (doble clic desde el escritorio) y ver en pantalla T9, T18, T23 y T24 |
| **Último punto estable** | 1.0.6 en `main` (PR #37, `aeaa1f5`, fusionado con confirmación de la persona el 2026-12-08 y CI en verde), tag `v1.0.6` y release publicada (AppImage, deb, exe y `SHA256SUMS`) |
| **Siguiente paso** | La 1.0.7 no tiene nada abierto. Fase 1 (revisión del diff) hecha en `0838f40` (`Findings: 6`; leves en `pending.md`). Faltan la fase 2 (`gw-opt-tokens` y retro, que presenta a la persona), quitar «(en curso)» del título de la 1.0.7 en el CHANGELOG, `reviewed.sh` y el PR, con confirmación de la persona; antes, mirar el CI de `0838f40`. Pendiente de la persona: probar el AppImage en su WSL (T46). Lo que la persona comprueba en pantalla pasa a la 1.0.8. T43 hecha: `paquetes.yml` en verde sobre `e43f486` (run 48133559081) y `licencias/` comprobada en el deb y el AppImage (`usr/lib/galivelop-terminal/licencias/`) y en el NSIS (junto al exe), con las 7 piezas y `Terceros-crates.txt` generado (342 crates, también las de Windows). T45 hecha. T46 hecha: el Instalador cambia un marketplace `gvterm` de otra fuente por el de GitHub (causa de «al día» con la 0.3.0 en un WSL; la persona lo comprueba con el AppImage). T44 (vista «Ayuda») en la 1.1 |
| **Check** | `version/1.0.7` en `f6554e7`: `pre-push` (check completo) y CI en verde; `paquetes.yml` en verde (run 48184577132) |

## Para la próxima publicación

- T8: textos del glosario en el Mod; en pantalla lo mira la persona.
- T9: paleta Galivelop en el Mod; las dos, oscura y clara, las mira la persona.
- T18: Proyecto con el nombre del repo en una sesión abierta en un worktree; en pantalla lo mira la persona.
- T23: Modelos de IA locales en el Panel; con un Ollama real en pantalla lo mira la persona.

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
