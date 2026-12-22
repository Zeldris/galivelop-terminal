# Registro de pruebas manuales

Sesión de pruebas del 2026-12-06, sobre `main` en la `v1.0.0` (rama `version/1.0.0`), en la Steam Deck (Linux, Wayland).
Sirve para sacar fallos y arreglarlos todos juntos (T27 y lo que salga).

**Estados:** `[ ]` pendiente · `[x]` probado y bien · `[!]` probado, falla (con su hallazgo H<n> abajo) · `[~]` probado a medias · `[-]` no se puede probar aquí (lo hace la persona).

**Quién prueba:** *Claude* maneja la terminal (`tmux send-keys` / `capture-pane`) y las capturas de pantalla; *Persona* es lo que pide ojo humano o un dispositivo que Claude no ve.

## Cómo se prueba aquí (trampas ya conocidas)

- **Terminal:** `tmux new-session -d -s gvt -x 140 -y 50 -c "$PWD" "claude --plugin-dir $PWD/mod"`, `tmux send-keys` y `tmux capture-pane -p`; el ancho con `tmux resize-window -x N -y M`. No escribir nada en el prompt salvo `/gvterm…`: cualquier otro texto se manda al modelo y gasta cuota. Una carpeta nueva pide confianza (`Down`, `Enter`).
- **Matar procesos:** nunca `pkill -f` ni `pgrep -f` con un patrón que aparezca en el propio comando (mata el comando). Usar `pkill -x`, o recorrer `/proc/<pid>/cmdline`.
- **Instalador:** `bash installer/cargo.sh run -p gvterm` (dentro de `gvterm-dev`; el binario pide glibc 2.44 y no corre en la Deck). Captura con `spectacle -b -n -f -o <ruta>.png` y se lee con Read. El contenedor tiene `git` instalado a mano con `pacman`.
- **Instalador como lo abre la persona:** el escritorio no lleva `~/.local/bin` en el `PATH` (H14). Se lanza con su entorno: `env PATH="$(tr '\0' '\n' < /proc/$(pgrep -x plasmashell)/environ | sed -n 's/^PATH=//p')" <AppImage>`.
- **Modelos locales:** hay un servidor real en `11434` sin modelos. Para probar con falsos, `OLLAMA_HOST=127.0.0.1:11435` y servidores en 11435 (Ollama, `/api/ps`, con `size`, `size_vram` y `expires_at` en cada modelo), 8080 (llama.cpp, `/v1/models`) y 1234 (LM Studio, `/api/v0/models`, con `state: loaded`).
- **Reabrir la sesión probada:** `claude --continue` abre la conversación más reciente de la carpeta, que puede ser la del agente que prueba: usar `claude --resume <id>` o, si pasó a segundo plano, `claude attach <id>` (el id sale en `ps`, `--session-id`).
- **La sesión probada sigue el flujo:** su gancho `Stop` le pide la bitácora y el push, y puede hacer commits con los cambios que haya sin subir. Subir lo propio antes de mandarle prompts, y acabar cada prompt con «ni commits, ni bitácora».
- **Ventana del Instalador:** se cierra con un script de KWin (`closeWindow` sobre `workspace.windowList()`); para pulsar o redimensionar, AppImage por X11 (`env -u WAYLAND_DISPLAY`) y `xdotool … --window`. GNOME Terminal se prueba con `dbus-run-session` y `HOME`/`XDG_RUNTIME_DIR` temporales; al acabar, matar los portales que arranque ese bus.
- **Config del flujo:** el gancho rechaza comandos que nombren su archivo de configuración entero; usar `config.py get`.

## A. Base automática

- [x] A1 `claude plugin validate .` (avisos, sin errores). Claude
- [x] A2 `claude plugin validate mod` (avisos, sin errores). Claude
- [x] A3 `claude plugin test mod`: 153 tests en verde. Claude
- [x] A4 `bash installer/cargo.sh test -q --workspace`: en verde (80 en el núcleo). Claude
- [x] A5 `python3 -m unittest discover -s scripts`: 62 tests en verde. Claude
- [x] A6 `python3 .claude/gw/scripts/ci-local.py --validate` y `python3 scripts/check_changelog.py`: 3 workflows válidos (sin `actionlint` instalado); el changelog no exige nada fuera de rama de versión. Claude
- [x] A7 `cargo clippy --workspace --all-targets -- -D warnings` y `cargo fmt --all --check`: ambos en verde (vía `installer/cargo.sh`). Claude

## B. Mod en la terminal (Claude Code con `--plugin-dir mod`)

