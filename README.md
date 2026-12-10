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

The Mod speaks Spanish or English:

- Status line below the prompt: project, branch, model, context, limits, temperatures and unpushed commits.
- Status panel with `/gvterm` (includes the subagent table). `/gvterm full` opens it using the whole window (Esc puts
  it back) and `/gvterm mini` shows and hides a one-row summary above the prompt: what is being waited for, background
  work by type, context and cost.
  The mini row and the panel are never shown together. `/gvterm-full` and `/gvterm-mini` show up in autocomplete;
  without Claude Code's full-screen mode, the panel opens wherever it fits.
- Background work table: type, model and effort, tokens, status, time and cost. Finished items stay in the table for
  30 s and a notice appears when one ends or fails. Below 96 columns the type is hidden and the status is just its icon.
- Current task (branch `agent/<id>-…`, `gw/current-task` mark or last commit) and CI status of the branch (with `gh`,
  every 5 minutes; in seaweed green if it belongs to another commit).
- A label with its type before every tool, and boxed permission prompts and questions.

### Repository layout

| Folder | Contains |
|---|---|
| `mod/` | the Mod: the Claude Code plugin |
| `installer/` | the Installer; how to build it, in [`installer/README.md`](installer/README.md) |
| `themes/` | the terminal themes; how to apply them, in [`themes/README.md`](themes/README.md) |

The root holds the marketplace (`.claude-plugin/marketplace.json`), which points to `./mod`: installing copies only the
Mod.

### Colors

| Color | Icon | Means |
|---|---|---|
| green | ✓ | fine or finished |
| light blue | ● | running |
| amber | ◌ | attention: waiting, queued or waiting for you |
| magenta | ✗ | failure, stopped or danger |

Figures with a limit (context, limits and temperatures) are green, amber or magenta without an icon. Indigo marks titles
and the model, ink marks data and seaweed green marks labels, including tool labels (a failing one turns magenta with
✗): they do not indicate status. The palette is the one in [`docs/marca.md`](docs/marca.md) (in Spanish): the light one
if the `/config` theme starts with "light", the dark one otherwise.

### Requirements

- Claude Code with mod support (tested with 2.1.336) in the terminal.
- `git` on the PATH, for repository data.
- Optional: `gh` signed in, for CI status.
- Temperatures: only on Linux, for an AMD or Intel CPU (`k10temp` or `coretemp` sensors) and an AMD GPU (`amdgpu` or `radeon`). On other machines they do not
  show; everything else works.

### Install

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

### Development

The mod is in `mod/`. From the repository root:

```bash
claude plugin validate .
claude plugin validate mod
claude plugin test mod
python3 scripts/check_changelog.py
python3 -m unittest discover -s scripts
```

### Language

It follows the system `LANG`. Change it with `/gvterm-lang es` or `/gvterm-lang en`.

### Update and remove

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

El Mod va en castellano o inglés:

- Línea de estado bajo el prompt: proyecto, rama, modelo, contexto, límites, temperaturas y commits sin subir.
- Panel de estado con `/gvterm` (incluye la tabla de subagentes). `/gvterm full` lo abre a ventana entera (Esc lo
  devuelve a su sitio) y `/gvterm mini` pone y quita una fila sobre el prompt: espera, segundo plano por tipo,
  contexto y coste.
  El mini y el panel nunca están a la vez. `/gvterm-full` y `/gvterm-mini` salen al autocompletar; sin la pantalla
  completa de Claude Code, el panel se abre donde quepa.
- Tabla de segundo plano: tipo, modelo y esfuerzo, tokens, estado, tiempo y coste. Los terminados siguen 30 s en
  la tabla y sale un aviso al acabar o fallar. Con menos de 96 columnas se oculta el tipo y el estado queda en icono.
- Tarea en curso (rama `agent/<id>-…`, marca `gw/current-task` o último commit) y estado del CI de la rama (con `gh`,
  cada 5 minutos; en alga si es de otro commit).
- Una etiqueta con su tipo delante de cada herramienta, y confirmaciones y preguntas recuadradas.

### Estructura del repositorio

| Carpeta | Contiene |
|---|---|
| `mod/` | el Mod: el plugin de Claude Code |
| `installer/` | el Instalador; cómo compilarlo, en [`installer/README.md`](installer/README.md) |
| `themes/` | los Temas de terminal; cómo aplicarlos, en [`themes/README.md`](themes/README.md) |

En la raíz está el marketplace (`.claude-plugin/marketplace.json`), que apunta a `./mod`: instalar copia solo el Mod.

### Colores

| Color | Icono | Significa |
|---|---|---|
| verde | ✓ | bien o terminado |
| celeste | ● | en marcha |
| ámbar | ◌ | atención: en espera, en cola o pendiente de ti |
| magenta | ✗ | fallo, detenido o peligro |

Las cifras con límite (contexto, límites y temperaturas) llevan verde, ámbar o magenta sin icono. El índigo marca
títulos y modelo, la tinta los datos y el alga las etiquetas, también las de herramienta (la que falla, en magenta con
✗): no indican estado. La paleta es la de [`docs/marca.md`](docs/marca.md): la clara si el tema de `/config` empieza
por «light», la oscura en cualquier otro caso.

### Requisitos

- Claude Code con soporte de mods (probado con la 2.1.336) en la terminal.
- `git` en el PATH, para los datos del repositorio.
- Opcional: `gh` con sesión iniciada, para el estado del CI.
- Temperaturas: solo en Linux, de CPU AMD o Intel (sensores `k10temp` o `coretemp`) y de GPU AMD (`amdgpu` o `radeon`). En otros equipos no salen; el resto funciona.

### Instalar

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

### Desarrollo

El mod está en `mod/`. Desde la raíz del repositorio:

```bash
claude plugin validate .
claude plugin validate mod
claude plugin test mod
python3 scripts/check_changelog.py
python3 -m unittest discover -s scripts
```

### Idioma

Sigue el `LANG` del sistema. Se cambia con `/gvterm-lang es` o `/gvterm-lang en`.

### Actualizar y quitar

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

### Licencia

MIT: ver `LICENSE`.
