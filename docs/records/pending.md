# Pendiente

Lo que queda abierto; la bitácora solo apunta aquí. Se añade y se quita en este archivo.

## Pendiente

- T1 (revisión, leve): `ciInstall` fija `@anthropic-ai/claude-code@2.1.336` sin fecha ni fuente y `README.md` repite la versión a mano; anotar fecha y fuente y dejar un solo sitio.
- T1 (revisión, leve): `AGENTS.md` dice que una subida a otra rama corre solo los tests relacionados, pero `branchCheck` es `full`.
- T1 (revisión, leve): la bitácora nombra el «último punto estable» sin sha.
- T1 (revisión, leve): `.gitignore` no ignora `.claude/worktrees/`.
- T1 (revisión, leve): `AGENTS.md` y `REVIEW.md` nombran `/gw-opt-ai` y `gw-harvest`, que no están instaladas.
- T1 (revisión, leve): sobran en `REVIEW.md` las secciones «Navegadores» y «Ficha de tarea».
- T1 (revisión, observación): «Reglas del proyecto» sigue vacía en `REVIEW.md` (la de `AGENTS.md` se rellenó en T2); las reglas reales están en `README.md`.
- T4 (revisión, leve): el `pre-push` comprueba el commit con HEAD separado o mira la rama local, no la de destino, así que `scripts/check_changelog.py` puede salir en verde al subir `version/X.Y.0` sin su entrada; la garantía es el CI. Proponer a Galivelop-workflow que exporte la rama de destino al check.
- T4 (revisión, leve): la caché de `check.sh` no incluye la rama en su clave, y un verde en `agent/…` salta el check al subir el mismo árbol a `version/X.Y.0`. Proponer a Galivelop-workflow que la rama de destino entre en la clave.
- T5 (emuladores reales, lo comprueba la persona en T13): ningún Tema de terminal se ha visto en pantalla; aplicar cada uno como dice `themes/README.md` en Konsole, Kitty, Alacritty, Ghostty, GNOME Terminal (Linux) y Windows Terminal (Windows) y mirar los 16 colores, fondo, texto, cursor y selección.
- T5 (límite de formato, a confirmar en T13): el Tema de Konsole no fija la selección y su cursor va en el `.profile`; el esquema de Windows Terminal no fija el color del texto seleccionado. El Instalador (T7) tiene que contar con ello.
