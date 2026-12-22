# Roadmap

Galivelop Terminal, de la `0.0` a la `1.0` (el MVP). El vocabulario está en [`GLOSSARY.md`](../GLOSSARY.md) y las
decisiones difíciles de deshacer en [`docs/adr/`](adr/).

## Identificadores

- Cada tarea es `T<n>`, la letra y número que usan sus ramas (`agent/T<n>-…`) y sus commits (`Refs: T<n>`).
- Estado: `pendiente`, `en curso` o `hecho (AAAA-MM-DD)`; lo marca `python3 .claude/gw/scripts/roadmap.py done T<n>`.

## Regla de versiones

- **Semver** (`MAYOR.MENOR.PARCHE`): mayor, lo que obliga a cambiar cómo se usa; menor, una capacidad o mejora
  compatible; parche, un arreglo. Mientras la versión sea `0.x`, lo que rompe sube la **menor**.
- Cada versión tiene su sección aquí y su entrada en `CHANGELOG.md`.
- **Cada versión, su rama y su PR:** rama de trabajo → PR → rama de versión → PR → `main`. Cada tarea va en su rama
  (`agent/T<n>-…`) y entra por PR en `version/X.Y.0`, creada desde `main`; la versión entra en `main` con un único
  PR y el tag `vX.Y.Z` sobre su fusión. Ninguna rama de trabajo va a `main` directamente.
- La numeración empieza en `0.0.0` ([ADR 0005](adr/0005-versiones-desde-cero.md)): las `0.2.0` a `0.3.0` anteriores
  no se publicaron y salen de `dist/`.

## `0.0` — Diseño (no se publica)

El flujo, el modelo de dominio y la marca. No lleva código.

| Id | Tarea | Estado |
|---|---|---|
| T1 | Instalar Galivelop-workflow v0.10.1 | hecho (2026-12-03) |
| T2 | DDD del repo: glosario, ADR y este roadmap | hecho (2026-12-03) |
| T3 | `docs/marca.md`: la familia del Portal, el acento índigo, la paleta de terminal (verde y ámbar de Estado como excepción), el monograma GVT, la voz y lo prohibido | hecho (2026-12-03) |

## `0.1` — Instalador

Instalar y actualizar el Mod y aplicar los Temas de terminal desde una aplicación de escritorio.

| Id | Tarea | Estado |
|---|---|---|
| T4 | Partir el repo en `mod/`, `installer/` y `themes/` ([ADR 0001](adr/0001-repo-en-mod-installer-themes.md)): marketplace en `./mod`, `plugin.json` a `0.0.0`, fuera los zips antiguos de `dist/` y el README al día | hecho (2026-12-04) |
| T5 | Temas de terminal Galivelop para Konsole, Kitty, Alacritty, Ghostty y GNOME Terminal (Linux) y Windows Terminal (Windows) | hecho (2026-12-04) |
| T6 | Núcleo del Instalador ([ADR 0002](adr/0002-terminal-es-el-emulador.md), [ADR 0003](adr/0003-instalador-con-tauri.md)): detectar los Emuladores de terminal, instalar y actualizar el Mod con `claude plugin`, versión instalada frente a publicada y aplicar los Temas marcados | hecho (2026-12-04) |
| T15 | Temperatura de la Máquina también con `coretemp` (CPU Intel) y `radeon` (GPU AMD antiguas), no solo `k10temp` y `amdgpu` | hecho (2026-12-04) |
| T7 | Interfaz del Instalador con la marca Galivelop (Tauri v2, Linux y Windows) | hecho (2026-12-04) |

## `0.2` — Lenguaje y marca en el mod

El Mod habla el lenguaje del glosario y viste la marca.

| Id | Tarea | Estado |
|---|---|---|
| T8 | Lo decidido en la ronda 1 de T2: «terminado» para el subagente, «Coste», «MÁQUINA», «sin subir» en ámbar, Tarea en curso solo con ids de tarea y los comentarios de los recuadros | hecho (2026-12-04) |
| T9 | Paleta Galivelop en el Mod: la de `docs/marca.md` en Estados, Niveles, títulos y modelo | hecho (2026-12-04) |
| T16 | Barrido de `installer/src/marca.test.ts` (retro de T7, P3): `clip-path` que no sea `polygon`, `filter`, `mask` y `scroll-behavior`; estilos en línea por `el.style` o `setAttribute`; `PERMITIDOS` como mapa token → [claro, oscuro]; medidas negativas y otras unidades (los cuatro leves del paso 4A en `docs/records/pending.md`) | hecho (2026-12-04) |
| T17 | Barrido de `installer/scripts/medir-pantalla.py` (retro de la 0.1.0, P4): `python3 -I` no ve el site del usuario (Playwright con `pip install --user`); `--no-sandbox` solo en contenedor o como root; los `error` de consola y `pageerror` cuentan en el veredicto; un caso que lanza tras un FALLA sale 1, no 2 (los cuatro leves de `medir-pantalla.py` en `docs/records/pending.md`) | hecho (2026-12-04) |
| T18 | Fallo: en un worktree el Proyecto del Mod repite el id de la Tarea en curso; sale del repo principal | hecho (2026-12-04) |