### Carga y Línea de estado
- [x] B1 El mod carga y aparece la Línea de estado (proyecto, rama, `✓ lista`, modelo, límites, CPU/GPU, `/gvterm`). Claude
- [x] B2 Con Haiku y un prompt largo: `✓ lista` → `● trabajando` (unos 4 s) → `✓ lista`, y el `ctx` aparece tras la primera respuesta. Claude
- [~] B3 Con el diálogo de permiso abierto la Línea de estado desaparece (Claude Code ocupa su sitio): no se puede ver si dice «espera» (H6). Claude
- [~] B4 Igual con `AskUserQuestion`: sin Línea de estado mientras la pregunta está abierta (H6). Claude
- [!] B5 Con un `sleep` en segundo plano sale `● espera: 2.º plano` y vuelve a `✓ lista` al acabar, pero mientras dura faltan proyecto, rama, `ctx`, `semana` y la temperatura de GPU (H7). Claude
- [~] B6 Con la semana al 94 % sale el toast «Límite semana al 94 %; se reinicia en 17h49» y los colores cambian por nivel (5 h al 63 % en ámbar, semana al 94 % en rosa). No se vieron el nivel bajo ni el 100 %: dependen de la cuenta real. Claude
- [x] B7 Temperatura CPU/GPU: salen con `k10temp` y `amdgpu` de la Deck y cambian entre capturas (52°→79°). Claude
- [x] B8 Con dos prompts seguidos el toast del límite sale una vez (0 apariciones tras el segundo). Claude

### Panel `/gvterm`
- [x] B9 `/gvterm` abre el Panel con SESIÓN, USO, LÍMITES, MÁQUINA y FLUJO. Claude
- [x] B10 `/gvterm` otra vez lo cierra («Panel de GVTerm cerrado»): alterna abrir y cerrar. Claude
- [x] B11 `/gvterm full` fuera de la pantalla completa: «La ventana entera pide la pantalla completa de Claude Code: Panel de GVTerm abierto donde cabe», y el Panel se abre. Claude
- [x] B12 `/gvterm mini`: «Resumen de GVTerm sobre el prompt» y una fila `✓ lista │ $0.00 … [-]` sobre el prompt; repetido, «Resumen de GVTerm quitado». Claude
- [x] B13 Al escribir `/gvterm-` salen `/gvterm-full`, `/gvterm-mini`, `/gvterm-lang` y `/gvterm`, cada uno con su descripción. Claude
- [x] B14 `mini` con el Panel abierto: cierra el Panel y pone el resumen (T22). Falta ver la otra mitad: abrir el Panel con el mini puesto debe quitar el mini. Claude
- [x] B15 Anchos a 160, 120, 96, 80, 70 y 50 columnas (`tmux resize-window`): 4 columnas a 120 o más; a 96 y 80, dos y dos; a 70 y 50, una; la rama se recorta con `…` y no se corta nada. Claude
- [x] B16 Cerrar con la `✕` del recuadro. Persona (ratón) Visto bien por la persona con el AppImage de la 1.0.3 (2026-12-07).
- [~] B17 SESIÓN: Proyecto, Rama, Tarea, Repo y Modelo bien; `✚1 sin commit` y, en un worktree por delante de `origin/main`, `↑17 sin subir` (cuadra con git). El color ámbar no se comprobó. Claude
- [x] B18 En un worktree `T99-prueba` el Proyecto sigue siendo `galivelop-terminal`, no el nombre de la carpeta. Claude
- [x] B19 USO: tras una respuesta real salen Contexto ▰▰▱▱▱▱ 28 %, Tokens 47k/167k, Coste $0.11 y Caché ✓ 1h00; antes de ella, «—» y $0.00. Claude (la respuesta fue un `clear` mío mandado al prompt por error)
- [x] B20 LÍMITES: 5 h y semana del Panel (75 %, 96 %, con barras y «↻ tiempo») coinciden con la Línea de estado. Claude
- [x] B21 MÁQUINA: CPU y GPU iguales a la Línea de estado; Agentes «ninguno» sin agentes. Claude

### FLUJO (T12)
- [x] B22 Siguiente paso se lee de `docs/handoff.md` (sin los acentos graves) y se recorta con `…` a 140, 80 y 50 columnas; a 50 los modos salen de la fila de abajo, como pide el diseño (se quitan desde el final los trozos que no caben). Claude
- [x] B23 Preguntas abiertas: `questions.py add` pasa de `✓ 0` a `◌ 1 · Q-140`; `answer` vuelve a `✓ 0` (refresco de hasta 30 s). La pregunta de prueba se quitó. Claude
- [x] B24 Compactaciones frente a presupuesto: sin presupuesto `0`; con «Presupuesto de compactaciones: 2», `0/2` en verde; con 0, `0/0` en ámbar; tras un `/compact` real (Haiku), `1/0` en rosa. Claude
- [x] B25 Revisión pendiente: `331 l.` cuadra con `git diff --numstat` desde el último `Findings:`; un commit de 3 líneas en una rama temporal la sube a `334 l.`, y la marca con su SHA añade `✓ marca`. Claude
- [x] B26 Modos: con `mode.py set` (lo que corre `/gw-mode`), `preguntas: restrictivo` y, sin `careful`, solo `preguntas: guía`; devueltos como estaban. Claude

