#!/usr/bin/env python3
"""Genera los Temas de terminal de themes/ desde una sola paleta, la de docs/marca.md.

Sin argumentos escribe los archivos; con --check no escribe nada y sale con 1 si alguno es distinto, falta o sobra.
En themes/ todo es generado salvo su README.md. Ningún tema fija tipografía.
"""

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# La paleta de docs/marca.md («Acento», «Paleta de terminal»): aquí no entra ningún color que no esté en la hoja.
CURSOR = "#6c5ce7"  # índigo vivo, en los dos modos

TONES = {
    "dark": {
        "fondo": "#0d171e", "tinta": "#e6eef3", "alga": "#8fb09e", "filete": "#2b3d49",
        "indigo": "#8f82ee", "verde": "#3fb27f", "celeste": "#1aa6df", "ambar": "#e0a526", "magenta": "#e0559a",
    },
    "light": {
        "fondo": "#fbfcfd", "tinta": "#13212b", "alga": "#5d7a6a", "filete": "#b9cbd6",
        "indigo": "#5341c9", "verde": "#2e7d57", "celeste": "#0072a8", "ambar": "#8a5a00", "magenta": "#a3135f",
    },
}

# Neutros ANSI («Los 16 colores ANSI»): negro, negro brillante, blanco, blanco brillante.
NEUTRALS = {
    "dark": ("filete", "alga", "tinta", "tinta"),
    "light": ("tinta", "alga", "alga", "alga"),
}

# El oscuro va primero: es el de por defecto.
TITLES = {"dark": "Galivelop Dark", "light": "Galivelop Light"}

ANSI_NAMES = ("black", "red", "green", "yellow", "blue", "magenta", "cyan", "white")

HEADER = "# {name}. Generado por scripts/build_themes.py: no lo edites a mano.\n"


def theme(mode):
    tones = TONES[mode]
    black, bright_black, white, bright_white = (tones[key] for key in NEUTRALS[mode])
    # rojo, verde, amarillo, azul, magenta, cian
    hues = [tones[key] for key in ("magenta", "verde", "ambar", "indigo", "magenta", "celeste")]
    return {
        "mode": mode,
        "name": TITLES[mode],
        "normal": [black, *hues, white],
        "bright": [bright_black, *hues, bright_white],
        "background": tones["fondo"],
        "foreground": tones["tinta"],
        "dim_foreground": tones["alga"],
        "cursor": CURSOR,
        "cursor_text": tones["fondo"],
        "selection_background": tones["filete"],
        "selection_foreground": tones["tinta"],
    }


def rgb(color):
    return ",".join(str(int(color[i:i + 2], 16)) for i in (1, 3, 5))


def konsole_scheme(t):
    sections = []
    for suffix in ("", "Intense", "Faint"):
        sections.append(("Background" + suffix, t["background"]))
        sections.append(("Foreground" + suffix, t["dim_foreground" if suffix == "Faint" else "foreground"]))
    for i in range(8):
        sections.append((f"Color{i}", t["normal"][i]))
        sections.append((f"Color{i}Intense", t["bright"][i]))
        sections.append((f"Color{i}Faint", t["normal"][i]))
    body = "".join(f"[{section}]\nColor={rgb(color)}\n\n" for section, color in sections)
    return HEADER.format(**t) + body + f"[General]\nDescription={t['name']}\n"


def konsole_profile(t):
    # El esquema de Konsole no lleva el cursor: va en un perfil. La selección no se puede fijar en ninguno de los dos.
    # Dato que caduca. Comprobado el 2026-12-04 con Konsole 26.04.3; fuente: https://docs.kde.org/stable_kf6/en/konsole/konsole/
    return HEADER.format(**t) + (
        f"[Appearance]\nColorScheme={t['name'].replace(' ', '')}\n\n"
        f"[Cursor Options]\nCustomCursorColor={rgb(t['cursor'])}\n"
        f"CustomCursorTextColor={rgb(t['cursor_text'])}\nUseCustomCursorColor=true\n\n"
        f"[General]\nName={t['name']}\nParent=FALLBACK/\n"
    )


def kitty(t):
    keys = [
        ("foreground", t["foreground"]),
        ("background", t["background"]),
        ("cursor", t["cursor"]),
        ("cursor_text_color", t["cursor_text"]),
        ("selection_foreground", t["selection_foreground"]),
        ("selection_background", t["selection_background"]),
    ]
    keys += [(f"color{i}", color) for i, color in enumerate(t["normal"] + t["bright"])]
    return HEADER.format(**t) + "".join(f"{key} {value}\n" for key, value in keys)


def alacritty(t):
    # `[general] import` es de Alacritty 0.14.0 o posterior (dato que caduca). Comprobado el 2026-12-04;
    # fuente: https://alacritty.org/config-alacritty.html y https://github.com/alacritty/alacritty/blob/master/CHANGELOG.md
    def table(name, entries):
        return f"\n[colors.{name}]\n" + "".join(f'{key} = "{value}"\n' for key, value in entries)

    fg = t["foreground"]
    return (
        HEADER.format(**t)
        + table("primary", [
            ("background", t["background"]), ("foreground", fg),
            ("bright_foreground", fg), ("dim_foreground", t["dim_foreground"]),
        ])
        + table("cursor", [("cursor", t["cursor"]), ("text", t["cursor_text"])])
        + table("selection", [("background", t["selection_background"]), ("text", t["selection_foreground"])])
        + table("normal", zip(ANSI_NAMES, t["normal"]))
        + table("bright", zip(ANSI_NAMES, t["bright"]))
        + table("dim", zip(ANSI_NAMES, t["normal"]))
    )


