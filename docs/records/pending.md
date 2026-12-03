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
- T1 (revisión, observación): `.claude-plugin/marketplace.json` usa `source: "./"`, así que instalar desde GitHub copia también el flujo en la caché del usuario.
- T1 (revisión, observación): `dist/*.zip` y `LICENSE` no casan con `content` ni `generated`; `review-scope.py` los tomará por código.
- T4 (retro 0.0.0, P1): check que falle si en una rama `version/X.Y.0`, o en su PR a `main`, falta `## X.Y.Z` en `CHANGELOG.md`.