### Tabla de trabajo en segundo plano (T10, T23, T24)
- [x] B27 Subagente en marcha aparece con `● trabaja`, tokens, tiempo y coste; al acabar sale `✓ terminado` y la fila se oculta a los 30 s (medido: terminado a 47 s, sin fila a 77 s). Su shell hijo sale debajo con `↳` y acaba en `○ acabó`. Si el subagente termina con el hijo aún en marcha, su fila se oculta igual y el `↳` queda huérfano hasta que el aviso del hijo lo despierta (H8). Claude
- [x] B28 Shell en segundo plano (`run_in_background`): `sleep 20; exit 3` sale como `shell ● trabaja`, pasa a `✗ falló` a los 20 s y la fila se va unos 30 s después. Claude
- [x] B29 Monitor: sale como `monitor ● trabaja` mientras dura el bucle (24 s) y luego `✓ terminado`; la fila se va unos 30 s después. Claude
- [~] B30 Tarea programada (`CronCreate`, cada minuto): sale `programada ◌ programada ↻ en 7s` con la cuenta atrás, y al borrarla con `CronDelete` la fila se va en el acto. Tras el primer disparo la columna se queda en `↻` sin la próxima hora durante el resto de disparos (H9). Claude
- [~] B31 Registro propio entre sesiones (ADR 0004). Con `/exit` → «Exit and stop tasks» y `--continue`, la tabla sale vacía (el shell se paró; Claude Code se lo dice al modelo) y no queda fila fantasma. Con «Move to background and exit» y `claude attach <id>`, el shell acabó estando fuera (salida -1, cortado) y su aviso crea una fila desconocida con el texto del aviso, `✓` y `0s`, que se va a los 30 s (H10). No se vio una fila que siga viva al volver: con el panel lateral, a 220 columnas, faltan las columnas Tipo y Estado. Claude
- [x] B32 Modelos de IA locales (T23): con servidores falsos de Ollama (`OLLAMA_HOST` en otro puerto), llama.cpp (8080) y LM Studio (1234, solo el modelo `loaded`) salen cuatro filas en SEGUNDO PLANO con «◌ reposo», y desaparecen al parar los servidores. Falta con un modelo real cargado y su uso. Hay un Ollama real en `11434` sin modelos. Persona Visto bien por la persona con el AppImage de la 1.0.3 (2026-12-07).
- [x] B33 `usoIA`: `ollama run`, `--think`, `timeout 60 ollama …`, `env X=y ollama …` (T24). Con un Ollama falso en 11435 (`falso:1b` en `/api/ps`) y un `ollama` falso que tarda 12 s, los cuatro pasan la fila de `◌ reposo` a `● trabaja` con su prompt («di hola»…) y vuelven a `◌ reposo`. Claude
- [x] B49 T61: un shell largo en segundo plano enseña su RAM en la celda Tokens y, al acabar, `pico …` (y el aviso de fin lo lleva). Con un `cargo` en distrobox, su RAM entra en la tarea. Visto en la Deck (2026-12-16): 313 MiB y `pico 313 MiB`; con `perl` en distrobox, 1.0 GiB y `pico 1.0 GiB`. Falló al principio (con bash, `podman exec` llega pegado) y se arregló. Con `perl`, no con `cargo`; el aviso de fin no se miró. Claude
- [x] B50 T61: con un `git push` (o `bash .claude/gw/scripts/check.sh`) en marcha sale `Check n/N · paso · 40s de 2m10 · 3.6 GiB` en la Vista Procesos y en la General, el paso cambia, la carpeta se actualiza como mucho una vez por minuto y la fila se va al acabar el check; con poco ancho pierde nombre y carpeta; en inglés dice «of». Visto en la Deck (2026-12-16) con `check.sh`, a 160, 140 y 56 columnas; el tope de una medida por minuto no se cronometró. Claude

### Idioma y marca
- [x] B34 `/gvterm-lang en` y `/gvterm-lang es` cambian todo el Panel y la Línea de estado; `en` sigue tras reiniciar la sesión. El Siguiente paso de la bitácora queda en su idioma, como es de esperar. Claude
- [x] B35 `/gvterm-lang xx` da «Unknown language "xx". Use /gvterm-lang es or /gvterm-lang en.» (en el idioma activo). Claude
- [x] B36 Textos del glosario (T8): «terminado», «Coste», «MÁQUINA» en el Panel (vistos en B27-B30). Claude
- [x] B37 Paleta oscura y clara de la marca (T9). Persona (a ojo) Visto bien por la persona con el AppImage de la 1.0.3 (2026-12-07).
- [x] B38 Sin emojis ni exclamaciones: en las cadenas de `mod/hooks/register.tsx` solo hay `✓`, `✗` y `✚` (símbolos de texto del diseño, sin selector de emoji) y ninguna `!` o `¡` en un texto. Claude

