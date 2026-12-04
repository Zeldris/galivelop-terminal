# GVTerm (Galivelop Terminal)

Mod para Claude Code, en castellano o inglés: línea de estado bajo el prompt, panel de estado con `/gvterm` (con la
tabla de subagentes), una etiqueta con su tipo delante de cada herramienta y confirmaciones y preguntas recuadradas.

## Uso

- `/gvterm` abre el panel; `/gvterm full` lo abre a ventana entera (Esc lo devuelve a su sitio).
- `/gvterm mini` pone y quita una fila sobre el prompt: espera, segundo plano por tipo, contexto y coste. El mini y el
  panel nunca están a la vez.
- `/gvterm-full` y `/gvterm-mini` hacen lo mismo y salen al autocompletar. La ventana entera pide la pantalla completa
  de Claude Code; sin ella, el panel se abre donde quepa.
- Sigue el `LANG` del sistema; se cambia con `/gvterm-lang es` o `/gvterm-lang en`.

## Requisitos

- Claude Code con soporte de mods, en la terminal.
- `git` en el PATH; opcional, `gh` con sesión iniciada para el estado del CI.
- Temperaturas: solo en Linux con CPU y GPU AMD.

## English

GVTerm is a Claude Code mod: status line, `/gvterm` status panel with a background-work table (`/gvterm full`: whole window; `/gvterm mini`: one row above the
prompt), tool labels and highlighted prompts. Switch language with `/gvterm-lang en`. Temperatures show only on Linux with AMD sensors.

A mod runs code inside your Claude Code session: read `hooks/register.tsx` before installing it.

## Más

Instalación, colores y desarrollo: <https://github.com/Zeldris/galivelop-terminal#readme>. Licencia MIT: ver `LICENSE`.
