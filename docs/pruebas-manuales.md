# Registro de pruebas manuales

Sesión de pruebas del 2026-12-06, sobre `main` en la `v1.0.0` (rama `version/1.0.0`), en la Steam Deck (Linux, Wayland).
Sirve para sacar fallos y arreglarlos todos juntos (T27 y lo que salga).

**Estados:** `[ ]` pendiente · `[x]` probado y bien · `[!]` probado, falla (con su hallazgo H<n> abajo) · `[~]` probado a medias · `[-]` no se puede probar aquí (lo hace la persona).

**Quién prueba:** *Claude* maneja la terminal (`tmux send-keys` / `capture-pane`) y las capturas de pantalla; *Persona* es lo que pide ojo humano o un dispositivo que Claude no ve.

## A. Base automática

- [x] A1 `claude plugin validate .` (avisos, sin errores). Claude
- [x] A2 `claude plugin validate mod` (avisos, sin errores). Claude
- [x] A3 `claude plugin test mod`: 153 tests en verde. Claude
- [x] A4 `bash installer/cargo.sh test -q --workspace`: en verde (80 en el núcleo). Claude
- [ ] A5 `python3 -m unittest discover -s scripts`. Claude
- [ ] A6 `python3 .claude/gw/scripts/ci-local.py --validate` y `python3 scripts/check_changelog.py`. Claude
- [ ] A7 `cargo clippy --workspace --all-targets -- -D warnings` y `cargo fmt --all --check`. Claude

## B. Mod en la terminal (Claude Code con `--plugin-dir mod`)

### Carga y Línea de estado
- [x] B1 El mod carga y aparece la Línea de estado (proyecto, rama, `✓ lista`, modelo, límites, CPU/GPU, `/gvterm`). Claude
- [ ] B2 Estado `✓ lista` pasa a trabajando al lanzar un prompt y vuelve al acabar. Claude
- [ ] B3 Espera por permiso: la Línea de estado lo dice (T11). Claude
- [ ] B4 Espera por pregunta (`AskUserQuestion`): la Línea de estado lo dice. Claude
- [ ] B5 Espera por trabajo en segundo plano (lanzar un `sleep` en segundo plano). Claude
- [ ] B6 Aviso de límite (5 h / semana) con porcentaje alto: color de nivel correcto (T9). Claude
- [ ] B7 Temperatura CPU/GPU se actualiza y sale con `k10temp`/`amdgpu` en la Deck (T15). Claude
- [ ] B8 Toasts: el mismo aviso por `prompt.submit` y `session.append` sale una sola vez. Claude

### Panel `/gvterm`
- [x] B9 `/gvterm` abre el Panel con SESIÓN, USO, LÍMITES, MÁQUINA y FLUJO. Claude
- [ ] B10 `/gvterm` otra vez lo cierra (o lo mantiene; anotar qué hace). Claude
- [ ] B11 `/gvterm full` fuera de la disposición fullscreen: mensaje honesto (T22). Claude
- [ ] B12 `/gvterm mini`: resumen de una fila sobre el prompt (T21). Claude
- [ ] B13 `/gvterm-full` y `/gvterm-mini` salen al autocompletar con su descripción (T22). Claude
- [ ] B14 `mini` con el Panel abierto: mensaje de T22. Claude
- [ ] B15 Anchos a 80, 96, 120 y 160 columnas (`tmux resize-window`): separación y alineación de columnas (T21). Claude
- [ ] B16 Cerrar con la `✕` del recuadro. Persona (ratón)
- [ ] B17 SESIÓN: Proyecto, Rama, Tarea, Repo (`✚n sin commit`, «sin subir» en ámbar), Modelo. Claude
- [ ] B18 SESIÓN: en un worktree el Proyecto lleva el nombre del repo, no el id de la Tarea (T18). Claude (con `git worktree` temporal)
- [ ] B19 USO: Contexto, Tokens, Coste y Caché cambian tras un prompt real corto. Claude
- [ ] B20 LÍMITES: barras ▰▱ y «↻ tiempo» coherentes con la Línea de estado. Claude
- [ ] B21 MÁQUINA: CPU, GPU y Agentes. Claude

### FLUJO (T12)
- [ ] B22 Siguiente paso se lee de `docs/handoff.md` y se recorta bien si es largo. Claude
- [ ] B23 Preguntas abiertas: `questions.py add` y la cuenta sube; `answer` y baja. Claude
- [ ] B24 Compactaciones frente a presupuesto. Claude
- [ ] B25 Revisión pendiente («Revisión 61 l.»): cambia al tocar código. Claude
- [ ] B26 Modos (`careful`, `preguntas: guía`) cambian con `/gw-mode`. Claude

### Tabla de trabajo en segundo plano (T10, T23, T24)
- [ ] B27 Subagente en marcha aparece, y al acabar sale «terminado» y se oculta pasados 30 s. Claude
- [ ] B28 Shell en segundo plano (`run_in_background`). Claude
- [ ] B29 Monitor. Claude
- [ ] B30 Tarea programada (`CronCreate`). Claude
- [ ] B31 Registro propio entre sesiones (ADR 0004): cerrar y reabrir. Claude
- [ ] B32 Modelo de IA local: con Ollama real en marcha sale con su modelo (T23). Persona (necesita Ollama real; Claude lo intenta si está instalado)
- [ ] B33 `usoIA`: `ollama run`, `--think`, `timeout 60 ollama …`, `env X=y ollama …` (T24). Claude