### Responsive y datos a la vista (terminal)
- [x] B39 Panel a 160, 120, 96, 80, 70 y 50 columnas (ver B15). Claude
- [~] B40 Alto de ventana bajo: a 20 filas el Panel se corta tras la cabecera de FLUJO y a 12 deja solo SESIÓN y Proyecto, sin aviso de que falta lo demás (H4); no pisa el prompt ni la Línea de estado. Claude
- [!] B41 Línea de estado: entera a 130 columnas; a 120 pierde el nombre de la rama y el % de la semana; a 100, también CPU y GPU; a 80, 60 y 40 recorta cada trozo a ciegas («✓ li», «Sonne», «5 »), sin números (H3). Claude
- [~] B42 `/gvterm mini` a 100, 60 y 40 columnas: alterna («Resumen quitado»); a 40 el aviso baja de línea y cabe. Pero a 60 el resumen no se ve tras abrirlo y quitarlo, y el contenido es solo «✓ lista │ $0.00» (sin límites ni rama): se anota para T28 (G13). Claude
- [~] B43 Tabla de segundo plano con 10 o más filas (12 modelos de un Ollama falso): a 140×50 salen las 12; a 140×30 salen 6 y a 80×50, 8, sin decir que faltan (como H4). El recuadro no se rompe. A 80 columnas, Tipo y Estado pierden la palabra y queda solo `◌`. Claude
- [~] B44 Nombres largos y caracteres anchos. Rama de 59 caracteres con tildes, CJK y 🚀: en el Panel se acorta con `…` en medio y la columna sigue alineada a 140, 80 y 50; en la Línea de estado se come el resto de la línea (H3). Siguiente de 300 con CJK y 🚀: a 50 se corta con `…`, pero a 140 y 80 se corta sin `…` y deja un hueco antes del borde (H11). No se probó el modelo de 50 (no se puede elegir el nombre). Claude
- [x] B45 Sin repo git: Proyecto con el nombre de la carpeta, Rama, Tarea y Repo en «—», sin errores; la Línea de estado omite la rama. Claude
- [x] B46 Sin bitácora ni config del flujo: la columna FLUJO no sale. Claude
- [x] B47 Con `NO_COLOR=1` el Panel y la Línea de estado salen sin un solo código de color y se leen por símbolo y palabra. Con `TERM=xterm-16color` y sin `COLORTERM` (en `tmux`, sin probar en una consola de 16 colores real) solo usa colores básicos: en tema oscuro, blanco (`37`/`97`), verde, amarillo y rojo; con `theme: light`, negro (`30`) y azul (`34`), así que no hay blanco sobre blanco. Claude
- [x] B48 Local con modelo real y su uso: Tokens, Tiempo y Coste de las filas locales (hoy salen vacíos). Persona Visto bien por la persona con el AppImage de la 1.0.3 (2026-12-07).

## C. Instalador (ventana Freya, `galivelop-terminal`)

### Arranque y ventana
- [x] C1 `bash installer/cargo.sh run -p gvterm` compila y abre ventana (solo corre dentro de `gvterm-dev`: el binario pide glibc 2.44 y la Deck no la tiene, H2; el AppImage de la release sí corre en la Deck, y con él se prueban los Temas con `HOME=<carpeta temporal>`). Claude
- [x] C2 Captura de la ventana: no sale en blanco; cabecera con marca, botón ES/EN, bloque del Mod y fichas de Temas. Claude (captura con `spectacle -b -n -f`)
- [x] C3 Tamaño mínimo y redimensionado: nada se corta. Persona Visto bien por la persona con el AppImage de la 1.0.3 (2026-12-07).
- [x] C4 Sin GPU (`sin_gpu.rs`): con Vulkan, EGL y GLX ocultos (`VK_ICD_FILENAMES`, `__EGL_VENDOR_LIBRARY_FILENAMES`, `__GLX_VENDOR_LIBRARY_NAME` a nada; AppImage) abre la ventana entera sin cargar ningún controlador (ni `vulkan_radeon` ni `radeonsi` en `/proc/<pid>/maps`): dibuja por software. Claude
- [x] C5 Cerrar la ventana (script de KWin, `closeWindow`) termina la app y el AppImage, con salida 0. Con una orden `claude` colgada, no (H12). Claude

### Idioma y tema
- [x] C6 Idioma por el del sistema: con `LANG=en_US.UTF-8` todo en inglés y EN marcado; con `es_ES.UTF-8`, todo en español y ES marcado. Claude
- [x] C7 Botón ES/EN de la cabecera cambia todos los textos. Persona (clic) Visto bien por la persona con el AppImage de la 1.0.3 (2026-12-07).
- [x] C8 Tema claro y oscuro siguen el del sistema en Linux (T26, `mundy`). Persona Visto bien por la persona con el AppImage de la 1.0.3 (2026-12-07).
- [x] C9 Cambiar el tema del sistema con la ventana abierta se refleja. Persona Visto bien por la persona con el AppImage de la 1.0.3 (2026-12-07).
- [x] C10 Paleta y contrastes de la marca (T27 pendientes 4 y 5). Persona Visto bien por la persona con el AppImage de la 1.0.3 (2026-12-07).

