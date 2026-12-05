# GVTerm (Galivelop Terminal)

Mod para Claude Code, en castellano o inglés:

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

## Estructura del repositorio

| Carpeta | Contiene |
|---|---|
| `mod/` | el Mod: el plugin de Claude Code |
| `installer/` | el Instalador (todavía sin código) |
| `themes/` | los Temas de terminal; cómo aplicarlos, en [`themes/README.md`](themes/README.md) |

En la raíz está el marketplace (`.claude-plugin/marketplace.json`), que apunta a `./mod`: instalar copia solo el Mod.

## Colores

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

## Requisitos

- Claude Code con soporte de mods (probado con la 2.1.336) en la terminal.
- `git` en el PATH, para los datos del repositorio.
- Opcional: `gh` con sesión iniciada, para el estado del CI.
- Temperaturas: solo en Linux con CPU y GPU AMD (sensores `k10temp` y `amdgpu`). En otros equipos no salen; el resto funciona.

## Instalar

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

## Desarrollo

El mod está en `mod/`. Desde la raíz del repositorio:

```bash
claude plugin validate .
claude plugin validate mod
claude plugin test mod
python3 scripts/check_changelog.py
python3 -m unittest discover -s scripts
```

## Idioma

Sigue el `LANG` del sistema. Se cambia con `/gvterm-lang es` o `/gvterm-lang en`.

## Actualizar y quitar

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

## English

GVTerm is a Claude Code mod: status line, `/gvterm` status panel (`/gvterm full` or `/gvterm-full` for the whole window, `/gvterm mini` or `/gvterm-mini` for a one-row summary above the prompt), tool labels and highlighted prompts.
Run `claude plugin marketplace add Zeldris/galivelop-terminal` (or the path of a local clone) and
`claude plugin install gvterm@gvterm`. If you installed it with the repository root as the plugin, uninstall it, remove
the marketplace and install again. Switch language with `/gvterm-lang en`.
Temperatures show only on Linux with AMD sensors.

A mod runs code inside your Claude Code session: read `mod/hooks/register.tsx` before installing it.

## Licencia

MIT: ver `LICENSE`.
