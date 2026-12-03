# Pendiente

Lo que queda abierto; la bitácora solo apunta aquí. Se añade y se quita en este archivo.

## Pendiente

- T1 (revisión, leve): `ciInstall` fija `@anthropic-ai/claude-code@2.1.336` sin fecha ni fuente y `README.md` repite la versión a mano; anotar fecha y fuente y dejar un solo sitio.
- T1 (revisión, leve): `languages.code` es `en` en `.claude/gw.json`, pero `hooks/register.tsx` tiene identificadores y comentarios en castellano; decide la persona: cambiar el valor o migrar el código.
- T1 (revisión, leve): `AGENTS.md` dice que una subida a otra rama corre solo los tests relacionados, pero `branchCheck` es `full`.
- T1 (revisión, leve): la bitácora nombra el «último punto estable» sin sha.
- T1 (revisión, leve): `.gitignore` no ignora `.claude/worktrees/`.
- T1 (revisión, leve): `AGENTS.md` y `REVIEW.md` nombran `/gw-opt-ai` y `gw-harvest`, que no están instaladas.
- T1 (revisión, leve): sobran en `REVIEW.md` las secciones «Navegadores» y «Ficha de tarea».
- T1 (revisión, observación): «Reglas del proyecto» sigue vacía en `AGENTS.md` y `REVIEW.md`; las reglas reales están en `README.md`.
- T1 (revisión, observación): `.claude-plugin/marketplace.json` usa `source: "./"`, así que instalar desde GitHub copia también el flujo en la caché del usuario.
- T1 (revisión, observación): `dist/*.zip` y `LICENSE` no casan con `content` ni `generated`; `review-scope.py` los tomará por código.