### Mod
- [x] C11 Detecta el Mod: «sin dato» instalada, `1.0.0` publicada, botón INSTALAR y marca «sin instalar» (con `git` en el contenedor; sin él, H1). Claude
- [!] C12 Instalar el Mod (AppImage, `HOME` temporal): `claude plugin install` funciona (`gvterm@gvterm 1.0.0` activo) y sale «Hecho», pero el bloque pasa a error y no refresca la versión instalada (H5). Claude
- [ ] C13 Actualizar el Mod. Claude (bloqueado por H5: con el Mod instalado el bloque no muestra el estado)
- [ ] C14 Quitar el Mod: confirmar, foco vuelve a Quitar. Claude / Persona (bloqueado por H5)
- [x] C15 Sin `git` en el PATH el error es ilegible (H1); sin `claude` aún sin probar. Claude Visto bien por la persona con el AppImage de la 1.0.3 (2026-12-07).
- [x] C16 Orden `claude` colgada (falso en el `PATH` con `sleep 600`): el bloque se queda en «Comprobando el estado…» sin botón ni plazo (40 s mirados), y al cerrar la ventana la orden queda huérfana y el AppImage no termina (H12). Claude Visto bien por la persona con el AppImage de la 1.0.3 (2026-12-07).

### Temas de terminal y disposición
- [~] C17 Detecta los Emuladores: dentro del contenedor salen los cinco «no encontrado» y APLICAR avisa «Marca al menos un emulador» (bien); la detección con emuladores reales hay que verla fuera del contenedor (H2). Claude
- [x] C18 Aplicar el Tema a Konsole con el AppImage de la release y un `HOME` temporal: crea `GalivelopDark.profile` y `.colorscheme` y pone `DefaultProfile` en `konsolerc`; un `konsolerc` previo conserva sus otras secciones. Claude
- [x] C19 Kitty (AppImage, `HOME` temporal, ejecutable falso en el `PATH`): añade `include galivelop-dark.conf` y conserva lo previo. Claude
- [x] C20 Alacritty (idem): añade `galivelop-dark.toml` y un `import` en `[general]`, con la ruta absoluta del `HOME`; conserva `[font]`. Claude
- [x] C21 Ghostty (idem): crea `themes/Galivelop Dark` y añade `theme = Galivelop Dark`; conserva lo previo. Claude
- [x] C22 GNOME Terminal (AppImage por X11, `dbus-run-session` con `HOME` y `XDG_RUNTIME_DIR` temporales, `gnome-terminal` falso y un perfil «Mío» previo): Aplicar añade el perfil «Galivelop Dark» a la lista, lo pone por defecto y conserva «Mío»; Quitar pide confirmar, deja `dconf dump /` idéntico al original y el foco vuelve a QUITAR. Claude
- [x] C23 Quitar el Tema (Konsole, Kitty, Alacritty, Ghostty; AppImage): pide confirmar y deja cada config idéntica al original, sin los archivos del Tema; Konsole sin config previa queda sin `konsolerc`. GNOME, en C22. Claude
- [x] C24 Aplicar con el emulador abierto: se ve el cambio real. Persona Visto bien por la persona con el AppImage de la 1.0.3 (2026-12-07).
- [x] C25 Fichas de Temas y de disposición: foco con teclado, orden de tabulación. Persona Visto bien por la persona con el AppImage de la 1.0.3 (2026-12-07).
- [x] C26 Desplazamiento de la pantalla (`desplazable.rs`) con ratón y teclado. Persona Visto bien por la persona con el AppImage de la 1.0.3 (2026-12-07).

### Responsive del Instalador
- [x] C27 A 1280×800 (AppImage por X11, `xdotool windowsize`): 4 columnas de fichas y nada cortado. No hay tamaño mínimo (solo 960×720 de inicio): por debajo de unos 360 px de ancho se rompe (H13). Claude Visto bien por la persona con el AppImage de la 1.0.3 (2026-12-07).
- [x] C28 960 → 3 columnas, 720 → 2, 560 y 400 → 1; el bloque del Mod pasa la marca y el botón a otra fila y no se corta. Por debajo de 360, H13. Claude
- [x] C29 `WINIT_X11_SCALE_FACTOR` 1, 1.5 y 2: con 960 px lógicos, 3 columnas en las tres; textos y marca escalan nítidos y nada se corta. Claude
- [x] C30 En inglés y en español, de 1280 a 400 de ancho, ningún botón ni ficha desborda; por debajo de 360 el título se monta sobre ES/EN (H13). Claude
- [x] C31 El error largo de H1 (sin `git` en el `PATH`) se ajusta dentro de su recuadro a 960 y a 400 y la página se desplaza; sigue siendo ilegible (H1). Claude
- [ ] C32 Abierto con doble clic desde el escritorio (o con el `PATH` de Plasma), el bloque del Mod lee el estado y no dice «No encuentro claude» (H14, retro de la 1.0.3, R1). Persona

## D. Paquetes y publicación

