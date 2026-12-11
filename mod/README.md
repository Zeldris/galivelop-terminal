# GVTerm (Galivelop Terminal)

[English](#english) · [Español](#español)

## English

A Claude Code mod, in Spanish or English: status line below the prompt, status panel with `/gvterm`, a label with its
type before every tool, boxed permission prompts and questions, and short notices.

The panel shows the session, usage, limits and machine; in repositories that use Galivelop-workflow, its state too.
Under that, a table with the background work (subagents, shells, monitors, workflows and scheduled tasks), the models
loaded in Ollama, llama.cpp or LM Studio and, with the `grun` of galivelop-runtime, who holds or waits for the GPU and
the CPU.

The panel has five views, with one button each on its top row: `1 Overview`, `2 Session`, `3 Machine`, `4 Processes` and
`5 Ecosystem`. Click a button or press its number key (`1` to `5`) with the panel focused (ctrl+x tab, or a click).
Overview is the default: one block per view (session, active background work, machine in one row, ecosystem); a block
with nothing to say is left out and, if they do not all fit, whole blocks are dropped from the end and the button of
that view shows «…». With `/gvterm full` each block gives more detail while it fits (all the background rows, the
machine column, the `grun` rows). A button shows the worst status of its view (`✗` a failure, `◌` attention); under 62
columns it shrinks to its number and initial (`1 O`), except the active one, which keeps its name.

### Usage

- `/gvterm` opens the panel on the last view used; `/gvterm <view>` switches to it (`overview`, `session`, `machine`,
  `processes` or `ecosystem`) and opens the panel if it was closed, without taking the keyboard from the prompt.
- `/gvterm full` opens it using the whole window (Esc puts it back).
- `/gvterm mini` shows and hides a one-row summary above the prompt: what is being waited for, background work by type,
  context and cost. The mini row and the panel are never shown together.
- `/gvterm-full` and `/gvterm-mini` do the same and show up in autocomplete. The whole window needs Claude Code's
  full-screen mode; without it, the panel opens wherever it fits.
- It follows the system `LANG`; change it with `/gvterm-lang es` or `/gvterm-lang en`.

### Requirements

- Claude Code with mod support, in the terminal.
- `git` on the PATH.
- Optional: `gh` signed in (CI status), `curl` (local AI models) and `grun` (GPU and CPU turns).
- Temperatures: only on Linux, for an AMD or Intel CPU and an AMD GPU.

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

El panel tiene cinco vistas, con un botón cada una en su fila de arriba: `1 General`, `2 Sesión`, `3 Máquina`,
`4 Procesos` y `5 Ecosistema`. Se cambia con un clic en el botón o con su tecla (`1` a `5`) con el panel enfocado
(ctrl+x tab, o un clic). La General es la de por defecto: un bloque por vista (sesión, trabajo en segundo plano
activo, máquina en una fila y ecosistema); el bloque sin nada que decir no sale y, si no caben todos, se quitan bloques
enteros desde el final y el botón de esa vista lleva «…». Con `/gvterm full`, cada bloque da más detalle mientras
quepa (todas las filas de segundo plano, la columna de máquina, las filas de `grun`). Cada botón lleva el peor estado de
su vista (`✗` un fallo, `◌` atención); por debajo de 62 columnas se queda en número e inicial (`1 G`), salvo el de la
vista activa, que guarda su nombre.

### Uso

- `/gvterm` abre el panel en la última vista usada; `/gvterm <vista>` cambia a ella (`general`, `sesion`, `maquina`,
  `procesos` o `ecosistema`) y abre el panel si estaba cerrado, sin quitar el teclado al prompt.
- `/gvterm full` lo abre a ventana entera (Esc lo devuelve a su sitio).
- `/gvterm mini` pone y quita una fila sobre el prompt: espera, segundo plano por tipo, contexto y coste. El mini y el
  panel nunca están a la vez.
- `/gvterm-full` y `/gvterm-mini` hacen lo mismo y salen al autocompletar. La ventana entera pide la pantalla completa
  de Claude Code; sin ella, el panel se abre donde quepa.
- Sigue el `LANG` del sistema; se cambia con `/gvterm-lang es` o `/gvterm-lang en`.

### Requisitos

- Claude Code con soporte de mods, en la terminal.
- `git` en el PATH.
- Opcional: `gh` con sesión iniciada (estado del CI), `curl` (modelos de IA locales) y `grun` (turnos de GPU y CPU).
- Temperaturas: solo en Linux, de CPU AMD o Intel y de GPU AMD.

Un mod ejecuta código dentro de tu sesión de Claude Code: lee `hooks/register.tsx` antes de instalarlo.

### Más

El manual completo, la instalación, los colores y el desarrollo: <https://github.com/Zeldris/galivelop-terminal#readme>. Licencia MIT: ver `LICENSE`.
