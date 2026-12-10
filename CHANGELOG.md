# Cambios

Una entrada por versión; lo que trae cada una está en [`docs/roadmap.md`](docs/roadmap.md).

## 1.0.8 — Arreglos de la 1.0.7 (en curso)

- La versión sube a 1.0.8.
- T47: al cambiar un marketplace `gvterm` de otra fuente, el Mod se repone en cada ámbito en que estaba y desactivado si lo estaba, y «Actualizar» pone al día cada instalación; antes de sustituir un marketplace de carpeta se avisa; un `plugin.json` ilegible da un error con su ruta en vez de «no publicada».

## 1.0.7 — Recursos de marca del Instalador

- La versión sube a 1.0.7.
- T42: el check del CHANGELOG compara solo los paquetes del workspace en `installer/Cargo.lock`; una dependencia por ruta o un `[patch]` local ya no lo hace fallar.
- T43: los paquetes del Instalador (AppImage, deb y NSIS) llevan `licencias/` con los avisos de las crates (generados al empaquetar con cargo-about 0.9.3), las tres fuentes OFL, Skia y la licencia propia.
- T40: el Instalador y sus paquetes llevan el monograma GVT aprobado en vez del provisional: iconos de Linux (32, 64, 128 y 512), `.ico` del exe y del instalador, y cabecera y lateral propios en el instalador de Windows.
- T45: la prueba `un refresco no espera al sondeo` del Mod espera hasta 4 s en vez de 300 ms y deja de fallar a veces sin motivo.
- T46: el Instalador ya no dice «al día» con el Mod viejo (0.3.0) cuando el marketplace `gvterm` del equipo venía de otra fuente: el estado ofrece «Actualizar» (sin tocar nada al leerlo) y el botón lo cambia por el de GitHub y reinstala el Mod si estaba puesto, dejándolo como estaba si algo falla a medias.

## 1.0.6 — Arreglos de la 1.0.5

- La versión sube a 1.0.6.
- `scripts/check_changelog.py` exige la entrada también con HEAD separado (el `pre-push`) si una única rama local
  `version/*` apunta a él, compara los paquetes propios de `installer/Cargo.lock` y reutiliza `workspace_version` de
  `scripts/check_tag_version.py` (T39).

## 1.0.5 — Arreglos de la 1.0.4

- `scripts/limpiar.py` no borra un `target.borrando-<pid>` cuyo proceso sigue vivo y, si el repo principal no tiene
  `scripts/limpiar.py` (submódulo, repo bare), apunta el temporizador al propio; tests de umbral que no dependen del
  sistema de archivos (T38).
- `scripts/check_changelog.py` exige en una rama `version/X.Y.Z` que `installer/Cargo.toml` y
  `mod/.claude-plugin/plugin.json` lleven `X.Y.Z`, para que el tag no falle por una versión sin subir; la versión
  sube a 1.0.5 (T38).
- El aviso de `/gvterm mini` cuando otro mod impide cerrar el Panel dice qué pasó: «No se pudo cerrar el Panel de
  GVTerm (otro mod lo impide): el resumen no se ha puesto.» (Q-153).

## 1.0.4 — Arreglos de la 1.0.3

- El Instalador reconoce el Mod puesto a mano y el «Detalle» dice el `PATH` que usa (T36).
- `scripts/limpiar.py` aparta `installer/target` con un renombrado antes de borrarlo y lo devuelve si cargo lo toma en
  ese momento; mide el tamaño como `du` (sin contar dos veces los hard links); la unidad de `systemd` cita la ruta,
  corre con `Nice=19` e `IOSchedulingClass=idle` y apunta siempre al repo principal, no a un worktree (T37).
- `scripts/check_changelog.py` exige también la entrada en las ramas de arreglos (`version/X.Y.Z`), con las tareas
  hechas de su sección del roadmap (retro de la 1.0.4, R1).