## `0.3` — Saber qué se espera

Ver todo lo que corre sin la persona y qué le impide a la sesión seguir.

| Id | Tarea | Estado |
|---|---|---|
| T10 | Tabla de trabajo en segundo plano: subagentes, shells, monitores, workflows y tareas programadas, con registro propio ([ADR 0004](adr/0004-registro-propio-de-segundo-plano.md)) | hecho (2026-12-04) |
| T11 | Espera en la Línea de estado: permiso, pregunta, trabajo en segundo plano o límite | hecho (2026-12-05) |
| T12 | Columna FLUJO en el Panel: siguiente paso, preguntas abiertas, compactaciones frente a presupuesto, revisión pendiente y modos, leídos de archivos | hecho (2026-12-05) |
| T19 | Barrido de `scripts/build_themes.py` (retro de la 0.2.0, P5): fecha y fuente de los datos que caducan (versiones de Alacritty y Konsole, límites de Konsole y Windows Terminal) y `OSError` con la ruta cuando hay una carpeta donde va un tema, con su test (los dos leves de T5 en `docs/records/pending.md`) | hecho (2026-12-05) |
| T20 | Check de revisión en los PR a `version/*` (retro de la 0.2.0, P2): `scripts/check_reviewed_pr.py`, en el CI, sale en rojo si el PR cambia código (fuera de `content` de `.claude/gw.json`) y ninguno de sus commits lleva `Findings:`; con tests que fallan sin él | hecho (2026-12-05) |
| T21 | Diseño del Panel: `/gvterm full` y resumen de una fila sobre el prompt, separación y alineación de las columnas de la tabla, con prototipo a 80/96/120/160 columnas y tests de anchos (Q-91…Q-93) | hecho (2026-12-04) |
| T22 | `/gvterm` descubrible y honesto (Related: T21): `argumentHint` `[full|mini]`, `/gvterm-full` y `/gvterm-mini` al autocompletar (Q-101), y qué hacen `full` fuera de la disposición fullscreen y `mini` con el Panel abierto (Q-102) | hecho (2026-12-05) |
| T23 | Modelos de IA locales en la Tabla de trabajo en segundo plano (idea de la persona, 2026-12-05): los que estén en marcha (Ollama, llama.cpp…) con su modelo, preguntado al servidor local (p. ej. `ollama ps` o su API), y la acción que hacen cuando la lanzó la sesión (la orden o el prompt); empieza por su diseño | hecho (2026-12-05) |

## `1.0` — MVP

Lo anterior, probado en máquinas reales y publicado.

| Id | Tarea | Estado |
|---|---|---|
| T13 | Prueba del Instalador, los Temas y el Mod en Linux y Windows reales (la hace la persona en cada máquina; el AppImage pide `libfuse2`, que Ubuntu 22.04 y posteriores no traen). El Instalador se vuelve a probar con el de Freya (T25): la prueba en SteamOS del de Tauri ya no vale para él | hecho (2026-12-06) |
| T24 | Barrido de `usoIA` y el sondeo de modelos de IA en `mod/hooks/register.tsx` (retro de la 0.3.0, P3): `--think` con valor por omisión, `palabrasDe` dentro de un heredoc, envoltorios con opciones (`timeout 60`, `env X=y`, `nice -n 5`, `sudo -u x`), palabras entre comillas que empiezan por `<` o `>`, `hostOllama` con host vacío, `::1` y `[::]`, y un sondeo lento que borra las filas 60 s; cada uno con su test en rojo sin el arreglo (los leves de T23 en `docs/records/pending.md`) | hecho (2026-12-05) |
| T25 | Instalador en Freya (Rust), como `galivelop-ade`, en lugar de Tauri v2 y React (decisión de la persona, 2026-12-05, Q-131): nuevo ADR que sustituye al [ADR 0003](adr/0003-instalador-con-tauri.md); se reaprovecha `installer/nucleo`; se rehacen la interfaz, sus tests (marca, textos, pantalla) y los comandos de `src-tauri`; empaquetado para Linux y Windows (hoy lo da Tauri) y qué pasa en máquinas sin GPU utilizable ([ADR 0006](adr/0006-instalador-con-freya.md)); Tauri y React salen cuando Freya lo cubre todo; ficha en [`docs/tasks/T25.md`](tasks/T25.md) | hecho (2026-12-06) |
| T26 | El Instalador sigue el tema del sistema también en Linux (Q-137): winit no lo informa, así que se lee con `mundy`, que ya llega con freya-winit, como dependencia directa con versión exacta; después de T25 y antes de T13 | hecho (2026-12-06) |
| T14 | Publicación: README (con «Descargar»: enlaces fijos de `releases/latest/download/` por sistema, que solo van desde la `v1.0.0`, y los avisos de paquetes sin firma, Q-67, y de que el AppImage pide `libfuse2`, que Ubuntu 22.04 y posteriores no traen, y de que, si la ventana del Instalador no se puede abrir (por la GPU, su controlador o el sistema), los Temas y el Mod se instalan a mano, ADR 0006), `CHANGELOG.md`, release y tag `v1.0.0` | hecho (2026-12-06) |

