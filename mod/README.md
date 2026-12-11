# GVTerm (Galivelop Terminal)

[English](#english) · [Español](#español)

## English

A Claude Code mod, in Spanish or English: status line below the prompt, status panel with `/gvterm`, a label with its
type before every tool, boxed permission prompts and questions, and short notices.

The panel shows the session, usage, limits and machine; in repositories that use Galivelop-workflow, its state too.
Under that, a table with the background work (subagents, shells, monitors, workflows and scheduled tasks), the models
loaded in Ollama, llama.cpp or LM Studio and, with the `grun` of galivelop-runtime, who holds or waits for the GPU and
the CPU.

### Usage

- `/gvterm` opens the panel; `/gvterm full` opens it using the whole window (Esc puts it back).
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

### Uso

- `/gvterm` abre el panel; `/gvterm full` lo abre a ventana entera (Esc lo devuelve a su sitio).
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