## 1.0.3 — Limpieza del disco

- El Instalador abierto desde el escritorio (doble clic en el AppImage) encuentra `claude` en `~/.local/bin`, donde lo
  deja el instalador oficial aunque el escritorio no lo tenga en el `PATH` (T35).
- `scripts/limpiar.py` vacía `installer/target` cuando pasa de 4 GB (si cargo no lo usa), borra los `/tmp/gw-*` de
  más de un día, los worktrees huérfanos y los scratchpads de Claude de más de 7 días; `--simular` lo dice sin borrar,
  e `instalar` lo deja corriendo a diario con un temporizador de `systemd --user` (T34).
- `installer/target` crece menos: las dependencias se compilan sin información de depuración y los 8 tests de
  integración con el arnés normal van en un solo binario (`installer/app/tests/integracion/`); tras un
  `cargo test --workspace` limpio pasa de 5,6G a 1,9G, con los mismos 158 tests (T34).

## 1.0.2 — Barrido del Mod

- El Panel coge la temperatura más alta cuando hay varios sensores, y la forma del id de tarea vive en un solo sitio
  (T32).
- El ámbito de una tarea se reconoce también cuando el último commit nombra varios ids, y las compactaciones vuelven a
  0 tras `/clear` (T32).
- `/gvterm mini` ya no reabre el Panel, y si no puede cerrarlo lo dice en vez de dar el resumen por puesto (T32).
- Los Modelos de IA locales se reconocen también con heredoc, `<<<` y comentarios dentro de `$(…)` entre comillas
  (T32).
- La Línea de estado se corta con «…» por debajo de 31 columnas, y las paletas de los Temas se comprueban contra
  `docs/marca.md` (T32).

## 1.0.1 — Arreglos de las pruebas manuales

- Si falta `git`, el Instalador lo dice en una línea en vez de volcar la orden entera, y el detalle de una orden que
  falla se recorta (T29).
- Las órdenes `claude` del Instalador tienen plazo, con un error legible al pasarse; arrancan en la carpeta personal y
  se paran al cerrar la ventana, así que el AppImage ya no se queda vivo (T29).
- La Línea de estado quita trozos enteros cuando no cabe y conserva siempre el estado, la rama (acortada con «…») y
  los % de límites (T30).
- Un shell que acaba con un código de salida distinto de 0 sale como «✗ falló», y una fila sin inicio conocido muestra
  «—» en vez de `0s` (T30).
- Los emojis y los caracteres CJK miden su ancho real: el Siguiente paso y las tablas se cortan con «…» y sin huecos
  (T30).
- La ventana del Instalador no baja de 400×360 px, para que la cabecera no se monte (T31).

## 1.0.0 — MVP

- Primera versión publicada: el README trae las descargas del Instalador por sistema, y el Instalador y el Mod pasan
  a la 1.0.0 (T14).
- El Instalador se rehace en Rust con Freya, sin Tauri, React, Node ni Playwright; sus paquetes (AppImage, deb y
  NSIS) salen de cargo-packager y el aviso sin GPU es nativo (T25).
- El Instalador sigue el tema claro u oscuro del sistema también en Linux, donde winit no lo informa (T26).
- Probados a mano en Linux y Windows reales el Instalador, los Temas y el Mod (T13).
- Los Modelos de IA locales reconocen más formas de usarlos (tras `timeout`, `env`, `nice` o `sudo` con opciones, `--think`, `OLLAMA_HOST` sin host o en IPv6), no cuentan el texto de un heredoc ni pierden un prompt que empieza por `<`, y sus filas aguantan un sondeo fallido (T24).

## 0.3.0 — Saber qué se espera

- La tabla del Panel pasa a «SEGUNDO PLANO»: además de los subagentes lleva los shells, monitores, workflows y tareas
  programadas, con su aviso al terminar, y el trabajo de un subagente sale con «↳ » (T10).
