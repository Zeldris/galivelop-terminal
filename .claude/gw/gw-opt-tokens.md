<!-- galivelop-workflow v0.11.0 -->
# gw-opt-tokens — notas del proyecto

Las lee la skill `gw-opt-tokens` antes de proponer nada, y se actualizan cuando la persona aprueba un cambio. El flujo
las crea una vez; desde entonces son del proyecto.

## Herramientas que ya ahorran

<!-- Una línea cada una, con cómo se corre. -->
- `python3 .claude/gw/scripts/recover.py --state` y `--search "<texto>"`: recuperar lo que se llevó una
  compactación.
- `gw-orchestrate-dealer`: el trabajo de más de un paso, repartido a subagentes de contexto limpio.
- «Hecho» de la bitácora: `python3 .claude/gw/scripts/handoff.py done "<texto>"` (añade y deja 5), no un script propio
  que la reescriba (cierre de la 0.2.0: dos veces; retro de la 0.2.0, P4).

- Preguntas de una tarea: `python3 .claude/gw/scripts/questions.py list --all --refs T<n>`, en vez de leer o filtrar
  `docs/questions.md` entero (T3: 7 lecturas, 57k arrastrados; retro de la 0.0.0, P2). Desde la 1.0.2 lo bloquea
  `wholeReadDenyPaths` (3 lecturas, 110k arrastrados pese a la regla; Q-144).

- Pruebas manuales abiertas: `python3 scripts/pruebas.py pendientes` (`--estados " "` solo las `[ ]`), en vez de
  leer `docs/pruebas-manuales.md` a trozos (1.0.3: 8 lecturas, ~214k arrastrados; gw-opt-tokens de la 1.0.3, P3).

- Un archivo de más de 400 líneas (p. ej. `installer/nucleo/src/ejecutor.rs`): `grep -n` de los símbolos y una sola
  lectura con `offset` y `limit`, no varios `sed -n` seguidos (T78: 9 lecturas, 110k arrastrados; gw-opt-tokens de la
  1.2.4, P1).

- Commit de arreglos de una revisión: el último párrafo lleva seguidos `Refs:`, `Findings:` y `Siguiente:`, o el
  `commit-msg` lo rechaza (dos rechazos en la 1.2.5; retro de la 1.2.5, P1).

## Costes conocidos

<!-- Lo que se ha visto que cuesta mucho en este proyecto (archivos grandes leídos enteros, salidas largas...). -->
- `.claude/gw.json` entero (~6k tokens): denegado por `wholeReadDenyPaths`; se lee con `config.py get <clave>`.
- Informes largos de subagentes `Explore`: se arrastran en cada llamada siguiente (T2: 7 informes, ~12k, ~300k de
  entrada). Regla en vigor: el encargo pide como mucho 350 palabras y el detalle en un archivo del scratchpad, que la
  sesión lee solo si lo necesita (retro de T2, P2).

- Fichas de tarea: `roadmap.py show T<n>` primero; la ficha de `docs/tasks/` solo por la sección que toque, no entera ni
  por rangos repetidos (T25: 2 lecturas, 123k arrastrados; retro de la 1.0.0, P2).
- API de un crate externo: la ficha de la tarea anota la ruta y las líneas que importan (`~/.cargo/registry/...`) para
  no rebuscarlas (T26, `mundy`; retro de la 1.0.0, P3).

- Tests que lanzan un programa: enlace a `/bin/sh -c`, no script escrito ni `/bin/echo` (`REVIEW.md`, «Tests»); y una
  orden de test con `| grep`/`| tail` lleva `set -o pipefail` delante, o el commit se decide por el código de `cargo`:
  en T35 un `grep` se tragó un test en rojo y hubo tres vueltas de CI (~1,4 M; gw-opt-tokens de la 1.0.3, P1).

## Ajustes en vigor

- `pending.md`: de una tarea se leen solo sus líneas (`grep -n 'T<n>' docs/records/pending.md`), no a trozos; el
  barrido de cada bloque sí lee la lista entera (1.0.8: 30 lecturas con `handoff.md` y `CHANGELOG.md`, ~700k
  arrastrados; retro de la 1.0.8, P2).
- Modelo de la sesión principal: orquestar en Sonnet `medium`; Opus solo en decisiones de diseño (retro de T7, P7;
  T7 orquestó en Opus: 173 llamadas a 114k de contexto medio). Se mide con `metrics.py quality`.
- Encargos de pantalla: llevan la composición (`designReferences`), no solo los tokens; rehacer la de T7 costó ~8,5 M
  (retro de T7, P1).

- Revisión de fase 1: vale un `gw-reviewer` (Sonnet); ya no paga dos veces (1.0.2: un solo registro, 23 llamadas,
  1,39 M). La regla de la 0.3.0 (P2) que lo prohibía se retiró en la 1.0.2 (Q-145).