## `1.0.1` — Arreglos de las pruebas manuales

Hallazgos de [`docs/pruebas-manuales.md`](pruebas-manuales.md) que entran en el parche (Q-140 a Q-142, 2026-12-06).

| Id | Tarea | Estado |
|---|---|---|
| T29 | Órdenes `claude` del Instalador (H1, H12): un fallo por falta de `git` se resume en una o dos líneas con el detalle plegado o recortado; las órdenes `claude` llevan plazo con error legible, mueren al cerrar la ventana y se lanzan con la carpeta de trabajo en el `HOME` | hecho (2026-12-07) |
| T30 | Mod (H3, H10, H11): la Línea de estado quita trozos enteros por prioridad y conserva estado, rama acortada con `…` y % de límites; un shell con código de salida distinto de 0 sale `✗ falló` y una fila sin inicio conocido, `—`; el Siguiente paso mide caracteres anchos al recortar y lleva `…` siempre que se corte | hecho (2026-12-07) |
| T31 | Ancho mínimo de la ventana del Instalador (H13), para que la cabecera no se monte ni la versión se parta | hecho (2026-12-07) |

## `1.0.2` — Barrido del Mod

| Id | Tarea | Estado |
|---|---|---|
| T32 | Barrido de los leves de `docs/records/pending.md` que tocan `mod/hooks/register.tsx` (retro de la 1.0.1, R3): sensores dobles en `refrescarTemp`, paletas copiadas de `marca.md`, forma del id de tarea duplicada, último commit con varios ids, `/gvterm mini` y el Panel (dos), texto de `panelSinLleno`, compactaciones tras `/clear`, `trocear` con heredoc y Línea de estado por debajo de 40 columnas; la persona elige cuáles entran | hecho (2026-12-07; barrido de los diez leves (a-j)) |

## `1.0.3` — Resto del barrido del Mod

| Id | Tarea | Estado |
|---|---|---|
| T34 | Limpieza del disco (la Deck se llenó: ~40 GB de `installer/target`; Q-149 a Q-151): `scripts/limpiar.py` vacía `installer/target` pasado 4 GB, borra `/tmp/gw-*` de más de un día, poda los worktrees huérfanos y los scratchpads de Claude de más de 7 días; lo corre un temporizador diario de `systemd --user` (instalado por un script del repo, con su desinstalación); y el crecimiento se ataja: dependencias sin depuración (`[profile.dev.package."*"] debug = false`) y los 8 tests de integración del Instalador en un solo binario | hecho (2026-12-07) |
| T33 | Barrido de los leves de `docs/records/pending.md` en `mod/hooks/register.tsx` que T32 no recogió (retro de la 1.0.2, R2): los siete de T10 (fila «desconocido» con «0s», `Workflow` con `result.error`, `CronDelete` y `CronCreate` sin `nextFireAt`, redondeo de `enTiempo`, constantes 6000 y 15000, avisos de filas «desconocido», tests de `segundo-plano.test.ts` que pasan sin el código) y tres de T24 (`env -S`, `sudo -r/-t`, `--help`/`--version` que no ejecutan la orden); cada uno con su test en rojo sin el arreglo | hecho (2026-12-07) |
| T35 | Fallo (pruebas de la 1.0.3, H14): el Instalador abierto desde el escritorio no encuentra `claude` en `~/.local/bin`, que el escritorio no pone en el `PATH`; las órdenes se lanzan con esa carpeta al final del `PATH` | hecho (2026-12-07) |

## `1.0.4` — Arreglos de la 1.0.3

