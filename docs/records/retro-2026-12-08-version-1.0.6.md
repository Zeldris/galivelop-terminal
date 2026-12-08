# Retro de la 1.0.6 (T39 y T40 a medias)

**Estado:** aprobada (2026-12-08, la persona sigue las recomendaciones): P1 aplicada (T42 en la 1.0.7 del roadmap); P2 a P5 aprobadas y dejadas para el flujo en «For Galivelop-workflow».

## Qué pasó

- Publicación de la 1.0.5 (tag `v1.0.5`, release) y apertura de `version/1.0.6`.
- T39: barrido de `scripts/check_changelog.py` (HEAD separado en el `pre-push`, `installer/Cargo.lock`,
  `workspace_version` importada de `scripts/check_tag_version.py`) con un `gw-worker` en Sonnet. Revisión de bloque:
  1 media y 1 leve arregladas (`aaa0cfc`, `Findings: 2`), 3 leves a `pending.md`.
- T40: sección «Recursos» en `docs/marca.md` y Petición P-pjh5mp a galivelop-image-generator. La Entrega no llegó (solo
  ack); por Q-163, T40 pasa a la 1.0.7 y la 1.0.6 se cierra sin ella.
- Gasto (gw-opt-tokens de la 1.0.6): 5 sesiones con `/clear` entre tareas, principal 168 llamadas en Opus, contexto medio
  57-85k, techo ≤100k; ~14,5 M de entrada en total. La revisión de bloque pagó dos registros en Opus (~0,95 M).

## Propuestas

1. **Barrido T42 para la 1.0.7: los leves de `scripts/check_changelog.py`** (proyecto). Es el script con más leves
   abiertos (3) y lo cambió este bloque; `marca.rs` tiene otros 3, pero de la 0.3. T42 los cierra:
   - el `pre-push` mira la rama local, no la de destino (`git push origin claude/x:version/1.0.7` pasa sin `## 1.0.7`);
   - `scripts/check_changelog.py:130` toma como propio cualquier paquete de `installer/Cargo.lock` sin `source` (una
     dependencia por ruta fuera del workspace haría fallar el check);
   - `scripts/test_check_changelog.py` no cubre el error «no se pueden leer las ramas de …» de `detached_branch`.
   Coste: un `gw-worker`; arreglo en Opus por ser un script del `pre-push`. Riesgo: ninguno.
2. **Revisión sin doble registro** (para Galivelop-workflow). El `gw-reviewer` lanzó `/code-review`, que abrió su
   propio subagente: 11 llamadas (471k) solo para envolver otras 9 (479k). Propuesta: que la sesión principal lance
   `/code-review` directamente (ya corre en un subagente) o que el `gw-reviewer` revise sin volver a lanzar la skill.
   Ahorro: ~0,45 M por revisión. Riesgo: ninguno; la misma revisión con un intermediario menos.
3. **El gancho `Stop` no reconoce una subida en curso** (para Galivelop-workflow). Con `push.sh` en segundo plano,
   `before-stop.py` pidió subir el commit que ya se estaba subiendo, y luego esperar el CI: dos turnos extra (~110k).
   Propuesta: que `push.sh` deje un cerrojo mientras corre y que `before-stop.py` lo lea y diga «subida en curso» sin
   bloquear. Riesgo: un cerrojo huérfano callaría el aviso; contrapeso: el cerrojo guarda el pid y caduca si el
   proceso no vive.
4. **`whole-read.py` trata `git add <archivo>` como una lectura** (para Galivelop-workflow). Una orden con heredoc que
   nombraba `docs/questions.md` en `git add` se denegó por `wholeReadDenyPaths`; hubo que rehacerla con `git add -u`.
   Propuesta: no contar como lectura los argumentos de `git add`, `git rm`, `git mv` ni `git commit`. Riesgo: ninguno.
5. **Una tarea que espera la Entrega de otro repo va a la versión siguiente** (para Galivelop-workflow, skill
   `gvsd-send`). T40 tuvo abierta la 1.0.6 una sesión entera hasta decidir Q-163. Propuesta: que `gvsd-send` diga que,
   al enviar la Petición, la parte que espera la Entrega se apunte en la siguiente versión sin empezar y no en la que
   está en curso. Riesgo: ninguno; la persona puede subirla si la Entrega llega antes de cerrar.

## For Galivelop-workflow

- Propuesta 2: revisión de fase 1 en un solo subagente (`gw-reviewer` sin `/code-review` anidado, o `/code-review`
  directo desde la sesión principal).
- Propuesta 3: cerrojo de `push.sh` que `before-stop.py` lee para no pedir una subida que ya está en curso.
- Propuesta 4: `whole-read.py` sin contar como lectura los argumentos de `git add`, `git rm`, `git mv` y `git commit`.
- Propuesta 5: `gvsd-send`: la parte que espera una Entrega va a la siguiente versión sin empezar.