- El Panel se abre a ventana entera con `/gvterm full`, y `/gvterm mini` pone un resumen de una fila sobre el prompt.
  Las columnas de la tabla miden su texto más largo, con las cifras a la derecha, y cada trabajo muestra su estado
  real (T21).
- La Línea de estado dice qué espera la sesión: un permiso (con su herramienta), una pregunta, un diálogo, el límite de
  uso con la hora a la que vuelve, o el trabajo en segundo plano que sigue en marcha (T11).
- `/gvterm-full` y `/gvterm-mini` salen al autocompletar; sin pantalla completa, `full` lo dice y abre el Panel donde
  quepa, y el mini y el Panel nunca están a la vez (T22).
- En un repo con Galivelop-workflow, el Panel muestra FLUJO: el siguiente paso, las preguntas abiertas, las
  compactaciones frente a su presupuesto, las líneas desde la última revisión y los modos (T12).
- Los Temas de terminal fechan y dan fuente de los límites de cada emulador, y el generador da un error claro si no puede escribir un tema (T19).
- El CI sale en rojo si un pull request a una rama de versión cambia código sin un commit de revisión (`Findings:`)
  (T20).
- La tabla del Panel muestra los Modelos de IA locales cargados en Ollama, llama.cpp (`llama-server`) o LM Studio, con
  su modelo y, si la sesión los usó desde un shell, el prompt o la orden y «● trabaja» mientras dura; no cuentan como
  trabajo de la sesión (T23).

## 0.2.0 — Lenguaje y marca en el Mod

- El Mod habla como el glosario: el Subagente acabado dice «terminado», la Sesión libre «lista», el rótulo «Gasto»
  pasa a «Coste», la columna «EQUIPO» a «MÁQUINA», «sin subir» va en ámbar y la Tarea en curso solo muestra ids de
  tarea (T8).
- El Mod usa la paleta Galivelop, oscura o clara según el tema de Claude Code; las Etiquetas de herramienta van en
  alga (la que falla, en magenta con ✗) y todo color de Estado lleva su icono (T9).
- El test de marca del Instalador cierra huecos: más propiedades CSS prohibidas, estilos en línea desde el código,
  cada token atado a sus colores y toda unidad de longitud (T16).
- La medida de la pantalla del Instalador falla con los errores de JavaScript, conserva el sandbox de Chromium
  salvo como root o en un contenedor y explica qué hacer si Python no ve Playwright (T17).
- El Mod muestra el nombre del repo como Proyecto también cuando la sesión está en un worktree (T18).

## 0.1.0 — Instalador

- El repo se parte en `mod/`, `installer/` y `themes/`; el check falla si a una rama `version/X.Y.0`, o a su PR a
  `main`, le falta su entrada en este archivo (T4).
- Temas de terminal Galivelop, oscuro (por defecto) y claro, para Konsole, Kitty, Alacritty, Ghostty, GNOME
  Terminal y Windows Terminal, generados desde una sola paleta; sin probar aún en pantalla (T5).
- La temperatura de la Máquina también sale de `coretemp` (CPU Intel) y `radeon` (GPU AMD antiguas) (T15).
- Núcleo del Instalador: detecta los Emuladores de terminal, instala y actualiza el Mod con `claude plugin`, compara
  la versión instalada con la publicada y aplica o quita los Temas marcados (T6).
- Interfaz del Instalador con Tauri v2 y la marca Galivelop, para Linux y Windows, con paquetes generados al
  publicar un tag `vX.Y.Z`; el icono «GVT» es provisional (T7).

## 0.0.0 — Diseño (no se publica)

- Flujo de trabajo Galivelop-workflow v0.10.1 (T1).
- Glosario, decisiones en `docs/adr/` y roadmap de la 0.0 a la 1.0 (T2).
- Marca de Galivelop Terminal en `docs/marca.md`; los colores de Estado pasan a ámbar y magenta (T3).