### Idioma y marca
- [ ] B34 `/gvterm-lang en` y `/gvterm-lang es` cambian todo el Panel; se guarda entre sesiones. Claude
- [ ] B35 `/gvterm-lang xx` da el mensaje de idioma desconocido. Claude
- [ ] B36 Textos del glosario (T8): «terminado», «Coste», «MÁQUINA». Claude
- [ ] B37 Paleta oscura y clara de la marca (T9). Persona (a ojo)
- [ ] B38 Sin emojis ni exclamaciones en ningún texto. Claude

## C. Instalador (ventana Freya, `galivelop-terminal`)

### Arranque y ventana
- [x] C1 `bash installer/cargo.sh run -p gvterm` compila y abre ventana (solo corre dentro de `gvterm-dev`: el binario pide glibc 2.44 y la Deck no la tiene, H2). Claude
- [x] C2 Captura de la ventana: no sale en blanco; cabecera con marca, botón ES/EN, bloque del Mod y fichas de Temas. Claude (captura con `spectacle -b -n -f`)
- [ ] C3 Tamaño mínimo y redimensionado: nada se corta. Persona
- [ ] C4 Sin GPU (`sin_gpu.rs`): arranca con el render por software. Claude
- [ ] C5 Cerrar la ventana termina el proceso. Claude

### Idioma y tema
- [ ] C6 Idioma por el del sistema (`LANG=es_ES.UTF-8` y `LANG=en_US.UTF-8`). Claude
- [ ] C7 Botón ES/EN de la cabecera cambia todos los textos. Persona (clic)
- [ ] C8 Tema claro y oscuro siguen el del sistema en Linux (T26, `mundy`). Persona
- [ ] C9 Cambiar el tema del sistema con la ventana abierta se refleja. Persona
- [ ] C10 Paleta y contrastes de la marca (T27 pendientes 4 y 5). Persona

### Mod
- [x] C11 Detecta el Mod: «sin dato» instalada, `1.0.0` publicada, botón INSTALAR y marca «sin instalar» (con `git` en el contenedor; sin él, H1). Claude
- [ ] C12 Instalar el Mod (con `claude plugin`) en un `HOME` temporal. Claude
- [ ] C13 Actualizar el Mod. Claude
- [ ] C14 Quitar el Mod: confirmar, foco vuelve a Quitar. Claude / Persona
- [!] C15 Sin `git` en el PATH el error es ilegible (H1); sin `claude` aún sin probar. Claude
- [ ] C16 Orden `claude` colgada: el bloque ocupado tiene salida (pendiente conocido del paso 4). Claude

### Temas de terminal y disposición
- [~] C17 Detecta los Emuladores: dentro del contenedor salen los cinco «no encontrado» y APLICAR avisa «Marca al menos un emulador» (bien); la detección con emuladores reales hay que verla fuera del contenedor (H2). Claude
- [ ] C18 Aplicar el Tema a Konsole en un `HOME` temporal y comprobar el archivo. Claude
- [ ] C19 Idem Kitty. Claude
- [ ] C20 Idem Alacritty. Claude
- [ ] C21 Idem Ghostty. Claude
- [ ] C22 Idem GNOME Terminal (`dconf`). Claude
- [ ] C23 Quitar un Tema deja la config como estaba (copia previa). Claude
- [ ] C24 Aplicar con el emulador abierto: se ve el cambio real. Persona
- [ ] C25 Fichas de Temas y de disposición: foco con teclado, orden de tabulación. Persona
- [ ] C26 Desplazamiento de la pantalla (`desplazable.rs`) con ratón y teclado. Persona

## D. Paquetes y publicación

- [ ] D1 Descargar el `.deb` de la release y comprobar `SHA256SUMS`. Claude
- [ ] D2 Descargar el AppImage, comprobar hash y que arranca (pide `libfuse2`). Claude
- [ ] D3 Los 4 enlaces de «Descargar» del README dan 200. Claude
- [-] D4 `.exe` en Windows real (T13). Persona
- [-] D5 AppImage en Ubuntu 22.04+ sin `libfuse2`: el aviso es claro. Persona

## E. Terminales reales (los Temas, vistos)

- [-] E1 Los cinco Temas en su emulador real, oscuro y claro. Persona
- [-] E2 Windows Terminal. Persona

## Hallazgos

Cada fallo `[!]` se apunta aquí con su H<n>, el caso, lo que se vio y lo esperado. Los arreglos van a la `1.0.1` (si se llena, a la `1.0.2` y así); los evolutivos, a la `1.1.0` (decisión de la persona, 2026-12-06).

| Id | Caso | Qué se vio | Esperado | Gravedad |
|---|---|---|---|---|
| H1 | C15 | Con `git` fuera del PATH, el bloque del Mod vuelca «La orden falló.» con la línea entera de `git -c …` (más de 40 líneas) y la repite para el intento por SSH; no cabe y no se entiende | Un resumen de una o dos líneas («Falta `git`: instálalo y reintenta») y el detalle completo plegado o recortado | medio |
| H2 | C1, C17 | El binario de `cargo run` se compila en `gvterm-dev` (Arch, glibc 2.44) y no arranca en la Deck; dentro del contenedor no ve los emuladores ni `git` de la máquina | No es fallo del Instalador, pero limita la prueba: la detección real de emuladores y aplicar Temas hay que verlas con el AppImage o el `.deb` de la release (D1, D2) | entorno |