| Id | Tarea | Estado |
|---|---|---|
| T36 | El Instalador reconoce el Mod puesto a mano (`gvterm@inline`) y no ofrece INSTALARLO otra vez; el «Detalle» de «No encuentro claude» dice el `PATH` en que buscó (retro de la 1.0.3, R2) | hecho (2026-12-07) |
| T37 | Barrido de `scripts/limpiar.py`: cerrojo retenido durante el borrado de `installer/target`, `tamano` sin contar dos veces los hard links, `ExecStart` con comillas y `%%`, unidad con `Nice=` e `IOSchedulingClass=idle` y sin apuntar a un worktree, y los casos que faltan en `test_limpiar.py` (retro de la 1.0.3, R3) | hecho (2026-12-07) |

## `1.0.5` — Arreglos de la 1.0.4

| Id | Tarea | Estado |
|---|---|---|
| T38 | Barrido de `scripts/limpiar.py`: los leves de la revisión de bloque de T37 en `pending.md` (`raiz_principal` en submódulo o repo bare, huérfanas con su proceso vivo, `ABIERTAS` repetida en `test_pruebas.py`, `tamano` sin bloques de directorio, «Casos límite» de `test_limpiar.py`, tests de umbral con `st_blocks`); la persona elige cuáles entran (retro de la 1.0.4, R2) | hecho (2026-12-08) |

## `1.0.6` — Arreglos de la 1.0.5

| Id | Tarea | Estado |
|---|---|---|
| T39 | Barrido de `scripts/check_changelog.py`: el `pre-push` con HEAD separado mira la rama local y no la de destino (T4), `installer/Cargo.lock` sin comparar con la versión de la rama, `workspace_version` duplicada con `scripts/check_tag_version.py` (retro de la 1.0.5, Q-157) | hecho (2026-12-08) |

## `1.0.7` — Recursos de marca del Instalador

| Id | Tarea | Estado |
|---|---|---|
| T40 | Recursos de marca del Instalador: sección «Recursos» en `docs/marca.md` (piezas, formatos y quién las hace) y Petición con gvsd a galivelop-image-generator (Q-159 a Q-161); falta copiar las piezas de la Entrega de P-pjh5mp a `installer/app/iconos/` y comprobarlas en el paquete de cada sistema (pasada de la 1.0.6 por Q-163) | hecho (2026-12-09) |
| T42 | Barrido de `scripts/check_changelog.py`: los 3 leves de la revisión de T39 en `pending.md` (el `pre-push` mira la rama local y no la de destino, paquetes de `installer/Cargo.lock` sin `source` tomados como propios, test del error de `detached_branch`); arreglo en Opus por ser del `pre-push` (retro de la 1.0.6, P1) | hecho (2026-12-08) |
| T43 | Avisos de licencias de terceros en los paquetes del Instalador (AppImage, deb, NSIS): las tres fuentes incrustadas (OFL: Literata, JetBrains Mono, Big Shoulders Display) y las crates del binario (MIT, Apache y demás), con Skia y la licencia propia; el de las crates lo genera cargo-about al empaquetar y no se guarda en el repo, por los correos de sus avisos de copyright (Q-167 a, Q-168 a) | hecho (2026-12-08) |
| T45 | Prueba intermitente `un refresco no espera al sondeo` (`mod/hooks/ia-local.test.ts`): su plazo de 300 ms de reloj real fallaba sin fallo (1 de 3 el 2026-12-08); plazo de 4 s, que sigue detectando el gancho colgado | hecho (2026-12-08) |
| T46 | El Instalador decía «al día» con el Mod en la 0.3.0: con un marketplace `gvterm` de otra fuente (carpeta o clon viejo, otro repositorio) leía de él la versión publicada; el estado ofrece «Actualizar» y el botón lo cambia por el de GitHub (quitarlo desinstala el Mod, así que lo reinstala si estaba y restaura lo de antes si falla) (reproducido con la CLI en un HOME aislado, 2026-12-09) | hecho (2026-12-09) |

## `1.0.8` — Arreglos de la 1.0.7

| Id | Tarea | Estado |
|---|---|---|
| T47 | Barrido de `installer/nucleo/src/plugin.rs` y `acciones/mod.rs`, los 4 leves de `pending.md`: el Mod se reinstala en el ámbito en que estaba (hoy siempre `user`) al sustituir un marketplace ajeno (T46); aviso en la interfaz antes de sustituir un marketplace `directory` (T46); prueba de humo de `marketplace list --json` contra `claude` real, saltada en local si falta (T46); `version_de_plugin_json` da `ErrorMod::Io` ante un `plugin.json` ilegible en vez de «no publicada» (T6) (retro de la 1.0.7, P1) | hecho (2026-12-10) |
| T48 | Lo que se ve directamente en GitHub, primero en inglés y el español después (respuestas 1a y 2a, 2026-12-10): README (raíz, `mod/`, `themes/`, `installer/`), `CHANGELOG.md`, descripción del repo, del Mod y del marketplace, texto de las releases (`paquetes.yml` y la de la 1.0.7) y `languages.public.primary` a `en`. Fuera: commits, PR, `docs/`, `AGENTS.md` y el glosario. La descripción del repo y el texto de las releases se enseñan a la persona antes de publicarlos | hecho (2026-12-10) |

