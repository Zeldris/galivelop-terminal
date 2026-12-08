<!-- galivelop-workflow v0.10.2 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/1.0.7` (desde `main` con la 1.0.6, `aeaa1f5`) |
| **Fase / tarea** | 1.0.7 — Recursos de marca del Instalador: versión subida a 1.0.7 (`installer/Cargo.toml`, `Cargo.lock` solo `gvterm` y `gvterm-nucleo`, `plugin.json`, copiado a `~/.claude/mods/gvterm`). T40 espera la Entrega de P-pjh5mp de galivelop-image-generator (solo ack). T42 hecha: `check_changelog.py` compara solo los miembros del workspace en `Cargo.lock` y hay test del error de `detached_branches`; el tercer leve (el `pre-push` no da la rama de destino) espera P-q5gb5r al flujo. T41 (P-wttvg0, `grun status --json`) en la 1.1. P-h0qgvs al flujo abierta. Pendiente de la persona: D4-D5 (Windows, Ubuntu), C32 (doble clic desde el escritorio) y ver en pantalla T9, T18, T23 y T24 |
| **Último punto estable** | 1.0.6 en `main` (PR #37, `aeaa1f5`, fusionado con confirmación de la persona el 2026-12-08 y CI en verde), tag `v1.0.6` y release publicada (AppImage, deb, exe y `SHA256SUMS`) |
| **Siguiente paso** | T43: lanzar `paquetes.yml` a mano (`gh workflow run paquetes.yml --ref version/1.0.7`) y comprobar `licencias/` en AppImage, deb (`usr/lib/galivelop-terminal/licencias/`) y NSIS (junto al exe), con `Terceros-crates.txt` generado por cargo-about (Q-168 a: no va en el repo); si sale bien, `roadmap.py done T43`. T45 hecha (plazo de 4 s en la prueba intermitente). T40 sigue esperando la Entrega de P-pjh5mp (`gvsd show P-pjh5mp`; Q-164 a: esperar). T44 (vista «Ayuda») en la 1.1 |
| **Check** | 1.0.6: CI en verde en el PR #37 (`48d3802`); `paquetes.yml` del tag `v1.0.6` en verde; `version/1.0.7` subida (`5b76618`) con el `pre-push` en verde al segundo intento (prueba intermitente a `pending.md`) |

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
