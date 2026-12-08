<!-- galivelop-workflow v0.10.2 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/1.0.7` (desde `main` con la 1.0.6, `aeaa1f5`) |
| **Fase / tarea** | 1.0.7 — Recursos de marca del Instalador: versión subida a 1.0.7 (`installer/Cargo.toml`, `Cargo.lock` solo `gvterm` y `gvterm-nucleo`, `plugin.json`, copiado a `~/.claude/mods/gvterm`). T40: Entrega de P-pjh5mp (image-generator `09f8801`, rama `claude/mock-nota`) copiada a `installer/app/iconos/` (fuente.svg, 32/64/128, icon.png = 512, icon.ico, nsis-cabecera.bmp y nsis-lateral.bmp, con `header-image` y `sidebar-image` en la config NSIS); falta comprobarla en los paquetes. T42 hecha: `check_changelog.py` compara solo los miembros del workspace en `Cargo.lock` y hay test del error de `detached_branches`; el tercer leve (el `pre-push` no da la rama de destino) espera P-q5gb5r al flujo. T41 (P-wttvg0, `grun status --json`) en la 1.1. P-h0qgvs al flujo abierta. Pendiente de la persona: D4-D5 (Windows, Ubuntu), C32 (doble clic desde el escritorio) y ver en pantalla T9, T18, T23 y T24 |
| **Último punto estable** | 1.0.6 en `main` (PR #37, `aeaa1f5`, fusionado con confirmación de la persona el 2026-12-08 y CI en verde), tag `v1.0.6` y release publicada (AppImage, deb, exe y `SHA256SUMS`) |
| **Siguiente paso** | T40: `gh workflow run paquetes.yml --ref version/1.0.7` y comprobar los iconos en el deb, el AppImage y el NSIS (icono del exe, cabecera y lateral); si valen, `gvsd close P-pjh5mp`, T40 hecha y «Hasta entonces» de «Recursos» en `docs/marca.md` al día. Es lo único abierto de la 1.0.7. T43 hecha: `paquetes.yml` en verde sobre `e43f486` (run 48133559081) y `licencias/` comprobada en el deb y el AppImage (`usr/lib/galivelop-terminal/licencias/`) y en el NSIS (junto al exe), con las 7 piezas y `Terceros-crates.txt` generado (342 crates, también las de Windows). T45 hecha. T44 (vista «Ayuda») en la 1.1 |
| **Check** | `version/1.0.7` en `e43f486`: `pre-push` (check completo) y CI en verde; `paquetes.yml` en verde (run 48133559081, sumas comprobadas) |

## Para la próxima publicación

- T8: textos del glosario en el Mod; en pantalla lo mira la persona.
- T9: paleta Galivelop en el Mod; las dos, oscura y clara, las mira la persona.
- T18: Proyecto con el nombre del repo en una sesión abierta en un worktree; en pantalla lo mira la persona.
- T23: Modelos de IA locales en el Panel; con un Ollama real en pantalla lo mira la persona.

## Hecho (5 últimas)

1. 2026-12-08 — 2026-12-08: 1.0.6 en main (PR #37, aeaa1f5), tag v1.0.6; T40 pasa a la 1.0.7 (Q-163), T42 nueva (retro de la 1.0.6)
2. 2026-12-08 — GVSDealer montado (2026-12-08): skills `gvsd-inbox` y `gvsd-send`, suscrito a `galivelop-workflow`, Anuncio de la 1.0.5 (N-a97gmz)
3. 2026-12-08 — 1.0.5 en main (PR #36, 0c0d045), tag v1.0.5 y release: T38 (leves de limpiar.py; check_changelog compara la versión de Cargo.toml y plugin.json con la rama), Q-153 (miniNoPuesto nuevo), flujo v0.10.2, retro (test_main_al_final.py) y GVSDealer activo.
4. 2026-12-08 — 1.0.4 en main (PR #34 c67ee72 y #35 f1bc3b5), tag v1.0.4 y release: T36 (Mod puesto a mano), T37 (barrido de limpiar.py) y R1 de la retro (check_changelog en ramas de arreglos).
5. 2026-12-07 — 1.0.3 en main (PR #33, f17bff5), tag v1.0.3 y release: T33, T34 (limpieza del disco) y T35 (H14, `~/.local/bin` en el `PATH`).

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin validate mod`, `claude plugin test mod`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