## `1.0.9` — Arreglos de la 1.0.8 y medidas de memoria

| Id | Tarea | Estado |
|---|---|---|
| T49 | Barrido de `installer/nucleo/src/plugin.rs`, los 2 leves de T47 en `pending.md` (retro de la 1.0.8, P1): al reponer el Mod, enseñar las entradas omitidas porque su carpeta no existe; `mod_instalado` no se queda con la primera entrada `gvterm@gvterm` y se enseñan todos los fallos, no solo el primero | hecho (2026-12-10) |
| T50 | Medir la memoria del Mod, de Claude Code y de cada Emulador de terminal, y cuál consume menos (idea de la persona, 2026-12-10); ficha en [`docs/tasks/T50.md`](tasks/T50.md) | hecho (2026-12-10) |

## `1.0.10` — Arreglos de la 1.0.9

| Id | Qué | Estado |
|---|---|---|
| T51 | Barrido de `installer/nucleo/src/plugin.rs`, los 4 leves de T49 en `pending.md` (retro de la 1.0.9, P5): `destino()` llamado dos veces por entrada; `ErrorMod::Varios` sin tope ni deduplicación; el error de `marketplace list --json` descartado; una carpeta ilegible contada como inexistente | hecho (2026-12-10) |

## `1.0.11` — Arreglos de la 1.0.10

| Id | Qué | Estado |
|---|---|---|
| T52 | Barrido de los errores de `installer/nucleo/src/plugin.rs`, 4 leves de T51 en `pending.md` (retro de la 1.0.10, P2): el fallo del `install` en `user` va el primero; la carpeta que no contestó va delante en `ErrorMod::Varios`; se nombran todas las carpetas afectadas; test con el Mod ya en `user` y una reposición fallida | hecho (2026-12-10) |

## `1.0.12` — Arreglos de la 1.0.11

| Id | Qué | Estado |
|---|---|---|
| T53 | Barrido de `installer/nucleo/src/plugin.rs`, 4 leves de T51 y T52 en `pending.md` (retro de la 1.0.11, P3): «la carpeta no contestó…» y «y N más» salen en español con la interfaz en inglés; una carpeta que tarda más de 5 s desaparece del estado sin aviso; `contains` por subcadena puede dejar sin nombrar un proyecto | hecho (2026-12-10) |

## `1.1.0` — Vista «Ayuda» y `grun status`

| Id | Tarea | Estado |
|---|---|---|
| T41 | La Tabla de trabajo en segundo plano lee también `grun status --json` de galivelop-runtime (esquema `schemas/grun.status.0.json`, desde su 0.6): quién tiene la GPU y la CPU, quién espera y el aviso `ollama_without_gpu`, para decir por qué espera un Modelo de IA local; sin `grun`, la Tabla sigue como con T23 (Petición P-wttvg0, aceptada por la persona el 2026-12-08, Q-162) | hecho (2026-12-11) |
| T44 | Vista «Ayuda» del Instalador, en español e inglés: qué es Galivelop Terminal, qué toca en tu equipo, preguntas frecuentes, nota de privacidad (no recoge ni envía datos; el Mod se descarga de GitHub con Claude Code; el Mod solo consulta servidores de IA en `127.0.0.1`; no afiliado a Anthropic) y licencias (las de T43); el manual completo del Mod va en el README, enlazado desde ella; sin aviso legal (Q-165 a Q-167, a) | hecho (2026-12-11) |

## `1.1.1` — Arreglos de la 1.1.0

| Id | Tarea | Estado |
|---|---|---|
| T54 | Barrido de 4 leves de `docs/records/pending.md` (retro de la 1.1.0, P2): el test «table: rows asked, states, effort, cost…» de `mod/hooks/pane.test.ts` pasa de 5000 ms; «grun 0.6 or later» sin fecha ni fuente en `README.md` y `docs/tasks/T41.md`; `grun` lee `GRUN_OLLAMA_URL` y el Mod `OLLAMA_HOST`; `mod/README.md` con el resumen antiguo del Mod; cada arreglo de código con su test en rojo sin él | hecho (2026-12-11) |