def ghostty(t):
    lines = [f"palette = {i}={color}" for i, color in enumerate(t["normal"] + t["bright"])]
    lines += [
        f"background = {t['background']}",
        f"foreground = {t['foreground']}",
        f"cursor-color = {t['cursor']}",
        f"cursor-text = {t['cursor_text']}",
        f"selection-background = {t['selection_background']}",
        f"selection-foreground = {t['selection_foreground']}",
    ]
    return HEADER.format(**t) + "\n".join(lines) + "\n"


def gnome_terminal(t):
    palette = ", ".join(f"'{color}'" for color in t["normal"] + t["bright"])
    keys = [
        ("visible-name", f"'{t['name']}'"),
        ("use-theme-colors", "false"),
        ("background-color", f"'{t['background']}'"),
        ("foreground-color", f"'{t['foreground']}'"),
        ("bold-color-same-as-fg", "true"),
        ("cursor-colors-set", "true"),
        ("cursor-background-color", f"'{t['cursor']}'"),
        ("cursor-foreground-color", f"'{t['cursor_text']}'"),
        ("highlight-colors-set", "true"),
        ("highlight-background-color", f"'{t['selection_background']}'"),
        ("highlight-foreground-color", f"'{t['selection_foreground']}'"),
        ("palette", f"[{palette}]"),
    ]
    return HEADER.format(**t) + "[/]\n" + "".join(f"{key}={value}\n" for key, value in keys)


def windows_terminal(t):
    # Windows Terminal llama purple al magenta y no admite el color del texto seleccionado. JSON no lleva comentarios.
    # Dato que caduca. Comprobado el 2026-12-04; fuente: https://learn.microsoft.com/windows/terminal/customize-settings/color-schemes
    names = ["purple" if name == "magenta" else name for name in ANSI_NAMES]
    scheme = {
        "name": t["name"],
        "background": t["background"],
        "foreground": t["foreground"],
        "cursorColor": t["cursor"],
        "selectionBackground": t["selection_background"],
    }
    scheme.update(zip(names, t["normal"]))
    scheme.update(zip(("bright" + name.capitalize() for name in names), t["bright"]))
    return json.dumps(scheme, indent=2) + "\n"


def build():
    """Ruta relativa a themes/ de cada archivo generado, con su contenido."""
    files = {}
    for mode in TITLES:
        t = theme(mode)
        compact = t["name"].replace(" ", "")
        slug = f"galivelop-{mode}"
        files[f"konsole/{compact}.colorscheme"] = konsole_scheme(t)
        files[f"konsole/{compact}.profile"] = konsole_profile(t)
        files[f"kitty/{slug}.conf"] = kitty(t)
        files[f"alacritty/{slug}.toml"] = alacritty(t)
        files[f"ghostty/{t['name']}"] = ghostty(t)
        files[f"gnome-terminal/{slug}.dconf"] = gnome_terminal(t)
        files[f"windows-terminal/{slug}.json"] = windows_terminal(t)
    return {name: content.encode("utf-8") for name, content in files.items()}


def extras(themes, files):
    expected = {themes / name for name in files} | {themes / "README.md"}
    return sorted(p for p in themes.rglob("*") if (p.is_file() or p.is_symlink()) and p not in expected)


def check(themes, files):
    problems = []
    for name, content in files.items():
        path = themes / name
        if not path.is_file():
            problems.append(f"falta: {path}")
        elif path.read_bytes() != content:
            problems.append(f"distinto: {path}")
    return problems + [f"sobra: {path}" for path in extras(themes, files)]


class ThemeWriteError(Exception):
    pass


def write(themes, files):
    for name, content in files.items():
        path = themes / name
        try:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(content)
        except OSError as error:
            raise ThemeWriteError(f"no se pudo escribir {path}: {error.strerror or error}") from error
    return [f"sobra: {path}" for path in extras(themes, files)]


def main(argv=None):
    parser = argparse.ArgumentParser(description="Genera los Temas de terminal Galivelop.")
    parser.add_argument("--check", action="store_true", help="comprueba sin escribir")
    parser.add_argument("--themes", type=Path, default=ROOT / "themes", help="carpeta de destino")
    args = parser.parse_args(argv)
    themes = args.themes.resolve()
    files = build()
    try:
        problems = check(themes, files) if args.check else write(themes, files)
    except ThemeWriteError as error:
        print(error, file=sys.stderr)
        return 1
    for problem in problems:
        print(problem, file=sys.stderr)
    if problems:
        hint = "python3 scripts/build_themes.py genera lo que falta o es distinto; lo que sobra se borra a mano."
        print(hint, file=sys.stderr)
        return 1
    print(f"Temas de terminal al día: {len(files)} archivos en {themes}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