- [x] D1 `.deb` de la release descargado: la suma coincide con `SHA256SUMS`. Claude
- [x] D2 AppImage de la release: la suma coincide y arranca en la Deck (con `libfuse2`; abre la ventana del Instalador). Claude
- [x] D3 Los 4 enlaces de «Descargar» dan 200. Claude
- [-] D4 `.exe` en Windows real (T13). Persona
- [-] D5 AppImage en Ubuntu 22.04+ sin `libfuse2`: el aviso es claro. Persona

## E. Terminales reales (los Temas, vistos)

- [-] E1 Los cinco Temas en su emulador real, oscuro y claro. Persona
- [-] E2 Windows Terminal. Persona

## G. Revisión de datos que quizá faltan (para decidir qué entra en la 1.1.0)

Cosas que el Panel o la Línea de estado podrían mostrar y hoy no. Cada una es una pregunta para la persona, no un fallo. Decidido el 2026-12-06: lo que falte va a la `1.1.0`, como T28 del roadmap.

- [-] G1 Modelos locales: no se ve memoria usada (VRAM/RAM), tokens por segundo ni desde cuándo está cargado; las columnas Tokens, Tiempo y Coste salen vacías. T59 (1.3.0): en la Vista Máquina son Memoria, Cargado y Descarga; los tokens por segundo quedan fuera (Q-216). Falta mirarlo en pantalla en la Deck. Persona
- [-] G2 «Agentes ninguno» con cuatro modelos locales en la tabla: ¿los locales cuentan como agentes? T59 (1.3.0): no cuentan; la columna Máquina los lleva en su fila «IA local» (Q-218). Falta mirarlo en pantalla en la Deck. Persona
- [-] G3 Línea de estado: no muestra los modelos locales ni los trabajos en segundo plano (solo `trabajando +1` cuando los hay). T59 (1.3.0): `IA n` (o `● IA n`) tras GPU; el segundo plano sigue en la Espera (Q-219). Falta mirarlo en pantalla en la Deck. Persona
- [ ] G4 Repo: «✚1 sin commit» no dice adelantado o atrasado respecto a `origin` ni si hay rama remota.
- [ ] G5 Pull request y CI: «T13 CI ✓» no dice de qué commit ni enlaza al PR.
- [ ] G6 Límites: la hora de reinicio solo está en el Panel (`↻1h42`); falta el ritmo (¿llegas al límite a este paso?).
- [ ] G7 Contexto: no dice cuánto falta para la compactación en tokens, solo el porcentaje.
- [ ] G8 Máquina (T58, 1.3.0; lo mira la persona en la Deck). Con `/gvterm maquina` y unos 10 s de espera salen, bajo CPU y GPU: RAM y Swap como `free -h`; Disco ~ y /tmp como `df -h "$HOME" /tmp`; Batería con su porcentaje y «cargando» al enchufar, sin la de ratones ni mandos; Red con ↓ y ↑ que suben al descargar algo, y «◌ sin red» con la wifi apagada; Uso GPU y VRAM. `/gvterm full` en la General enseña las mismas filas. `/gvterm` en la General (sin `full`) enseña una fila MÁQUINA con CPU, GPU, RAM % y modelos; con la wifi apagada se le suma «Red ◌ sin red», y `/gvterm mini` lleva ese trozo al final de la fila. `/gvterm-lang en` las traduce.
- [x] G18 Icono de la ventana del Instalador (T89, 1.6.0; lo mira la persona en la Deck, con un AppImage que ya lleve el cambio: el de la release 1.6.0 o uno construido de la rama). La ventana y la barra de tareas enseñan el monograma GVT, no el genérico, al abrirlo desde el menú y desde Dolphin. En Windows, la barra de título se ve nítida. Visto en la Deck el 2026-12-21: monograma en el archivo (miniatura a mano), el menú, la barra de título y la barra de tareas; esta última pidió avisar a Plasma (`dbus-send --session /KIconLoader org.kde.KIconLoader.iconChanged int32:0`) porque tenía en caché «icono no encontrado».
- [ ] G19 Fila del servicio con `gvig` de verdad (T88, 1.6.0; lo mira la persona en la Deck, con `gvig` instalado). Con `gvig serve` en marcha, la Vista Ecosistema dice `gvig · en marcha · :<puerto> · <tiempo>`, y la Vista Procesos lo nombra `gvig`. Parado, `gvig · parado`.
- [x] G14 Historial de muestras y gráficas (T67, 1.6.0; lo mira la persona en la Deck). Con una sesión abierta, el archivo `~/.local/state/gvterm/muestras/<id de la sesión>.jsonl` crece una línea cada 30 s, y no pasa de 2 MiB (`ls -l`). `/gvterm maquina` enseña, tras unos minutos, bajo las filas de datos, una línea de barras (`▁▂▃▄▅▆▇█`) para RAM, CPU °C y Red, con la muestra más reciente a la derecha; `/gvterm full` en la Máquina suma CPU % (suma de la CPU de los 5 procesos de más RAM de cada muestra) y Contexto. RAM y CPU van a escala fija 0–100: una RAM casi constante da barras casi iguales. Con poco ancho caben menos barras y la fila no se corta ni deja huecos raros. Sin muestras (recién arrancado) no salen esas filas. Visto en la Deck el 2026-12-22.
- [~] G9 Tareas programadas: cuándo es la próxima ejecución (T66, 1.5.0; lo mira la persona). Con un `/loop` o un `CronCreate` real que se repite (p. ej. `*/5 * * * *`), la columna Tiempo dice «↻ en 3m» y, pasado su salto, la siguiente hora en vez de solo «↻»; una a más de 24 h dice «↻ lun 09:03»; `CronList` la deja con la hora del planificador; `/gvterm mini` suma «◌ 1 programada · en 3m». 2026-12-20, agente en tmux (no visto por la persona): dos `CronCreate` `*/5`, «↻ en 4m» a 140 y 80 columnas y, pasado el salto, «↻ en 5m»; mini a 140 «◌ 2 programadas · en 4m», a 80 pierde «· en 4m»; `CronDelete` las quita. Sin probar: una a más de 24 h y `CronList`; `durable: true` no tiene efecto en esta versión de Claude Code (lo dice la herramienta), así que la duda de `session_crons` no se puede probar.
- [ ] G10 Preguntas abiertas: solo la cuenta, no cuál es la más antigua.
- [ ] G11 Instalador: no dice si el Mod instalado es el de la sesión (`--plugin-dir`) ni dónde está.
- [ ] G13 `/gvterm mini` enseña muy poco (estado y coste): ¿incluir límites y rama?
- [ ] G12 Instalador: no lista qué Temas están ya aplicados en cada emulador.
- [x] G15 Avisos de la Máquina y colores de temperatura (T68, 1.6.0; lo mira la persona en la Deck). Con carga normal, CPU y GPU salen en verde bajo 85 °C, en ámbar ◌ de 85 a 94 y en magenta ✗ desde 95. Un aviso real: llenar `/tmp` hasta el 97 % o dejar menos de 512 MiB libres con un archivo grande (y borrarlo después), o dejar la batería al 10 % sin cargador. En unos 20 s sale un aviso de 15 s que dice qué, cuánto y una pista, y no se repite mientras siga así; tras volver a verde y cruzar otra vez, sale de nuevo. Visto en la Deck el 2026-12-22.
- [x] G16 Resumen de sesión y gasto del día (T69, 1.6.0; lo mira la persona en la Deck). Con una Sesión abierta, en `~/.local/state/gvterm/resumenes/` aparece un `<id>.json` que se reescribe cada 30 s, con `gasto` en el día de hoy y sin hostname ni usuario. Al salir y volver con `claude --resume`, sigue el mismo archivo y el gasto no se duplica. En la Vista Sesión, la columna USO enseña `hoy $…` (con `· media $…` solo si hay 3 días anteriores con gasto, y en ámbar si hoy pasa de 1,5 veces la media). Con dos sesiones abiertas, en uno o dos minutos la fila suma el gasto de las dos. Visto en la Deck el 2026-12-22; la `media` aún no podía salir (datos desde el 2026-12-21).
- [x] G17 Barrido del panel (T87, 1.6.0; lo mira la persona en la Deck). Con la terminal estrecha (menos de 96 columnas), una descripción larga y una tarea programada a más de 6 días, el mini enseña `↻ 26 10:01` sin día de la semana; al ensancharla vuelve `↻ sáb 26 10:01`. En la General, con Peticiones en el Buzón o `gvig` en marcha, el resumen de Ecosistema los nombra; con `gvig` parado y nada más, no hay bloque Ecosistema. Visto en la Deck el 2026-12-22, salvo la parte de `gvig`, que se mira con G19.

