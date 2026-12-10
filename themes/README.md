# Terminal themes / Temas de terminal

[English](#english) · [Español](#español)

## English

The Galivelop colors for your terminal emulator, dark and light. Dark is the default. The colors come from
[`docs/marca.md`](../docs/marca.md) (in Spanish).

### What is here

| Terminal emulator | Folder | Files |
|---|---|---|
| Konsole | `konsole/` | `GalivelopDark` and `GalivelopLight`, each a `.colorscheme` and a `.profile` |
| Kitty | `kitty/` | `galivelop-dark.conf`, `galivelop-light.conf` |
| Alacritty | `alacritty/` | `galivelop-dark.toml`, `galivelop-light.toml` |
| Ghostty | `ghostty/` | `Galivelop Dark`, `Galivelop Light` |
| GNOME Terminal | `gnome-terminal/` | `galivelop-dark.dconf`, `galivelop-light.dconf` |
| Windows Terminal | `windows-terminal/` | `galivelop-dark.json`, `galivelop-light.json` |

No theme sets a font. We recommend JetBrains Mono. The practical exception is the Konsole profile: it starts from the
factory settings, so choosing it switches you to Konsole's default font; to keep yours, use only the color scheme.

### How to apply it by hand

The examples use the dark theme. For the light one, change `dark` to `light` and `Dark` to `Light`. First back up any
configuration you are about to touch.

#### Konsole

1. Copy `konsole/GalivelopDark.colorscheme` and `konsole/GalivelopDark.profile` to `~/.local/share/konsole/`.
2. Open Konsole and choose the "Galivelop Dark" profile.

The profile sets the colors and the cursor. It starts from Konsole's factory settings. If you prefer your own profile,
choose the "Galivelop Dark" scheme in its appearance settings and set the cursor yourself to the `CustomCursorColor` in
the `.profile` (RGB). Konsole does not let you fix the selection color (as of 2026-12-04; source:
<https://docs.kde.org/stable_kf6/en/konsole/konsole/>).

#### Kitty

1. Copy `kitty/galivelop-dark.conf` to `~/.config/kitty/`.
2. Add the line `include galivelop-dark.conf` to `~/.config/kitty/kitty.conf`.

#### Alacritty

1. Copy `alacritty/galivelop-dark.toml` to `~/.config/alacritty/`.
2. Add to `~/.config/alacritty/alacritty.toml`:

```toml
[general]
import = ["~/.config/alacritty/galivelop-dark.toml"]
```

If you already have a `[general]` table, do not repeat it: a TOML file with two cannot be read. Put the `import` line
inside yours or, if you already have an `import`, add the path to its list.

`[general] import` exists since Alacritty 0.14.0 (as of 2026-12-04; source:
<https://alacritty.org/config-alacritty.html> and its
[CHANGELOG](https://github.com/alacritty/alacritty/blob/master/CHANGELOG.md)).

#### Ghostty

1. Copy `ghostty/Galivelop Dark` to `~/.config/ghostty/themes/`.
2. Add the line `theme = Galivelop Dark` to the Ghostty configuration.

#### GNOME Terminal

1. Create a new profile in its preferences.
2. Find its identifier with `gsettings get org.gnome.Terminal.ProfilesList list`.
3. Load the theme, with your identifier instead of `ID`:

```sh
dconf load /org/gnome/terminal/legacy/profiles:/:ID/ < gnome-terminal/galivelop-dark.dconf
```

The command changes the colors and the name of that profile.

#### Windows Terminal

1. Open `settings.json` from the Windows Terminal settings.
2. Paste the contents of `windows-terminal/galivelop-dark.json` inside the `schemes` list.
3. In your profile, set `"colorScheme": "Galivelop Dark"`.

Windows Terminal does not let you fix the color of the selected text (as of 2026-12-04; source:
<https://learn.microsoft.com/windows/terminal/customize-settings/color-schemes>).

### How to regenerate them

Do not edit the files by hand. The palette and the formats are in
[`scripts/build_themes.py`](../scripts/build_themes.py). From the repo root:

```sh
python3 scripts/build_themes.py          # writes the themes
python3 scripts/build_themes.py --check  # fails if any differs, is missing or is extra
```

Everything in this folder is generated except this README.

### What has been checked

- The tests (`python3 -m unittest discover -s scripts`) compare the files with the generator and review their colors.
- The two GNOME Terminal files have been loaded and read back with `dconf`, in an isolated database and without GNOME
  Terminal.
- Konsole 26.04.3 (checked on 2026-12-04) lists both profiles from an isolated folder. Their colors have not been seen.

No theme has been seen on screen yet. The steps above have not been tried either. Testing on real terminal emulators is
pending (T13 in [`docs/roadmap.md`](../docs/roadmap.md)).

## Español

Los colores Galivelop para tu Emulador de terminal, en oscuro y en claro. El oscuro es el de por defecto. Los colores
salen de [`docs/marca.md`](../docs/marca.md).

### Qué hay

| Emulador de terminal | Carpeta | Archivos |
|---|---|---|
| Konsole | `konsole/` | `GalivelopDark` y `GalivelopLight`, cada uno `.colorscheme` y `.profile` |
| Kitty | `kitty/` | `galivelop-dark.conf`, `galivelop-light.conf` |
| Alacritty | `alacritty/` | `galivelop-dark.toml`, `galivelop-light.toml` |
| Ghostty | `ghostty/` | `Galivelop Dark`, `Galivelop Light` |
| GNOME Terminal | `gnome-terminal/` | `galivelop-dark.dconf`, `galivelop-light.dconf` |
| Windows Terminal | `windows-terminal/` | `galivelop-dark.json`, `galivelop-light.json` |

Ningún tema fija una tipografía. Te recomendamos JetBrains Mono. La excepción práctica es el perfil de Konsole: parte de
los ajustes de fábrica, así que al elegirlo pasas a la fuente por defecto de Konsole; para conservar la tuya, usa solo
el esquema de color.

### Cómo aplicarlo a mano

Los ejemplos usan el oscuro. Para el claro, cambia `dark` por `light` y `Dark` por `Light`. Guarda antes una copia de
la configuración que vayas a tocar.

#### Konsole

1. Copia `konsole/GalivelopDark.colorscheme` y `konsole/GalivelopDark.profile` a `~/.local/share/konsole/`.
2. Abre Konsole y elige el perfil «Galivelop Dark».

El perfil pone los colores y el cursor. Parte de los ajustes de fábrica de Konsole. Si prefieres tu perfil, elige en su
apariencia el esquema «Galivelop Dark» y pon tú el cursor con el color de `CustomCursorColor` del `.profile` (en RGB). Konsole no deja fijar el color de la selección (dato del 2026-12-04; fuente: <https://docs.kde.org/stable_kf6/en/konsole/konsole/>).

#### Kitty

1. Copia `kitty/galivelop-dark.conf` a `~/.config/kitty/`.
2. Añade a `~/.config/kitty/kitty.conf` la línea `include galivelop-dark.conf`.

#### Alacritty

1. Copia `alacritty/galivelop-dark.toml` a `~/.config/alacritty/`.
2. Añade a `~/.config/alacritty/alacritty.toml`:

```toml
[general]
import = ["~/.config/alacritty/galivelop-dark.toml"]
```

Si ya tienes la tabla `[general]`, no la repitas: un TOML con dos no se lee. Pon la línea `import` dentro de la tuya o,
si ya tienes un `import`, añade la ruta a su lista.

`[general] import` existe desde Alacritty 0.14.0 (dato del 2026-12-04; fuente:
<https://alacritty.org/config-alacritty.html> y su
[CHANGELOG](https://github.com/alacritty/alacritty/blob/master/CHANGELOG.md)).

#### Ghostty

1. Copia `ghostty/Galivelop Dark` a `~/.config/ghostty/themes/`.
2. Añade a la configuración de Ghostty la línea `theme = Galivelop Dark`.

#### GNOME Terminal

1. Crea un perfil nuevo en sus preferencias.
2. Busca su identificador con `gsettings get org.gnome.Terminal.ProfilesList list`.
3. Carga el tema, con tu identificador en lugar de `ID`:

```sh
dconf load /org/gnome/terminal/legacy/profiles:/:ID/ < gnome-terminal/galivelop-dark.dconf
```

La orden cambia los colores y el nombre de ese perfil.

#### Windows Terminal

1. Abre `settings.json` desde la configuración de Windows Terminal.
2. Pega el contenido de `windows-terminal/galivelop-dark.json` dentro de la lista `schemes`.
3. En tu perfil, pon `"colorScheme": "Galivelop Dark"`.

Windows Terminal no deja fijar el color del texto seleccionado (dato del 2026-12-04; fuente:
<https://learn.microsoft.com/windows/terminal/customize-settings/color-schemes>).

### Cómo regenerarlos

No edites los archivos a mano. La paleta y los formatos están en
[`scripts/build_themes.py`](../scripts/build_themes.py). Desde la raíz del repo:

```sh
python3 scripts/build_themes.py          # escribe los temas
python3 scripts/build_themes.py --check  # falla si alguno es distinto, falta o sobra
```

En esta carpeta todo es generado salvo este README.

### Qué está comprobado

- Los tests (`python3 -m unittest discover -s scripts`) comparan los archivos con el generador y revisan sus colores.
- Los dos archivos de GNOME Terminal se han cargado y leído con `dconf`, en una base aislada y sin GNOME Terminal.
- Konsole 26.04.3 (comprobado el 2026-12-04) lista los dos perfiles desde una carpeta aislada. No se han visto sus colores.

Ningún tema se ha visto todavía en pantalla. Los pasos de arriba tampoco están probados. La prueba en emuladores reales
está pendiente (T13 de [`docs/roadmap.md`](../docs/roadmap.md)).