- Modelo del revisor y revisión en segundo plano: en `.claude/gw/gw-orchestrate-dealer.md`.
- Diff ya revisado por `gw-reviewer`: la sesión principal lee solo `git diff --stat` y el informe, no el diff
  (releer `register.tsx` y `ejecutor.rs` arrastró ~165k en la 1.0.1; retro de la 1.0.1, O2).
- Arreglo en un archivo grande: se lee la función entera una vez y las ediciones van en un solo `python3` por archivo,
  no `sed -n`/`grep` a trozos (1.0.7: `acciones/mod.rs` y `plugin.rs`, 8 lecturas, ~44k arrastrados; P2).
- Ventana de compactación automática: `CLAUDE_CODE_AUTO_COMPACT_WINDOW` en `.claude/settings.json`.
- Tras un `/clear`, el estado que imprime el hook de inicio basta: no se repite `recover.py --state` ni se lee
  `docs/handoff.md` entero; solo la sección que haga falta (1.2.0 fase 1: 4 lecturas, 86k arrastrados; gw-opt-tokens de la 1.2.0, P1).
- Arreglos de revisión de menos de ~40 líneas de diff en archivos que la sesión ya leyó: se hacen en la sesión, no en un
  `gw-worker` (23 llamadas, 746k para dos medios; gw-opt-tokens de la 1.2.0, P2). Sigue valiendo el worker para barridos
  grandes o archivos sin leer.
- Hallazgo de revisión sin arreglo obvio: se reparte solo con el enfoque decidido (en la sesión principal o por la
  persona); abierto, el `gw-worker` Sonnet investigó 20 llamadas (533k) y volvió con opciones, y el Opus con el enfoque
  cerrado lo hizo en 10 (290k) (1.5.1, T86; gw-opt-tokens de la 1.5.1, P1).
- El commit de un arreglo que subió de peldaño (otro worker con un modelo mayor) lleva `Retries: <n>` junto a `Findings:` y
  `Refs:`, para que `metrics.py quality` lo cuente (`d6b618e` no lo llevó; retro de la 1.5.1, P3).

## Referencias medidas

<!-- Solo las 3 últimas (las anteriores, en git): fecha, sesión, contexto medio, llamadas, total. -->
- 2026-12-16, flujo v0.11.0 y T82 de la 1.4.1: principal 58 llamadas en Opus, contexto medio 112k, 6,5 M; subagentes 4 (85
  llamadas, Sonnet), 4,6 M; total 11,1 M.
- 2026-12-20, cierre de la 1.5.1 (T86, revisión de fase 1): principal 34 llamadas (32 en Opus), contexto medio 73k,
  2,47 M; subagentes 3 (47 llamadas), 1,79 M; total 4,26 M.
- 2026-12-22, rama entera de la 1.6.0 (del ledger, sin la revisión de cierre): principal 63,3 M (39,8 en Sonnet, 23,5 en
  Opus); `gw-worker` 19,9 M y `gw-reviewer` 2,7 M; total 85,9 M. Contexto medio de la única sesión medida, 96k.

- Diff que va a un revisor: la sesión no lo lee. Decide con `review-scope.py --trivial` y `git diff --stat`; el diff lo lee
  el `gw-reviewer` (1.4.2: el volcado de 4,8k tokens arrastró 105k; retro de la 1.4.2, P1).
- Todo `git commit` lleva `Refs: <id>` y `Siguiente:` en el último párrafo desde el primer intento, también los de solo
  bitácora o ledger: el `commit-msg` rechazó uno en la 1.4.2 y cuatro en la 1.4.0 (retro de la 1.4.2, P2).
- `branchCheck: related` desde la 1.4.2: la subida a una rama de trabajo corre solo los tests relacionados; el check completo
  corre al subir a `main`, al cambiar el entorno y en el CI de cada push. Un commit solo de bitácora tardaba ~3 min de check
  completo (retro de la 1.4.2, P3).
- `mod/README.md` se lee como `register.tsx`: `grep -n` de lo que se busca y una sola lectura con todos los rangos (1.5.0:
  6 lecturas a trozos, 77k arrastrados; retro de la 1.5.0, P3).
- `ci-status.py --wait` siempre en segundo plano (`run_in_background`), nunca en primer plano con `timeout` (1.5.0: dos
  esperas idénticas en primer plano; retro de la 1.5.0, P4).
- Capturas de pantalla: lo que se comprueba con texto (existe el archivo, qué icono apunta el `.desktop`) no se mira en una
  imagen; si hace falta, una vez y recortada a la zona, o entera si hay duda (12 imágenes, 538k arrastrados; retro de la
  1.6.0, P5).