## `1.1.2` — Manifiesto del marketplace

| Id | Tarea | Estado |
|---|---|---|
| T55 | `galivelop-product.json` en la raíz, publicado en una release estable (Petición P-ws75p0 de galivelop-marketplace, aceptada por la persona, Q-177) | hecho (2026-12-11) |

## `1.2` — Vistas del Panel y barrido

| Id | Tarea | Estado |
|---|---|---|
| T27 | Barrido de los leves de `docs/records/pending.md` que tocan `installer/app/src/tema.rs`, `marca.rs` y `disposicion.rs` (retro de la 1.0.0, P1); la persona elige cuáles entran; cada uno con su test en rojo sin el arreglo | hecho (2026-12-11) |
| T28 | Datos que ya se tienen a mano, de la revisión G1 a G12 de [`docs/pruebas-manuales.md`](pruebas-manuales.md): adelantado o atrasado respecto a `origin` (G4), PR y CI con su commit (G5), ritmo de los límites (G6), tokens hasta compactar (G7), pregunta más antigua (G10) y más datos en `/gvterm` (G13). El resto de G1 a G12 pasa a T58, T59, T66 y T70 (plan hasta la 2.0.0, Q-186) | hecho (2026-12-11) |
| T56 | Barrido de los leves de `installer/nucleo/src/plugin.rs` que T27 no cubre, en `pending.md` (retro de la 1.1.2, P3, Q-180): carpeta ilegible que ofrece «Actualizar» (T51); `marketplace remove` quita también el Mod (T51); un hilo colgado por cada «Reintentar» (T53); `nombra` admite `;` y `)` como fin de ruta (T53); frases en español sin test que las compare con `textos.rs` (T53) | hecho (2026-12-11) |
| T57 | Diseño de las vistas del Panel (Q-182): la mini (`/gvterm`) comprimida; la completa muestra todo lo que quepa; cada vista específica (Sesión, Máquina, Procesos, Ecosistema) el detalle de sus procesos. Va antes que T28 y que todo lo de la 1.3 en adelante | hecho (2026-12-11) |

## `1.2.1` — Barrido del Mod

| Id | Tarea | Estado |
|---|---|---|
| T75 | Barrido de los leves de `mod/hooks/register.tsx`: comentario de los 2 s de `grun` a Ollama (T41); `OLLAMA_HOST` remoto y el aviso `ollama_without_gpu` (T54); umbrales 85/70 de `peorEstado` a constantes, contexto ≥85 % magenta con botón ◌ y `sinGpu` en `peorEstado('maquina')` (T57) | hecho (2026-12-13) |

## `1.2.2` — Barrido de los tests del Mod

| Id | Tarea | Estado |
|---|---|---|
| T76 | Barrido de los leves de `mod/hooks/panel.test.ts`: `/gvterm-full` con `isFullscreen` falso (T22); filas de grun fuera de `/gvterm mini` y de la Línea de estado (T41); peor Estado por botón con ◌ (Sesión sin subir, Máquina ≥70 °C, grun esperando, agente en espera) y ✗ de Máquina ≥85 °C (T57) | hecho (2026-12-13) |

## `1.2.3` — Barrido de los leves de la revisión de T76

| Id | Tarea | Estado |
|---|---|---|
| T77 | Barrido de los leves de `mod/hooks/panel.test.ts` (revisión de T76): contraste de la Línea de estado en el test de T41 (`ll` no vacío); restaurar `miniPuesto` al acabar ese test; el doble de `process.run` de `montarE` compara `argv` en vez de `includes` sobre el JSON | hecho (2026-12-13) |

## `1.2.4` — Barrido de `ejecutor.rs`

| Id | Tarea | Estado |
|---|---|---|
| T78 | Barrido de los leves de `installer/nucleo/src/ejecutor.rs`: el test `programa_inexistente_da_no_encontrado` no se apaga sin `PATH` y compara con `path_de_ordenes`, que se calcula una sola vez (T36); `carpeta_legible` admite una carpeta `--x` con `settings.local.json` legible (T56); `ejecutar_con_entrada` devuelve como `ErrorEjecutar::Io` los errores de la entrada estándar que no sean `BrokenPipe`, y el pánico del hilo (T6) | hecho (2026-12-13) |

## `1.2.5` — Barrido de `plugin.rs`

| Id | Tarea | Estado |
|---|---|---|
| T79 | Barrido de los leves de `installer/nucleo/src/plugin.rs`: la clave de dedupe de `mirar_a_tiempo` (T56); `nombra` quita solo el primer «PATH: » (T56); `mod_instalado` mira `enabled` (T36) | hecho (2026-12-13) |

