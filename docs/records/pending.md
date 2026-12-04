# Pendiente

Lo que queda abierto; la bitácora solo apunta aquí. Se añade y se quita en este archivo.

## Pendiente

- T6 (revisión del bloque 2, leve): GNOME Terminal hace `reset -f` del perfil antes de `dconf load`; si `load` falla, `list` y `default` apuntan a un perfil vacío hasta quitar el Tema. Arreglo: `load` primero y luego `reset` de las claves que sobran del otro modo.
- T6 (revisión del bloque 2, leve): `dconf read` da el valor efectivo, también el de una base del sistema (`/etc/dconf/db`); si la distribución fija `list` o `default`, quitar hace `write` en vez de `reset` y deja en la base del usuario una clave que no tenía. Arreglo: guardar «sin valor» cuando la clave no es del usuario (`dconf dump` de la carpeta).
- T6 (`ejecutor.rs`): `ejecutar_con_entrada` ignora cualquier error al escribir la entrada estándar, no solo `BrokenPipe`; devolver los demás como `ErrorEjecutar::Io`, y también el pánico del hilo.
- T7/T13 (Windows Terminal): solo se fija `profiles.defaults.colorScheme`; un `colorScheme` propio de un perfil de `profiles.list` sigue mandando y ahí no se verá el Tema. Avisarlo en la interfaz.
- T6 (test): el `dconf` falso de `aplicar.rs` ignora las cabeceras `[sección]` distintas de `[/]`; un Tema con subsecciones pasaría el test aunque se cargara mal.
- T6 (revisión del bloque, leve): `copias.rs` `guardar` usa `is_file()`; si `kitty.conf` o el `config` de Ghostty es un enlace simbólico roto, se apunta `existia=false`, la escritura crea el destino del enlace y quitar borra el enlace de la persona. Arreglo: `symlink_metadata` y `ConfigIlegible` ante un enlace roto, o apuntar el enlace y recrearlo.
- T6 (revisión del bloque, leve): `plugin.rs` `version_de_plugin_json` traga con `.ok()?` un `plugin.json` ilegible o roto del clon del marketplace y da «no publicada»; debería dar `ErrorMod::Io`/`Json` con la ruta y dejar `None` solo cuando falta `version`.
- T6 (Alacritty): `general.import` recibe la ruta absoluta de esta máquina; con el `alacritty.toml` en unos dotfiles compartidos se rompe en otro equipo. Escribir `~/…` cuando cuelga de la carpeta personal.
- T6 (Kitty, Ghostty): en una configuración con finales CRLF, la línea añadida lleva solo LF (quitar lo devuelve igual byte a byte). Usar el final de línea del archivo.
- T6 (test): `copias_de_instalaciones_distintas_no_se_pisan` solo compara las claves; aplicar en la instalación del sistema y en la flatpak y comprobar que las dos copias conviven.
- T7 (interfaz): quitar el Tema devuelve la copia original (Q-57) y pierde lo que la persona editó después de aplicar; avisarlo en la pantalla antes de quitar.
- T6 (Mod, Windows; T13): `EjecutorSistema` lanza `claude` con `Command::new`, que en Windows no encuentra `claude.cmd` (Claude Code instalado con npm); comprobar en Windows y, si falla, buscar también `.cmd`.
- T6 (detección): Windows Terminal sin paquete (scoop, portable) guarda su configuración en `%LOCALAPPDATA%\Microsoft\Windows Terminal`; la detección solo mira las carpetas `Packages` de la versión estable y la Preview.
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
- T5 (revisión, leve): `themes/README.md` y `scripts/build_themes.py` no fechan ni dan fuente de datos que caducan: versión de Alacritty que admite `[general] import`, Konsole 26.04.3 y los límites de Konsole y Windows Terminal.
- T5 (revisión, leve): los pasos de GNOME Terminal no dicen cuál de los identificadores es el perfil nuevo (se puede sobrescribir otro) ni que haya que elegirlo después.
- T5 (revisión, leve): `themes/README.md` dice que ningún tema cambia la tipografía, pero el `.profile` de Konsole (`Parent=FALLBACK/`) pierde la fuente propia.
- T5 (revisión, leve): `themes/README.md` copia a mano `#6c5ce7` sin test que lo ate a la marca.
- T5 (revisión, leve): `themes/README.md` solo está en español; falta `## English`.
- T5 (revisión, leve): `scripts/build_themes.py` acaba en `IsADirectoryError` si hay una carpeta donde va un tema; capturar `OSError`, dar la ruta y probarlo.
- T5 (revisión, leve): con `core.autocrlf=true`, `--check` y los tests saldrían en rojo (sin probar en Windows); `themes/** text eol=lf` en `.gitattributes`.
- T5 (revisión, observación): los pasos no avisan de que colores ya puestos en Alacritty, Kitty o Ghostty pueden imponerse al tema (sin probar); no hay versión mínima de Python declarada (`tomllib` pide 3.11).
- T15 (otra máquina, lo comprueba la persona en T13): `coretemp` y `radeon` solo están probados con un test; verlos en un equipo con CPU Intel y otro con GPU AMD antigua.
- T5 (observación): en `scripts/test_build_themes.py`, un error dentro de `Formats.each()` sale como `RuntimeError: generator ignored GeneratorExit` y tapa el motivo.
- T7 (revisión del paso 2, leve): la lista `apt` de `ciInstall` no lleva fecha ni fuente (requisitos de Tauri v2 en Linux) y quizá sobran `librsvg2-dev`, `libxdo-dev` y `libayatana-appindicator3-dev` sin bandeja; corre en cada push sin caché.
- T7 (revisión del paso 2, leve): `installer/npm.sh` no mira `package.json` en el sello de instalación (solo `package-lock.json`), no carga nvm/fnm/volta y no hay `engines.node`; en Windows depende de Git Bash, sin probar (T13).
- T7 (revisión del paso 2, leve): el `icon.ico` provisional declara 256x256 con un PNG de 128x128; se rehace con el icono provisional del paso 5 (`tauri icon`).
- T7 (revisión del paso 2, leve): la versión `0.0.0` está a mano en `tauri.conf.json`, `package.json` y Cargo (REVIEW.md «Un dato, un sitio»); `tauri.conf.json` puede tomarla de Cargo.
- T7 (revisión del paso 3, leve): un pánico en `aplicar` o `quitar` de un Emulador aborta el `spawn_blocking` y se pierden los resultados de los demás (`tarea_interrumpida`); `catch_unwind` no sirve con `panic = "abort"` en release, así que se queda como está salvo que aparezca un pánico real.
- T7 (revisión del paso 3, leve): `parsear_semver` acepta `1.0.0+`, `1.0.0+a+b` y `1.0.0-01`, y compara como texto un identificador numérico que desborda `u64`; validar o usar la crate `semver`.
- T7 (revisión del paso 4A, leve): el test de medidas de `base.css` deja pasar longitudes negativas y unidades distintas de px/rem/em, y `opacity: 0.6` está sin token (`--opacidad-inactivo`).
- T7 (revisión del paso 4A, leve): el test de marca no ve `clip-path` que no sea `polygon(`, `filter`, `mask` ni `scroll-behavior`.
- T7 (revisión del paso 4A, leve): el test de estilos en línea no ve `el.style.x`, `setAttribute('style'`, `{...props}` ni `dangerouslySetInnerHTML`, ni los `.ts`.
- T7 (revisión del paso 4A, leve): `PERMITIDOS` es un conjunto global; cambiar un token por otro color permitido pasa. Atarlo en un mapa token → [claro, oscuro].
- T7 (revisión del paso 4A, leve): `--alga` claro y `--estado-fallo` oscuro sobre `--plano` dan 4,33 y 4,48:1 (menos de 4,5:1); no usarlos sobre `--plano` o ajustarlos, con un test de contraste de los pares usados.
- T7 (revisión del paso 4A, leve): los textos `marcha.*` usan `…`, que `docs/marca.md` no admite entre los símbolos; ponerlo en marca.md o usar `...`.
- T7 (revisión del paso 4A, leve): `csp` y `devCsp` de `tauri.conf.json` repiten la cadena entera (REVIEW.md «Un dato, un sitio»).
- T7 (revisión del paso 4A, leve): `font-variant-caps: all-small-caps` con JetBrains Mono sale sintetizado (~8 px efectivos con 12 px); mirarlo en T13.
- T7 (revisión del paso 4A, leve): `GLOSSARY.md` no da el texto inglés de pantalla de Instalador, Emulador de terminal, Tema ni Mod; `textos.ts` usa «Terminal emulator», «Theme» y «Terminal themes».
