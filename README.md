# GVTerm (Galivelop Terminal)

Mod para Claude Code, en castellano o inglés:

- Línea de estado bajo el prompt: proyecto, rama, modelo, contexto, límites, temperaturas y commits sin subir.
- Panel de estado con `/gvterm` (incluye la tabla de subagentes).
- Tabla de subagentes: tipo, modelo y esfuerzo, tokens, estado, tiempo y gasto. Los terminados siguen 2 minutos en
  la tabla y sale un aviso al acabar o fallar. Con menos de 96 columnas se oculta el tipo y el estado queda en icono.
- Tarea en curso (rama `agent/<id>-…`, marca `gw/current-task` o último commit) y estado del CI de la rama (con `gh`,
  cada 5 minutos; en gris si es de otro commit).
- Etiquetas de color delante de cada herramienta, y confirmaciones y preguntas recuadradas.

## Colores

| Color | Icono | Significa |
|---|---|---|
| verde | ✓ | bien o terminado |
| celeste | ● | en marcha |
| amarillo | ◌ | en espera, en cola o requiere tu atención |
| rojo | ✗ | fallo, detenido o peligro |

El azul son títulos, el morado el modelo, el claro datos y el gris etiquetas: no indican estado.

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

O desde un zip de `dist/`: descomprime la carpeta en un sitio fijo (el mod se lee desde ella: no la borres ni la muevas) y, desde una terminal:

```bash
claude plugin marketplace add /ruta/a/gvterm
claude plugin install gvterm@gvterm
```

Abre una sesión nueva de Claude Code y escribe `/gvterm`.

Para probarlo una sola vez, sin instalar:

```bash
claude --plugin-dir /ruta/a/gvterm
```

## Desarrollo

La raíz del repositorio es el mod. Desde ella:

```bash
claude plugin validate .
claude plugin test .
```

Para el zip de una versión (sin las pruebas), súbela en `.claude-plugin/plugin.json` y:

```bash
tmp=$(mktemp -d) && mkdir "$tmp/gvterm" && cp -r .claude-plugin hooks README.md LICENSE tsconfig.json "$tmp/gvterm/" &&
rm -rf "$tmp/gvterm/.claude-plugin/types" "$tmp/gvterm/hooks/"*.test.ts &&
(cd "$tmp" && zip -qr gvterm.zip gvterm) && mv "$tmp/gvterm.zip" dist/gvterm-X.Y.Z.zip
```

## Idioma

Sigue el `LANG` del sistema. Se cambia con `/gvterm-lang es` o `/gvterm-lang en`.

## Actualizar y quitar

Para actualizar, sustituye el contenido de la carpeta y ejecuta `/reload-plugins`.

```bash
claude plugin uninstall gvterm@gvterm
claude plugin marketplace remove gvterm
```

## English

GVTerm is a Claude Code mod: status line, `/gvterm` status panel, colored tool labels and highlighted prompts.
Unzip it somewhere permanent, then run `claude plugin marketplace add /path/to/gvterm` and
`claude plugin install gvterm@gvterm`. Switch language with `/gvterm-lang en`.
Temperatures show only on Linux with AMD sensors.

A mod runs code inside your Claude Code session: read `hooks/register.tsx` before installing it.

## Licencia

MIT: ver `LICENSE`.
