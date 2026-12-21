# GVTerm (Galivelop Terminal)

[English](#english) · [Español](#español)

## English

A Claude Code mod, terminal themes and an Installer for Linux and Windows that sets them up for you.

### Download

The Installer installs and updates the Mod and applies a theme to the terminal emulators you tick.

| System | Download |
|---|---|
| Linux (AppImage) | [`galivelop-terminal-linux.AppImage`](https://github.com/Zeldris/galivelop-terminal/releases/latest/download/galivelop-terminal-linux.AppImage) |
| Linux (Debian, Ubuntu) | [`galivelop-terminal-linux.deb`](https://github.com/Zeldris/galivelop-terminal/releases/latest/download/galivelop-terminal-linux.deb) |
| Windows | [`galivelop-terminal-windows.exe`](https://github.com/Zeldris/galivelop-terminal/releases/latest/download/galivelop-terminal-windows.exe) |

- **The packages are not signed.** Windows may warn that the publisher is unknown. Check your download first against
  [`SHA256SUMS`](https://github.com/Zeldris/galivelop-terminal/releases/latest/download/SHA256SUMS), in the download
  folder: `sha256sum -c --ignore-missing SHA256SUMS` on Linux; on Windows (PowerShell),
  `Get-FileHash .\galivelop-terminal-windows.exe` and compare with its line.
- **The AppImage needs `libfuse2`**, which Ubuntu 22.04 and later do not ship: install it
  (`sudo apt install libfuse2`; from Ubuntu 24.04, `libfuse2t64`) or use the `.deb`. Make it executable:
  `chmod +x galivelop-terminal-linux.AppImage`.

Without the Installer: [install the Mod by hand](#install) and [apply a theme by hand](themes/README.md).

### The Mod

The user manual of the Mod. It runs inside Claude Code in the terminal, and its texts are in Spanish or English.

#### Commands

| Command | What it does |
|---|---|
| `/gvterm` | opens or closes the status panel |
| `/gvterm full` | opens the panel using the whole window (Esc puts it back) |
| `/gvterm mini` | shows or hides a one-row summary above the prompt |
| `/gvterm-full` | opens the panel in the whole window, like `/gvterm full` |
| `/gvterm-mini` | shows or hides the summary, like `/gvterm mini` |
| `/gvterm-lang` | says which language is in use |
| `/gvterm-lang es`, `/gvterm-lang en` | switches to Spanish or English |

The commands show up in autocomplete. The whole window needs Claude Code's full-screen mode; without it, the panel opens
wherever it fits. If the terminal is too narrow for the panel, it opens once the terminal is wider. The mini row and the
panel are never shown together.

#### Status line

Below the prompt, in this order: project and branch; what the session is doing or waiting for; model; context and usage
limits (5 h, week, spend) as percentages; CPU and GPU temperatures, unpushed commits (only if there are any) and a
`/gvterm` reminder.

The session state is one of these; when several apply, the first one in this list wins:

- `◌ waiting:` for you: permission (with the tool name), question, dialog, goal, sandbox or teammate.
- `◌ waiting:` a usage limit, with the time it resets when known.
- `● working`, with `+n` if there is also background work running.
- `● waiting: background (n)`: the session is only waiting for its background work.
- `✓ ready`.

When there is not enough room, the temperatures and the reminder go first, then the unpushed commits, the model, the
project and the context; the branch is shortened with `…`.

#### Mini summary

`/gvterm mini` puts one row above the prompt: the session state, background work by type (running subagents, shells,
monitors and workflows, and scheduled tasks), context and cost. With little room, items are dropped from the end.

#### Panel

`/gvterm` opens it. It has four columns (they wrap on narrow terminals):

| Column | Shows |
|---|---|
| SESSION | project, branch, current task and CI status, repository (uncommitted changes, unpushed commits or up to date), model |
| USAGE | context, tokens used out of the compaction limit (or the window), cost (`+` if some price is unknown), time left on the prompt cache (`◌ cold` once it has expired) |
| LIMITS | each usage limit with its percentage and the time left until it resets |
| MACHINE | CPU and GPU temperatures and the number of running subagents |

- **Current task:** taken from the branch name (`agent/<id>-…`), else from the `gw/current-task` file in the git
  folder, else from the scope of the last commit message (`type(T2): …`).
- **CI status:** that of the branch on GitHub, read with `gh` at startup and every 5 minutes. It turns seaweed green if
  it belongs to a commit other than the local one.
- **WORKFLOW:** a block under the columns, only in repositories that use Galivelop-workflow (with `.claude/gw.json`). It
  shows the next step, the open questions, the compactions of the session (against their budget, if there is one), the
  lines changed since the last review (and the review mark) and the modes.

#### Background work table

Under the columns, one row for each piece of background work: subagents, shells, monitors, workflows and scheduled
tasks. Columns: description, type, model and effort, tokens, status, time and cost. Model, tokens and cost are filled in
for subagents only (the local AI models below also show their name).

- Statuses: queued, waiting, working, idle, scheduled, done, failed, stopped and `○ ended` (it is no longer running, but
  how it ended is not known). Work GVTerm knows nothing about has the type `unknown`.
- `↳` marks work launched by a subagent. In the time column, `in 12m` says when a scheduled task fires and `↻` that it
  repeats.
- Finished items stay in the table for 30 s.
- Below 96 columns the type and the effort are hidden and the status is just its icon.

#### Local AI models

The table also lists the models loaded in AI servers on your machine. GVTerm asks them with `curl`:

| Server | Address |
|---|---|
| Ollama | `OLLAMA_HOST`, or `127.0.0.1:11434` |
| llama.cpp | `127.0.0.1:8080` |
| LM Studio | `127.0.0.1:1234` |

A model is `idle` until the session uses it, with `ollama run` or `ollama generate`, or with `curl` and a JSON body
sent to one of those addresses. The row then shows the prompt (or the command), the time since the request and, while
the call lasts, `working`.

#### GPU and CPU turns

If the `grun` of galivelop-runtime (0.6 or later) is on the PATH, the table also says, under the models, who holds the
GPU, the CPU and the other resources (`working`) and who is waiting for them (`waiting`), according to
`grun status --json`: type `grun`, the application, the resource and the time since then. These rows are not background
work and are not counted as such. When `grun` sees Ollama with models loaded and nobody holding the GPU, the row of
each of those models that the session has not used says `⚠ no GPU turn`.

On 2026-12-11 no tag of the galivelop-runtime repository had `grun status` yet: the latest one was v0.3.0, and the
command was on its `main` branch.

If `OLLAMA_HOST` is set and `GRUN_OLLAMA_URL` is not, GVTerm runs `grun` with `GRUN_OLLAMA_URL` taken from
`OLLAMA_HOST`, so that both look at the same Ollama. `grun` only accepts an Ollama on this machine (`localhost`,
`127.0.0.1` or `[::1]`): any other address is not passed to it.

#### Notices

Short messages that go away on their own:

- a subagent, shell, monitor or workflow ends (it stays longer if it failed or was stopped);
- the context reaches 80 % of the compaction limit;
- a usage limit reaches 90 %.

#### Tool labels and boxes

Every tool the agent uses has a label in front: `READ`, `EDIT`, `SHELL`, `AGENT`, `WEB`, `SKILL`, `MCP` or `OTHER`. A
failed one turns magenta with `✗`. Permission prompts and the agent's questions come in an amber box.

#### Settings

The Mod has no settings file. What changes its behavior:

- **Language:** the one chosen with `/gvterm-lang`, kept between sessions. If none was chosen, Spanish when the `LANG`
  environment variable starts with `es`, English otherwise.
- **Colors:** the `theme` of Claude Code's `/config` (see [Colors](#colors)).
- **Context percentage:** measured against the compaction limit when auto-compaction is on, else against the window.
- **`OLLAMA_HOST`:** environment variable with the address of Ollama; `grun` gets it too (see
  [GPU and CPU turns](#gpu-and-cpu-turns)).

#### Colors

| Color | Icon | Means |
|---|---|---|
| green | ✓ | fine or finished |
| light blue | ● | running |
| amber | ◌ | attention: waiting, queued or waiting for you |
| magenta | ✗ | failure, stopped or danger |
| seaweed green | ○ | ended, result unknown |

Figures with a limit (context, limits and temperatures) are green, amber or magenta without an icon. Indigo marks titles
and the model, ink marks data and seaweed green marks labels, including tool labels (a failing one turns magenta with
✗): they do not indicate status. The palette is the one in [`docs/marca.md`](docs/marca.md) (in Spanish): the light one
if the `/config` theme starts with "light", the dark one otherwise.

#### Requirements

- Claude Code with mod support (tested with 2.1.336) in the terminal.
- `git` on the PATH, for repository data.
- Optional: `gh` signed in, for CI status.
- Optional: `curl`, for local AI models.
- Temperatures: only on Linux, for an AMD or Intel CPU (`k10temp` or `coretemp` sensors) and an AMD GPU (`amdgpu` or `radeon`). On other machines they do not
  show; everything else works.

#### Install

The Mod, without the Installer.

From GitHub:

```bash
claude plugin marketplace add Zeldris/galivelop-terminal
claude plugin install gvterm@gvterm
```

Or from a local clone of the repository (the marketplace is read from it: do not delete or move it):

```bash
claude plugin marketplace add /path/to/repo
claude plugin install gvterm@gvterm
```

Open a new Claude Code session and type `/gvterm`.

To try it just once, without installing:

```bash
claude --plugin-dir /path/to/repo/mod
```

If you installed it back when the repository root was the mod, remove it (see "Update and remove") and install it again
([ADR 0001](docs/adr/0001-repo-en-mod-installer-themes.md), in Spanish).

A mod runs code inside your Claude Code session: read `mod/hooks/register.tsx` before installing it.

#### Update and remove

To update (with a local clone, run `git pull` in it first), then open a new session:

```bash
claude plugin marketplace update gvterm
claude plugin update gvterm@gvterm
```

To remove it:

```bash
claude plugin uninstall gvterm@gvterm
claude plugin marketplace remove gvterm
```

### Repository layout

| Folder | Contains |
|---|---|
| `mod/` | the Mod: the Claude Code plugin |
| `installer/` | the Installer; how to build it, in [`installer/README.md`](installer/README.md) |
| `themes/` | the terminal themes; how to apply them, in [`themes/README.md`](themes/README.md) |

The root holds the marketplace (`.claude-plugin/marketplace.json`), which points to `./mod`: installing copies only the
Mod.

### Development

The mod is in `mod/`. From the repository root:

```bash
claude plugin validate .
claude plugin validate mod
claude plugin test mod
python3 scripts/check_changelog.py
python3 -m unittest discover -s scripts
```

### License

MIT: see `LICENSE`.

## Español

Mod para Claude Code, Temas de terminal y un Instalador para Linux y Windows que los pone por ti.

### Descargar

El Instalador instala y actualiza el Mod y aplica un Tema a los Emuladores de terminal que marques.

| Sistema | Descarga |
|---|---|
| Linux (AppImage) | [`galivelop-terminal-linux.AppImage`](https://github.com/Zeldris/galivelop-terminal/releases/latest/download/galivelop-terminal-linux.AppImage) |
| Linux (Debian, Ubuntu) | [`galivelop-terminal-linux.deb`](https://github.com/Zeldris/galivelop-terminal/releases/latest/download/galivelop-terminal-linux.deb) |
| Windows | [`galivelop-terminal-windows.exe`](https://github.com/Zeldris/galivelop-terminal/releases/latest/download/galivelop-terminal-windows.exe) |

- **Los paquetes no llevan firma.** Windows puede avisar de que el editor es desconocido. Comprueba antes la descarga
  con [`SHA256SUMS`](https://github.com/Zeldris/galivelop-terminal/releases/latest/download/SHA256SUMS), en la carpeta
  de la descarga: `sha256sum -c --ignore-missing SHA256SUMS` en Linux; en Windows (PowerShell),
  `Get-FileHash .\galivelop-terminal-windows.exe` y compara con su línea.
- **El AppImage pide `libfuse2`**, que Ubuntu 22.04 y posteriores no traen: instálalo
  (`sudo apt install libfuse2`; desde Ubuntu 24.04, `libfuse2t64`) o usa el `.deb`. Dale permiso de ejecución:
  `chmod +x galivelop-terminal-linux.AppImage`.

Sin el Instalador: [instala el Mod a mano](#instalar) y [aplica un Tema a mano](themes/README.md).

### El Mod

El manual del Mod. Corre dentro de Claude Code en la terminal y sus textos van en castellano o en inglés.

#### Órdenes

| Orden | Qué hace |
|---|---|
| `/gvterm` | abre o cierra el panel de estado |
| `/gvterm full` | abre el panel a ventana entera (Esc lo devuelve a su sitio) |
| `/gvterm mini` | pone o quita un resumen de una fila sobre el prompt |
| `/gvterm-full` | abre el panel a ventana entera, como `/gvterm full` |
| `/gvterm-mini` | pone o quita el resumen, como `/gvterm mini` |
| `/gvterm-lang` | dice en qué idioma está |
| `/gvterm-lang es`, `/gvterm-lang en` | lo pone en castellano o en inglés |

Las órdenes salen al autocompletar. La ventana entera pide la pantalla completa de Claude Code; sin ella, el panel se
abre donde quepa. Si la terminal es demasiado estrecha para el panel, se abre cuando sea más ancha. El mini y el panel
nunca están a la vez.

#### Línea de estado

Bajo el prompt, en este orden: proyecto y rama; qué hace o qué espera la sesión; modelo; contexto y límites de uso
(5 h, semana, gasto) en porcentaje; temperaturas de CPU y GPU, commits sin subir (solo si los hay) y un recordatorio de
`/gvterm`.

El estado de la sesión es uno de estos; si valen varios, manda el primero de la lista:

- `◌ espera:` algo tuyo: permiso (con el nombre de la herramienta), pregunta, diálogo, objetivo, sandbox o compañero.
- `◌ espera:` un límite de uso, con la hora a la que se reinicia si se sabe.
- `● trabajando`, con `+n` si además hay trabajo en segundo plano en marcha.
- `● espera: 2.º plano (n)`: la sesión solo espera a su trabajo en segundo plano.
- `✓ lista`.

Si no cabe, salen primero las temperaturas y el recordatorio, luego los commits sin subir, el modelo, el proyecto y el
contexto; la rama se acorta con `…`.

#### Resumen mini

`/gvterm mini` pone una fila sobre el prompt: el estado de la sesión, el trabajo en segundo plano por tipo (subagentes,
shells, monitores y workflows en marcha, y tareas programadas), el contexto y el coste. Con poco sitio, se quitan
trozos desde el final.

#### Panel

Lo abre `/gvterm`. Tiene cuatro columnas (pasan de línea en terminales estrechas):

| Columna | Muestra |
|---|---|
| SESIÓN | proyecto, rama, tarea en curso y estado del CI, repositorio (cambios sin commit, commits sin subir o al día), modelo |
| USO | contexto, tokens usados sobre el tope de compactación (o la ventana), coste (`+` si falta algún precio), tiempo que le queda a la caché del prompt (`◌ fría` si ya caducó) |
| LÍMITES | cada límite de uso con su porcentaje y el tiempo que falta para que se reinicie |
| MÁQUINA | temperaturas de CPU y GPU y número de subagentes en marcha |

- **Tarea en curso:** sale del nombre de la rama (`agent/<id>-…`); si no, del archivo `gw/current-task` de la carpeta
  de git; si no, del ámbito del último mensaje de commit (`tipo(T2): …`).
- **Estado del CI:** el de la rama en GitHub, leído con `gh` al empezar y cada 5 minutos. Sale en alga si es de un
  commit distinto del local.
- **FLUJO:** un bloque bajo las columnas, solo en repositorios que usan Galivelop-workflow (con `.claude/gw.json`).
  Muestra el siguiente paso, las preguntas abiertas, las compactaciones de la sesión (frente a su presupuesto, si lo
  hay), las líneas cambiadas desde la última revisión (y la marca de revisión) y los modos.

#### Tabla de trabajo en segundo plano

Bajo las columnas, una fila por cada trabajo en segundo plano: subagentes, shells, monitores, workflows y tareas
programadas. Columnas: descripción, tipo, modelo y esfuerzo, tokens, estado, tiempo y coste. Modelo, tokens y coste
solo se rellenan en los subagentes (los modelos de IA locales de más abajo muestran además su nombre).

- Estados: en cola, espera, trabaja, reposo, programada, terminado, falló, detenido y `○ acabó` (ya no corre, pero no se
  sabe cómo acabó). Un trabajo del que GVTerm no sabe nada sale con tipo `desconocido`.
- `↳` marca lo que lanzó un subagente. En la columna del tiempo, `en 12m` dice cuándo salta una tarea programada y `↻`
  que se repite.
- Los terminados siguen 30 s en la tabla.
- Con menos de 96 columnas se ocultan el tipo y el esfuerzo, y el estado queda en icono.

#### Modelos de IA locales

La tabla lista además los modelos cargados en servidores de IA de tu equipo. GVTerm les pregunta con `curl`:

| Servidor | Dirección |
|---|---|
| Ollama | `OLLAMA_HOST`, o `127.0.0.1:11434` |
| llama.cpp | `127.0.0.1:8080` |
| LM Studio | `127.0.0.1:1234` |

Un modelo está en `reposo` hasta que la sesión lo usa, con `ollama run` u `ollama generate`, o con `curl` y un cuerpo
JSON enviado a una de esas direcciones. La fila muestra entonces el prompt (o la orden), el tiempo desde la petición y,
mientras dura la llamada, `trabaja`.

#### Turnos de GPU y CPU

Si en el PATH está el `grun` de galivelop-runtime (0.6 o posterior), la tabla dice además, debajo de los modelos, quién
tiene la GPU, la CPU y los demás recursos (`trabaja`) y quién espera por ellos (`espera`), según `grun status --json`:
tipo `grun`, la aplicación, el recurso y el tiempo desde entonces. Estas filas no son trabajo en segundo plano ni
cuentan como tal. Cuando `grun` ve a Ollama con modelos cargados y a nadie con la GPU, la fila de cada uno de esos
modelos que la sesión no ha usado dice `⚠ sin turno de GPU`.

El 2026-12-11 ninguna etiqueta del repositorio de galivelop-runtime tenía aún `grun status`: la última era v0.3.0, y la
orden estaba en su rama `main`.

Si hay `OLLAMA_HOST` y no `GRUN_OLLAMA_URL`, GVTerm llama a `grun` con `GRUN_OLLAMA_URL` sacada de `OLLAMA_HOST`, para
que los dos miren el mismo Ollama. `grun` solo admite un Ollama de esta máquina (`localhost`, `127.0.0.1` o `[::1]`):
otra dirección no se le pasa.

#### Avisos

Mensajes breves que se van solos:

- termina un subagente, un shell, un monitor o un workflow (dura más si falló o se detuvo);
- el contexto llega al 80 % del tope de compactación;
- un límite de uso llega al 90 %;
- la RAM, el disco (`~` o `/tmp`), la batería o la temperatura de la CPU o la GPU pasan a peligro (magenta) y siguen
  así en dos lecturas seguidas; el de la RAM nombra el proceso que más usa.

#### Etiquetas de herramienta y recuadros

Cada herramienta que usa el agente lleva delante una etiqueta: `LEE`, `EDITA`, `SHELL`, `AGENTE`, `WEB`, `SKILL`, `MCP`
u `OTRA`. La que falla sale en magenta con `✗`. Las confirmaciones de permisos y las preguntas del agente van en un
recuadro ámbar.

#### Ajustes

El Mod no tiene archivo de ajustes. Esto cambia lo que hace:

- **Idioma:** el elegido con `/gvterm-lang`, que se guarda entre sesiones. Sin elegir, castellano si la variable de
  entorno `LANG` empieza por `es`, e inglés en otro caso.
- **Colores:** el `theme` del `/config` de Claude Code (ver [Colores](#colores)).
- **Porcentaje de contexto:** se mide contra el tope de compactación si la compactación automática está activa; si no,
  contra la ventana.
- **`OLLAMA_HOST`:** variable de entorno con la dirección de Ollama; `grun` la recibe también (ver
  [Turnos de GPU y CPU](#turnos-de-gpu-y-cpu)).

#### Colores

| Color | Icono | Significa |
|---|---|---|
| verde | ✓ | bien o terminado |
| celeste | ● | en marcha |
| ámbar | ◌ | atención: en espera, en cola o pendiente de ti |
| magenta | ✗ | fallo, detenido o peligro |
| alga | ○ | acabó, sin saber cómo |

Las cifras con límite (contexto, límites y temperaturas) llevan verde, ámbar o magenta sin icono. El índigo marca
títulos y modelo, la tinta los datos y el alga las etiquetas, también las de herramienta (la que falla, en magenta con
✗): no indican estado. La paleta es la de [`docs/marca.md`](docs/marca.md): la clara si el tema de `/config` empieza
por «light», la oscura en cualquier otro caso.

#### Requisitos

- Claude Code con soporte de mods (probado con la 2.1.336) en la terminal.
- `git` en el PATH, para los datos del repositorio.
- Opcional: `gh` con sesión iniciada, para el estado del CI.
- Opcional: `curl`, para los modelos de IA locales.
- Temperaturas: solo en Linux, de CPU AMD o Intel (sensores `k10temp` o `coretemp`) y de GPU AMD (`amdgpu` o `radeon`). En otros equipos no salen; el resto funciona.

#### Instalar

El Mod, sin el Instalador.

Desde GitHub:

```bash
claude plugin marketplace add Zeldris/galivelop-terminal
claude plugin install gvterm@gvterm
```

O desde un clon local del repositorio (el marketplace se lee desde él: no lo borres ni lo muevas):

```bash
claude plugin marketplace add /ruta/al/repo
claude plugin install gvterm@gvterm
```

Abre una sesión nueva de Claude Code y escribe `/gvterm`.

Para probarlo una sola vez, sin instalar:

```bash
claude --plugin-dir /ruta/al/repo/mod
```

Si lo instalaste cuando la raíz del repositorio era el mod, quítalo (ver «Actualizar y quitar») y vuelve a instalarlo
([ADR 0001](docs/adr/0001-repo-en-mod-installer-themes.md)).

Un mod ejecuta código dentro de tu sesión de Claude Code: lee `mod/hooks/register.tsx` antes de instalarlo.

#### Actualizar y quitar

Para actualizar (con un clon local, primero `git pull` en él), y después abre una sesión nueva:

```bash
claude plugin marketplace update gvterm
claude plugin update gvterm@gvterm
```

Para quitarlo:

```bash
claude plugin uninstall gvterm@gvterm
claude plugin marketplace remove gvterm
```

### Estructura del repositorio

| Carpeta | Contiene |
|---|---|
| `mod/` | el Mod: el plugin de Claude Code |
| `installer/` | el Instalador; cómo compilarlo, en [`installer/README.md`](installer/README.md) |
| `themes/` | los Temas de terminal; cómo aplicarlos, en [`themes/README.md`](themes/README.md) |

En la raíz está el marketplace (`.claude-plugin/marketplace.json`), que apunta a `./mod`: instalar copia solo el Mod.

### Desarrollo

El mod está en `mod/`. Desde la raíz del repositorio:

```bash
claude plugin validate .
claude plugin validate mod
claude plugin test mod
python3 scripts/check_changelog.py
python3 -m unittest discover -s scripts
```

### Licencia

MIT: ver `LICENSE`.