## Hallazgos

Cada fallo `[!]` se apunta aquí con su H<n>, el caso, lo que se vio y lo esperado. Los arreglos van a la `1.0.1` (si se llena, a la `1.0.2` y así); los evolutivos, a la `1.1.0` (decisión de la persona, 2026-12-06).

| Id | Caso | Qué se vio | Esperado | Gravedad |
|---|---|---|---|---|
| H1 | C15 | Con `git` fuera del PATH, el bloque del Mod vuelca «La orden falló.» con la línea entera de `git -c …` (más de 40 líneas) y la repite para el intento por SSH; no cabe y no se entiende | Un resumen de una o dos líneas («Falta `git`: instálalo y reintenta») y el detalle completo plegado o recortado | medio |
| H3 | B41 | La Línea de estado recorta cada trozo por igual: a 120 columnas pierde la rama y el % de la semana; a 80 deja «✓ li», «Sonnet», «5 h» sin porcentaje; a 40, casi nada legible | Quitar trozos enteros por prioridad (primero CPU/GPU y `/gvterm`, luego el modelo) y conservar siempre estado, rama y los % de límites, con la rama acortada con `…` | medio |
| H4 | B40 | A 20 y 12 filas de alto el Panel se corta sin decir que falta contenido | Una marca (`… +n filas`) o pasar a `mini` cuando no cabe | leve |
| H2 | C1, C17 | El binario de `cargo run` se compila en `gvterm-dev` (Arch, glibc 2.44) y no arranca en la Deck; dentro del contenedor no ve los emuladores ni `git` de la máquina | No es fallo del Instalador, pero limita la prueba: la detección real de emuladores y aplicar Temas hay que verlas con el AppImage o el `.deb` de la release (D1, D2) | entorno |
| H5 | C12, C13, C14 | Con el Mod ya instalado, el bloque muestra «No se pudo leer el estado del Mod. No hay versión publicada. Detalle: el marketplace no publica la versión del Mod» y deja la instalada en «sin dato» y el botón INSTALAR; no hay forma de actualizar ni quitar desde el Instalador | `claude plugin list --available --json` deja fuera los plugins ya instalados (están en `installed`), así que `version_publicada` (`installer/nucleo/src/plugin.rs:144`) no encuentra el Mod y devuelve `None`. Hay que leer la versión del `plugin.json` del marketplace (o de `installed`) cuando falte en `available`; el test usa un falso que sí lo incluye | alto (arreglado en la rama; falta repetir C12-C14 con un AppImage que lo lleve, el de la release 1.0.0 no) |
| H6 | B3, B4 | Con el diálogo de permiso o de pregunta abierto no se dibuja la Línea de estado, así que el estado «espera» (T11) no se ve donde se debería | Que el aviso de espera sea visible también con el diálogo: título de la terminal, o decidir que no hace falta y quitar el caso del registro | medio (a decidir; puede ser límite de Claude Code) |
| H7 | B5 | En `● espera: 2.º plano` la Línea de estado sale con huecos: sin proyecto, rama, `ctx`, `semana` ni temperatura de GPU, durante todo el trabajo en segundo plano (visto con `capture-pane -e`: el texto no está, no es de color) | Los mismos campos que en `✓ lista`; puede ser un fallo del repintado diferencial de Claude Code en `tmux`, a descartar en una terminal real | medio (visto bien por la persona en Konsole, 1.0.3, 2026-12-07) |
| H8 | B27 | Un subagente que deja un shell en segundo plano y acaba su turno pasa a `✓ terminado` y su fila se oculta a los 30 s aunque el shell siga: la fila `↳ Run sleep 40 in background shell ● trabaja` queda sola, sin padre, hasta que el aviso del shell despierta al subagente y su fila vuelve como `● trabaja` | No ocultar la fila de un agente mientras tenga hijos en marcha (o subir el hijo a fila propia sin `↳`) | leve |
| H9 | B30 | Una tarea programada recurrente muestra `↻ en 7s` hasta su primer disparo; después la columna Tiempo se queda en `↻` sin la próxima hora, aunque sigue disparando cada minuto | `↻ en <tiempo>` hasta el siguiente disparo, siempre | leve |
| H10 | B31 | Un shell cortado al reanudar la sesión (aviso `completed` con `exit code -1`) sale como `✓` terminado y con `0s`, porque la fila se crea con el aviso | Un código de salida distinto de 0 como `✗ falló`; el tiempo de una fila desconocida, `—` en vez de `0s` | leve |
| H11 | B44 | Un Siguiente paso con CJK y emojis se corta a 140 y 80 columnas sin `…` y con espacios de relleno antes del borde (a 50 sí lleva `…`); con texto ASCII sale bien (B22) | Medir el ancho con caracteres anchos al recortar, y `…` siempre que se corte | leve |
| H12 | C16 | Con una orden `claude` colgada, el bloque del Mod se queda en «Comprobando el estado…» sin plazo ni forma de cancelar; al cerrar la ventana la orden sigue viva, huérfana, y como su carpeta de trabajo está dentro del montaje del AppImage (`/tmp/.mount_…/usr`) el AppImage tampoco termina | Un plazo para las órdenes `claude` con un error legible; matar las órdenes hijas al cerrar; lanzarlas con la carpeta de trabajo en el `HOME` | medio |
| H13 | C27 | La ventana no tiene tamaño mínimo: a 360 px de ancho el título toca el botón ES/EN, a 330 se montan y a 300 la versión publicada se parte (`1.0.` / `0`) o se sale | Un ancho mínimo de ventana (`with_min_size`, unos 400 px) o que la cabecera pase el botón a otra fila | leve |
| H14 | C7-C10 (1.0.3) | Abierto con doble clic desde el escritorio (KDE), el bloque del Mod dice «No se pudo leer el estado del Mod. No encuentro claude…»; desde una terminal funciona | El `PATH` de Plasma no lleva `~/.local/bin`, donde el instalador oficial deja `claude`: las órdenes se lanzan con esa carpeta al final del `PATH` (T35) | alto (arreglado en la 1.0.3 y visto bien por la persona con el AppImage de `405304c`, 2026-12-07) |
