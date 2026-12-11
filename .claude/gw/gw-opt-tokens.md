<!-- galivelop-workflow v0.10.2 -->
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

## Referencias medidas

<!-- Cifras medidas con las que comparar: fecha, sesión, contexto medio, llamadas, total. -->
- 2026-12-03, revisión de T1: principal 14 llamadas, contexto medio 75k, 1,05 M; subagentes 51 llamadas, 2,86 M;
  total 3,91 M de entrada.
- 2026-12-04, T7 entera: principal 173 llamadas, contexto medio 114k, 19,8 M; subagentes 21 (417 llamadas), 26,5 M;
  total 46,2 M de entrada.
- 2026-12-04, cierre de la 0.1.0 (fase 1 y retro): principal 18 llamadas, contexto medio 48k, 0,87 M; ~5 llamadas
  para hallar a mano un commit sin revisar (T15), que P2 de su retro propone al flujo como `review-scope.py --unreviewed`.
- 2026-12-04, cierre de la 0.2.0 (fusión de T17 y T18, fase 1 y retro): principal 51 llamadas, contexto medio 75k,
  3,84 M; revisión 24 llamadas, 1,45 M; ~6 llamadas para sortear el ledger sin commit al traer la rama (P1).
- 2026-12-05, T23 entera (diseño e implementación en una sesión): principal 88 llamadas, contexto medio 113k,
  9,94 M; subagentes 3 (87 llamadas), 6,25 M; total 16,2 M de entrada. Cierre de la 0.3.0 (fases 1 y 2): principal
  ~25 llamadas, contexto medio ~60k.
- 2026-12-07, T32 de la 1.0.2 (barrido de 10 leves en 3 bloques y fase 1): principal 60 llamadas (Opus), contexto
  medio 86k, 5,17 M; subagentes 4 (82 llamadas, Sonnet), 3,54 M; total 8,7 M de entrada.
- 2026-12-07, pruebas y cierre de la 1.0.3 (H14 y T35, fase 1): principal 84 llamadas, contexto medio 92k, 7,75 M;
  subagentes 2 (12 llamadas, Sonnet), 0,3 M. ~12 llamadas (~1 M) en turnos extra para esperar el CI (P2, al flujo).
- 2026-12-08, T38 y flujo 0.10.2 de la 1.0.5 (antes del `/clear` de la fase 1): principal 35 llamadas (Opus), contexto
  medio 73k, 2,56 M; fase 1 con un `gw-reviewer`, 45k. Leer el repo del flujo en la principal durante `gw-update`
  arrastró ~170k (propuesto al flujo, retro de la 1.0.5, P3).
- 2026-12-08, la 1.0.6 entera (publicar la 1.0.5, T39, T40 a medias, revisión de bloque y cierre), 5 sesiones con
  `/clear` entre tareas: principal 168 llamadas (Opus), contexto medio 57-85k, techo ≤100k; subagentes 5 (50
  llamadas), ~2,1 M; total ~14,5 M de entrada. La revisión de bloque pagó dos registros en Opus (`gw-reviewer` 471k
  + su `/code-review` 479k; al flujo, P1).
- 2026-12-09, fase 1 de la 1.0.7 (T46, arreglo y revisión): principal 27 llamadas, contexto medio 121k, 3,28 M;
  subagentes 2 (18 llamadas, Sonnet), 0,84 M; total 4,12 M de entrada.
- 2026-12-10, T51 y fase 1 de la 1.0.10: principal 37 llamadas (Sonnet), contexto medio 87k, 3,2 M; subagentes 6
  (81 llamadas), 5,7 M, de ellos 1,14 M en dos revisiones anidadas.
- 2026-12-11, fase 1 de la 1.2.0: principal 36 llamadas, contexto medio 66k, 2,36 M; subagentes 2 (30 llamadas, Sonnet), 1,06 M.
