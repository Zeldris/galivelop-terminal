# GVTerm (Galivelop Terminal)

[English](#english) · [Español](#español)

## English

A Claude Code mod, in Spanish or English: status line below the prompt, status panel with `/gvterm`, a label with its
type before every tool, boxed permission prompts and questions, and short notices.

The panel shows the session, usage, limits and machine; in repositories that use Galivelop-workflow, its state too.
Under that, a table with the background work (subagents, shells, monitors, workflows and scheduled tasks), the models
loaded in Ollama, llama.cpp or LM Studio and, with the `grun` of galivelop-runtime, who holds or waits for the GPU and
the CPU.

On Linux, the Machine view also has one row per value: RAM and swap used, free space in `$HOME` and `/tmp`, the
computer's battery (mouse and gamepad ones are left out), download and upload speed of the active network interfaces,
and GPU use and VRAM (`amdgpu`; with several GPUs, the one with most VRAM). A value that cannot be read is not shown,
and speeds appear from the second reading on. `◌` (attention) and `✗` (failure): RAM from 85 % and 95 % used; disk
from 90 % and 97 % used, or under 2 GiB and 512 MiB free; battery not charging at 20 % and 10 % or less; no network is
`◌`. Swap, GPU use and VRAM carry no status. The disk value is that of the file system, not your quota in `/tmp`.
In the panel, the Overview's machine row shows CPU and GPU temperature, RAM in use and the local models, plus disk,
battery and network only when they carry a status. `/gvterm mini` adds one piece for each of RAM, disk, battery and
network that carries a status, at the end of the row, so they are the first to go when it gets narrow.
In the Machine view the table of local models shows each one's memory (VRAM and RAM), when it was loaded and when its
server will unload it (memory and unload time only with Ollama). Local models are not agents: the machine column counts
them in their own «Local AI» row, with how many are working, and the status line adds `AI n` next to the temperatures
(`● AI n` while one works); it is among the first pieces to go when the line gets narrow.

The panel has five views, with one button each on its top row: `1 Overview`, `2 Session`, `3 Machine`, `4 Processes` and
`5 Ecosystem`. Click a button or press its number key (`1` to `5`) with the panel focused (ctrl+x tab, or a click).
Overview is the default: one block per view (session, active background work, machine in one row, ecosystem); a block
with nothing to say is left out and, if they do not all fit, whole blocks are dropped from the end and the button of
that view shows «…». With `/gvterm full` each block gives more detail while it fits (all the background rows, the
machine column, the `grun` rows). A button shows the worst status of its view (`✗` a failure, `◌` attention); under 62
columns it shrinks to its number and initial (`1 O`), except the active one, which keeps its name.

On Linux, a background shell shows the RAM it uses (its process tree) in the Tokens cell, and its peak when it ends
(`peak 1.2 GiB`, also in the end notice). While a `check.sh` or `pre-push` check runs in this repo, the Processes view
and Overview add a row: `Check 9/11 · cargo clippy · 40s of 2m10 · 3.6 GiB` (step, time of the step and of the whole
check, size of the step's folder, measured with `du` at most once a minute). What is not known is left out: with no clear
step, only `Check · 2m10`; under 60 columns, without name or folder. No lock, or a dead process, means no row.

### Usage

- `/gvterm` opens the panel on the last view used; `/gvterm <view>` switches to it (`overview`, `session`, `machine`,
  `processes` or `ecosystem`) and opens the panel if it was closed, without taking the keyboard from the prompt.
- `/gvterm full` opens it using the whole window (Esc puts it back).
- `/gvterm mini` shows and hides a one-row summary above the prompt: what is being waited for, background work by type,
  context, cost and machine values with a status. The mini row and the panel are never shown together.
- `/gvterm right` and `/gvterm bottom` open the panel and say whether it is where you asked. Claude Code, not the mod,
  decides the place: with its fullscreen layout (`/tui fullscreen`) and 110 columns or more the panel docks to the right
  of the chat; otherwise (`/tui default`) it sits above the prompt. If the place does not match, the command tells you which
  `/tui` is missing. The mod cannot change that layout itself (`/config` has no row for it): you type `/tui`.
- `/gvterm-full` and `/gvterm-mini` do the same and show up in autocomplete. The whole window needs Claude Code's
  full-screen mode; without it, the panel opens wherever it fits.
- It follows the system `LANG`; change it with `/gvterm-lang es` or `/gvterm-lang en`.

### Requirements

- Claude Code with mod support, in the terminal.
- `git` on the PATH.
- Optional: `gh` signed in (CI status), `curl` (local AI models), `grun` (GPU and CPU turns) and `gvsd` (the Requests and Notices pending in the Inbox of the repo, read only) and `gvig` (whether its service runs, port and uptime, with `gvig --json serve --status`, or `gimg` if it does not answer) and `gvc` (the watch block it is running and how the last one ended, read from `$GVC_STATE_HOME/watch/*.jsonl` with a `sh` command; the Ecosystem view shows both, the Overview only the live one).
- Temperatures and machine data: only on Linux; temperatures for an AMD or Intel CPU and an AMD GPU, GPU use and VRAM
  for an AMD GPU.

A mod runs code inside your Claude Code session: read `hooks/register.tsx` before installing it.

### More

The full manual, installation, colors and development: <https://github.com/Zeldris/galivelop-terminal#readme>. MIT license: see
`LICENSE`.

## Español

Mod para Claude Code, en castellano o inglés: línea de estado bajo el prompt, panel de estado con `/gvterm`, una
etiqueta con su tipo delante de cada herramienta, confirmaciones y preguntas recuadradas y avisos breves.

El panel muestra la sesión, el uso, los límites y la máquina; en repositorios que usan Galivelop-workflow, también su
estado. Debajo, una tabla con el trabajo en segundo plano (subagentes, shells, monitores, workflows y tareas
programadas), los modelos cargados en Ollama, llama.cpp o LM Studio y, con el `grun` de galivelop-runtime, quién tiene
o espera la GPU y la CPU.

En Linux, la vista Máquina lleva además una fila por dato: RAM y swap usadas, disco libre de `$HOME` y de `/tmp`, la
batería del equipo (las de ratones y mandos quedan fuera), bajada y subida por segundo de las interfaces de red
activas, y uso de GPU y VRAM (`amdgpu`; con varias GPU, la de más VRAM). El dato que no se puede leer no sale, y las
tasas salen desde la segunda lectura. `◌` (atención) y `✗` (fallo): RAM desde el 85 % y el 95 % usada; disco desde el
90 % y el 97 % usado, o con menos de 2 GiB y 512 MiB libres; batería sin cargar al 20 % y al 10 % o menos; sin red es
`◌`. La swap, el uso de GPU y la VRAM no llevan estado. El dato de disco es el del sistema de archivos, no tu cuota en
`/tmp`.
En el panel, la fila de máquina de la General lleva la temperatura de CPU y GPU, la RAM usada y los modelos locales, y
el disco, la batería y la red solo cuando llevan estado. `/gvterm mini` suma un trozo por cada dato de RAM, disco,
batería y red que lleve estado, al final de la fila: son los primeros que se quitan cuando falta ancho.
En la vista Máquina, la tabla de modelos locales dice de cada uno su memoria (VRAM y RAM), cuándo se cargó y cuándo lo
descargará su servidor (memoria y descarga, solo con Ollama). Los modelos locales no son agentes: la columna de máquina
los cuenta en su propia fila «IA local», con cuántos trabajan, y la línea de estado suma `IA n` junto a las temperaturas
(`● IA n` mientras alguno trabaja); es de los primeros trozos que se quitan cuando falta ancho.

El panel tiene cinco vistas, con un botón cada una en su fila de arriba: `1 General`, `2 Sesión`, `3 Máquina`,
`4 Procesos` y `5 Ecosistema`. Se cambia con un clic en el botón o con su tecla (`1` a `5`) con el panel enfocado
(ctrl+x tab, o un clic). La General es la de por defecto: un bloque por vista (sesión, trabajo en segundo plano
activo, máquina en una fila y ecosistema); el bloque sin nada que decir no sale y, si no caben todos, se quitan bloques
enteros desde el final y el botón de esa vista lleva «…». Con `/gvterm full`, cada bloque da más detalle mientras
quepa (todas las filas de segundo plano, la columna de máquina, las filas de `grun`). Cada botón lleva el peor estado de
su vista (`✗` un fallo, `◌` atención); por debajo de 62 columnas se queda en número e inicial (`1 G`), salvo el de la
vista activa, que guarda su nombre.

En Linux, un shell en segundo plano enseña la RAM que usa (su árbol de procesos) en la celda Tokens y, al terminar, su pico
(`pico 1.2 GiB`, también en el aviso de fin). Mientras corre un check de `check.sh` o del `pre-push` en este repo, la Vista
Procesos y la General añaden una fila: `Check 9/11 · cargo clippy · 40s de 2m10 · 3.6 GiB` (paso, tiempo del paso y del
check entero, tamaño de la carpeta del paso, medido con `du` como mucho una vez por minuto). Lo que no se sabe no sale: sin
un paso claro, solo `Check · 2m10`; con menos de 60 columnas, sin nombre ni carpeta. Sin cerrojo, o con su proceso muerto, no
hay fila.

### Uso

- `/gvterm` abre el panel en la última vista usada; `/gvterm <vista>` cambia a ella (`general`, `sesion`, `maquina`,
  `procesos` o `ecosistema`) y abre el panel si estaba cerrado, sin quitar el teclado al prompt.
- `/gvterm full` lo abre a ventana entera (Esc lo devuelve a su sitio).
- `/gvterm mini` pone y quita una fila sobre el prompt: espera, segundo plano por tipo, contexto, coste y los datos de
  la máquina con estado. El mini y el panel nunca están a la vez.
- `/gvterm right` y `/gvterm bottom` abren el panel y dicen si está donde lo pediste. El sitio lo decide Claude Code, no el
  mod: con su pantalla completa (`/tui fullscreen`) y 110 columnas o más, el panel se acopla a la derecha del chat; si no
  (`/tui default`), queda encima del prompt. Si el sitio no coincide, el comando dice qué `/tui` falta. El mod no puede cambiar ese
  modo (`/config` no tiene fila para ello): el `/tui` lo escribes tú.
- `/gvterm-full` y `/gvterm-mini` hacen lo mismo y salen al autocompletar. La ventana entera pide la pantalla completa
  de Claude Code; sin ella, el panel se abre donde quepa.
- Sigue el `LANG` del sistema; se cambia con `/gvterm-lang es` o `/gvterm-lang en`.

### Requisitos

- Claude Code con soporte de mods, en la terminal.
- `git` en el PATH.
- Opcional: `gh` con sesión iniciada (estado del CI), `curl` (modelos de IA locales), `grun` (turnos de GPU y CPU) y `gvsd` (las Peticiones y Avisos pendientes del Buzón del repo, solo lectura) y `gvig` (si su servicio corre, puerto y tiempo, con `gvig --json serve --status`, o `gimg` si no responde) y `gvc` (el Bloque vigilado que lleva en curso y cómo acabó el último, leído de `$GVC_STATE_HOME/watch/*.jsonl` con una orden `sh`; la Vista Ecosistema enseña los dos, la General solo el vivo).
- Temperaturas y datos de la máquina: solo en Linux; temperaturas de CPU AMD o Intel y de GPU AMD, y uso de GPU y
  VRAM de una GPU AMD.

Un mod ejecuta código dentro de tu sesión de Claude Code: lee `hooks/register.tsx` antes de instalarlo.

### Más

El manual completo, la instalación, los colores y el desarrollo: <https://github.com/Zeldris/galivelop-terminal#readme>. Licencia MIT: ver `LICENSE`.