## `1.3` — La máquina

| Id | Tarea | Estado |
|---|---|---|
| T58 | RAM y swap, disco libre de `/home` y `/tmp` con aviso bajo un umbral (la cuota de `/tmp` tiró el `pre-push` cuatro veces), batería y carga, red (G8), uso de GPU y VRAM además de las temperaturas (en la Deck, `gpu_busy_percent` y `mem_info_vram_*` de `amdgpu`). Windows, pendiente para la persona | hecho (2026-12-14) |
| T59 | Modelos locales con su RAM y VRAM (`/api/ps`), desde cuándo están cargados y cuándo se descargan (G1); si cuentan como Agentes (G2); modelos y segundo plano en la Línea de estado (G3) | hecho (2026-12-14) |
| T80 | Leves de T20 en `scripts/check_reviewed_pr.py`: rojo falso si un PR solo de documentación fusionó `main`; test de `origin/<protectedBranch>` ausente y comparar el evento con `== "pull_request"`. Va en la rama del siguiente cambio de producto | hecho (2026-12-14) |

## `1.3.1` — Barrido de la Máquina y los Modelos locales

| Id | Tarea | Estado |
|---|---|---|
| T81 | Barrido de los leves que T58 y T59 dejaron en `mod/hooks/register.tsx` y sus tests: Descarga entre 59 min y 1 h; el test «sin modelos no hay fila»; la Máquina de 0 filas en la General y a pantalla completa; prueba de humo de `LEER_MAQUINA` y sus 19 `execve` | hecho (2026-12-14) |

## `1.4` — Procesos en segundo plano

| Id | Tarea | Estado |
|---|---|---|
| T60 | Árbol de procesos de la sesión: RAM (RSS), CPU y tiempo de cada proceso que cuelga de Claude Code (tareas en segundo plano, el `cargo` del check, servidores) y de los servicios conocidos aunque no cuelguen de ella (Ollama, `llama-server`, worker de `grun`, `gimg`, `gvoice`). Solo se muestran, no se paran (Q-183) | hecho (2026-12-15) |
| T61 | Pico de memoria y duración de cada tarea en segundo plano al terminar; el check en curso: qué paso corre, cuánto lleva y cuánto ocupa su carpeta | hecho (2026-12-16) |

## `1.4.1` — Barrido de los procesos en segundo plano

| Id | Tarea | Estado |
|---|---|---|
| T82 | Barrido de los 13 apuntes leves de T61 (trozos B y C y arreglos de B49-B50) en `mod/hooks/register.tsx` y sus tests, los de `pending.md`: entre ellos, el `du` doble de la misma carpeta y los pasos del check del proyecto anterior | hecho (2026-12-16) |

## `1.4.2` — Barrido de los apuntes del Mod

| Id | Tarea | Estado |
|---|---|---|
| T83 | Barrido de apuntes de `pending.md` sobre `mod/hooks/register.tsx` y sus tests: `/gvterm sesión` y `/gvterm máquina` con tilde (T57); test de los filtros de red de `LEER_MAQUINA` (T58); `duEnCurso` por generación y test de que el tope mata el `du` (T82); y que el test T57 de `grun.test.ts` no dependa de la carga (partirlo o subir solo su tope) | hecho (2026-12-16) |

## `1.5` — Ecosistema Galivelop

| Id | Tarea | Estado |
|---|---|---|
| T62 | Buzón de `gvsd` (`gvsd inbox --json`, `gvsd.inbox.1`): Peticiones y Avisos pendientes del repo de la sesión | hecho (2026-12-17) |
| T63 | Cola de `grun` (`<data>/queue.json`, `grun.queue.0`): en curso y en espera, con progreso y estimación; esperas y recursos ya salen de `grun status --json` | hecho (2026-12-17) |
| T84 | `/gvterm right` y `/gvterm bottom`: abren el Panel y dicen qué `/tui` falta para verlo a la derecha o sobre el prompt (el sitio lo decide Claude Code) | hecho (2026-12-19) |
| T64 | Servicios: si `gimg` corre, en qué puerto y desde cuándo (`gimg --json serve --status`); lo cargado y `gvoice`, a T85 | hecho (2026-12-19) |
| T85 | Qué tienen cargado `gimg` y `gvoice` (modelo, trabajo en curso), cuando lleguen las Entregas de `P-vmtr1n` y `P-k4f7q6` | pendiente |
| T65 | Vigilancia de `gvc`: el Bloque vigilado en curso y el último (modelo, tiempo, temperatura y swap máximos, enfriamiento, corte), leídos en vivo de sus `watch/*.jsonl` (Q-239 a Q-245) | hecho (2026-12-20) |
| T66 | Tareas programadas con su próxima ejecución (G9) | hecho (2026-12-20) |

