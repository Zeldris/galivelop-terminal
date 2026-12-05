# Temas de terminal

Los colores Galivelop para tu Emulador de terminal, en oscuro y en claro. El oscuro es el de por defecto. Los colores
salen de [`docs/marca.md`](../docs/marca.md).

## Qué hay

| Emulador de terminal | Carpeta | Archivos |
|---|---|---|
| Konsole | `konsole/` | `GalivelopDark` y `GalivelopLight`, cada uno `.colorscheme` y `.profile` |
| Kitty | `kitty/` | `galivelop-dark.conf`, `galivelop-light.conf` |
| Alacritty | `alacritty/` | `galivelop-dark.toml`, `galivelop-light.toml` |
| Ghostty | `ghostty/` | `Galivelop Dark`, `Galivelop Light` |
| GNOME Terminal | `gnome-terminal/` | `galivelop-dark.dconf`, `galivelop-light.dconf` |
| Windows Terminal | `windows-terminal/` | `galivelop-dark.json`, `galivelop-light.json` |

Ningún tema cambia tu tipografía. Te recomendamos JetBrains Mono.

## Cómo aplicarlo a mano

Los ejemplos usan el oscuro. Para el claro, cambia `dark` por `light` y `Dark` por `Light`. Guarda antes una copia de
la configuración que vayas a tocar.

### Konsole

1. Copia `konsole/GalivelopDark.colorscheme` y `konsole/GalivelopDark.profile` a `~/.local/share/konsole/`.
2. Abre Konsole y elige el perfil «Galivelop Dark».

El perfil pone los colores y el cursor. Parte de los ajustes de fábrica de Konsole. Si prefieres tu perfil, elige en su
apariencia el esquema «Galivelop Dark» y pon tú el cursor en `#6c5ce7`. Konsole no deja fijar el color de la selección (comprobado el 2026-12-04 en <https://docs.kde.org/stable_kf6/en/konsole/konsole/>).

### Kitty

1. Copia `kitty/galivelop-dark.conf` a `~/.config/kitty/`.
2. Añade a `~/.config/kitty/kitty.conf` la línea `include galivelop-dark.conf`.

### Alacritty

1. Copia `alacritty/galivelop-dark.toml` a `~/.config/alacritty/`.
2. Añade a `~/.config/alacritty/alacritty.toml`:

```toml
[general]
import = ["~/.config/alacritty/galivelop-dark.toml"]
```

Si ya tienes la tabla `[general]`, no la repitas: un TOML con dos no se lee. Pon la línea `import` dentro de la tuya o,
si ya tienes un `import`, añade la ruta a su lista.

`[general] import` existe desde Alacritty 0.14.0. Comprobado el 2026-12-04 en
<https://alacritty.org/config-alacritty.html> (historial en el
[CHANGELOG](https://github.com/alacritty/alacritty/blob/master/CHANGELOG.md)).

### Ghostty

1. Copia `ghostty/Galivelop Dark` a `~/.config/ghostty/themes/`.
2. Añade a la configuración de Ghostty la línea `theme = Galivelop Dark`.

### GNOME Terminal

1. Crea un perfil nuevo en sus preferencias.
2. Busca su identificador con `gsettings get org.gnome.Terminal.ProfilesList list`.
3. Carga el tema, con tu identificador en lugar de `ID`:

```sh
dconf load /org/gnome/terminal/legacy/profiles:/:ID/ < gnome-terminal/galivelop-dark.dconf
```

La orden cambia los colores y el nombre de ese perfil.

### Windows Terminal

1. Abre `settings.json` desde la configuración de Windows Terminal.
2. Pega el contenido de `windows-terminal/galivelop-dark.json` dentro de la lista `schemes`.
3. En tu perfil, pon `"colorScheme": "Galivelop Dark"`.

Windows Terminal no deja fijar el color del texto seleccionado (comprobado el 2026-12-04 en
<https://learn.microsoft.com/windows/terminal/customize-settings/color-schemes>).

## Cómo regenerarlos

No edites los archivos a mano. La paleta y los formatos están en
[`scripts/build_themes.py`](../scripts/build_themes.py). Desde la raíz del repo:

```sh
python3 scripts/build_themes.py          # escribe los temas
python3 scripts/build_themes.py --check  # falla si alguno es distinto, falta o sobra
```

En esta carpeta todo es generado salvo este README.

## Qué está comprobado

- Los tests (`python3 -m unittest discover -s scripts`) comparan los archivos con el generador y revisan sus colores.
- Los dos archivos de GNOME Terminal se han cargado y leído con `dconf`, en una base aislada y sin GNOME Terminal.
- Konsole 26.04.3 (comprobado el 2026-12-04) lista los dos perfiles desde una carpeta aislada. No se han visto sus colores.

Ningún tema se ha visto todavía en pantalla. Los pasos de arriba tampoco están probados. La prueba en emuladores reales
está pendiente (T13 de [`docs/roadmap.md`](../docs/roadmap.md)).
