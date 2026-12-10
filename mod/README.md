# GVTerm (Galivelop Terminal)

[English](#english) · [Español](#español)

## English

A Claude Code mod, in Spanish or English: status line below the prompt, status panel with `/gvterm` (with the subagent
table), a label with its type before every tool, and boxed permission prompts and questions.

### Usage

- `/gvterm` opens the panel; `/gvterm full` opens it using the whole window (Esc puts it back).
- `/gvterm mini` shows and hides a one-row summary above the prompt: what is being waited for, background work by type,
  context and cost. The mini row and the panel are never shown together.
- `/gvterm-full` and `/gvterm-mini` do the same and show up in autocomplete. The whole window needs Claude Code's
  full-screen mode; without it, the panel opens wherever it fits.
- It follows the system `LANG`; change it with `/gvterm-lang es` or `/gvterm-lang en`.

### Requirements

- Claude Code with mod support, in the terminal.
- `git` on the PATH; optionally, `gh` signed in for CI status.
- Temperatures: only on Linux, for an AMD or Intel CPU and an AMD GPU.

A mod runs code inside your Claude Code session: read `hooks/register.tsx` before installing it.

### More

Installation, colors and development: <https://github.com/Zeldris/galivelop-terminal#readme>. MIT license: see
`LICENSE`.

## Español

Mod para Claude Code, en castellano o inglés: línea de estado bajo el prompt, panel de estado con `/gvterm` (con la
tabla de subagentes), una etiqueta con su tipo delante de cada herramienta y confirmaciones y preguntas recuadradas.

### Uso

- `/gvterm` abre el panel; `/gvterm full` lo abre a ventana entera (Esc lo devuelve a su sitio).
- `/gvterm mini` pone y quita una fila sobre el prompt: espera, segundo plano por tipo, contexto y coste. El mini y el
  panel nunca están a la vez.
- `/gvterm-full` y `/gvterm-mini` hacen lo mismo y salen al autocompletar. La ventana entera pide la pantalla completa
  de Claude Code; sin ella, el panel se abre donde quepa.
- Sigue el `LANG` del sistema; se cambia con `/gvterm-lang es` o `/gvterm-lang en`.

### Requisitos

- Claude Code con soporte de mods, en la terminal.
- `git` en el PATH; opcional, `gh` con sesión iniciada para el estado del CI.
- Temperaturas: solo en Linux, de CPU AMD o Intel y de GPU AMD.

Un mod ejecuta código dentro de tu sesión de Claude Code: lee `hooks/register.tsx` antes de instalarlo.

### Más

Instalación, colores y desarrollo: <https://github.com/Zeldris/galivelop-terminal#readme>. Licencia MIT: ver `LICENSE`.