## `1.5.1` — Barrido de los apuntes de T65 y T66

| Id | Tarea | Estado |
|---|---|---|
| T86 | Barrido de los apuntes leves de T65 y T66 en `mod/hooks/register.tsx` y sus tests, los de `pending.md`: `/proc/<pid>` reutilizado, `lleva()` a 19 columnas, reintentos sin `sh` o sin `/proc`, `bytesVig` con UTF-8 inválido, línea cortada en lectura parcial, `cuandoSalta` a más de 6 días, `encajeCron` en el cambio de hora, y los tests de `encajeCron` y `0 0 29 2 *` (retro de la 1.5.0, P5); y el mini a 80 columnas, que pierde «· en 4m» de las programadas (Q-258) | hecho (2026-12-20) |

## `1.6` — Historial, avisos y medidas para el flujo

| Id | Tarea | Estado |
|---|---|---|
| T67 | Muestras de máquina y procesos en un JSONL por sesión, con tope de tamaño y nunca subido (Q-184); gráficas pequeñas en el Panel | hecho (2026-12-22) |
| T68 | Avisos: RAM o disco bajos, temperatura alta, batería baja, contexto cerca del tope | hecho (2026-12-22) |
| T69 | Resumen por sesión (pico de RAM, temperatura máxima, duración del check) que `metrics.py` y `/gw-opt-ai` lean junto al gasto de tokens (Petición a Galivelop-workflow); gasto del día frente a la media en el Panel | hecho (2026-12-22) |
| T87 | Barrido de los 6 apuntes leves de `mod/hooks/register.tsx` en `pending.md`: `esLectura` con intermediario, `grunResumen` sin Peticiones ni `gimg`, `proximoVig = Infinity` sin reinicio, día del mes en la columna Tiempo del mini, `bytesVig` con U+FFFD, `gvc\|gdev` contra todo el `cmdline` (retro de la 1.5.1, P2) | hecho (2026-12-22) |
| T88 | El Mod pregunta el estado del servicio de imágenes a `gvig` y, si no está, a `gimg` (Q-297; el programa cambia de nombre en su 0.15.0) | pendiente |
| T89 | Regla de los AppImage: viven en `~/Desktop/galivelop-apps/` con el icono de su app (Petición `P-pead95`, Q-294) | hecho (2026-12-21) |

## `1.7` — Instalador

| Id | Tarea | Estado |
|---|---|---|
| T70 | Si el Mod instalado es el de la sesión o un `--plugin-dir` (G11); Temas aplicados por emulador (G12) | pendiente |
| T71 | La paleta ANSI como archivo de datos compartido, para galivelop-ade (su T10) | pendiente |
| T72 | Que el Instalador se actualice a sí mismo | pendiente |
| T90 | `grun` pasa a `gvrun` (Aviso A-b7j4xv de galivelop-runtime, sin alias): orden, `GVRUN_OLLAMA_URL`, ids `gvrun.status/0` y `gvrun.queue/…`, en el Mod, sus tests y los README; se hace cuando `gvrun` esté en `main` de galivelop-runtime (Q-298) | pendiente |
| T91 | Barrido de los 9 apuntes leves de `mod/hooks/register.tsx` en `pending.md` y margen de 30 s en dos tests del Mod ([ficha](tasks/T91.md); retro de la 1.6.0, P3 y P4) | hecho (2026-12-22) |
| T92 | Skill `gw-media-video` 0.3.1 y apartado «Motivo» en `docs/marca.md` ([ficha](tasks/T92.md); Petición `P-f1rq4g` de galivelop-social-manage) | pendiente |

## `2.0` — GVTerm como fuente de datos

| Id | Tarea | Estado |
|---|---|---|
| T73 | `gvterm status --json` con esquema versionado (`gvterm.status/1`): sesión, máquina y procesos, para galivelop-ade, galivelop-watch o el evaluador; contrato público, por eso sube el número mayor | pendiente |
| T74 | Windows a la par en las medidas de máquina y procesos (pruebas de la persona) | pendiente |

## Ideas

Mejoras sin versión ni id todavía; cuando se decide hacer una, pasa a una versión con su `T<n>`.

- macOS en el Instalador y en los Temas (sin Mac donde probarlo, Q-185).
- Temperaturas y memoria de los fine-tunes de galivelop-forge: bloqueada hasta que forge tenga `TrainingRun` y `grun`
  exista (Q-240, Q-245; hoy forge no lanza ejecuciones).
