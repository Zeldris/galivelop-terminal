"""Tests de scripts/build_themes.py y de los Temas de terminal de themes/.

Casos límite del generador, cada uno con su test:
- falta themes/ entera, o un solo archivo;
- un archivo editado (también solo en el fin de línea o con bytes que no son UTF-8);
- un archivo de más: junto a un tema, suelto en themes/, en una carpeta nueva, oculto o un README.md que no es el de la raíz;
- una carpeta donde debería haber un archivo;
- themes/README.md es de la persona: ni sobra ni se toca;
- el nombre de archivo de Ghostty lleva un espacio;
- generar dos veces da lo mismo y generar arregla lo editado, sin borrar lo que sobra;
- se puede lanzar desde otra carpeta.

Los colores esperados se copian aquí a mano de docs/marca.md: no se importan del generador.
"""

import ast
import configparser
import json
import re
import shutil
import subprocess
import sys
import tempfile
import tomllib
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCRIPT = ROOT / "scripts" / "build_themes.py"
THEMES = ROOT / "themes"
MARCA = ROOT / "docs" / "marca.md"

# negro, rojo, verde, amarillo, azul, magenta, cian, blanco; y sus brillantes.
EXPECTED = {
    "dark": {
        "name": "Galivelop Dark",
        "ansi": [
            "#2b3d49", "#e0559a", "#3fb27f", "#e0a526", "#8f82ee", "#e0559a", "#1aa6df", "#e6eef3",
            "#8fb09e", "#e0559a", "#3fb27f", "#e0a526", "#8f82ee", "#e0559a", "#1aa6df", "#e6eef3",
        ],
        "bg": "#0d171e",
        "fg": "#e6eef3",
        "dim_fg": "#8fb09e",
        "cursor": "#6c5ce7",
        "cursor_text": "#0d171e",
        "sel_bg": "#2b3d49",
        "sel_fg": "#e6eef3",
    },
    "light": {
        "name": "Galivelop Light",
        "ansi": [
            "#13212b", "#a3135f", "#2e7d57", "#8a5a00", "#5341c9", "#a3135f", "#0072a8", "#5d7a6a",
            "#5d7a6a", "#a3135f", "#2e7d57", "#8a5a00", "#5341c9", "#a3135f", "#0072a8", "#5d7a6a",
        ],
        "bg": "#fbfcfd",
        "fg": "#13212b",
        "dim_fg": "#5d7a6a",
        "cursor": "#6c5ce7",
        "cursor_text": "#fbfcfd",
        "sel_bg": "#b9cbd6",
        "sel_fg": "#13212b",
    },
}

FILES = {
    "dark": [
        "konsole/GalivelopDark.colorscheme",
        "konsole/GalivelopDark.profile",
        "kitty/galivelop-dark.conf",
        "alacritty/galivelop-dark.toml",
        "ghostty/Galivelop Dark",
        "gnome-terminal/galivelop-dark.dconf",
        "windows-terminal/galivelop-dark.json",
    ],
    "light": [
        "konsole/GalivelopLight.colorscheme",
        "konsole/GalivelopLight.profile",
        "kitty/galivelop-light.conf",
        "alacritty/galivelop-light.toml",
        "ghostty/Galivelop Light",
        "gnome-terminal/galivelop-light.dconf",
        "windows-terminal/galivelop-light.json",
    ],
}

NAMES = ["black", "red", "green", "yellow", "blue", "magenta", "cyan", "white"]


def ini(path):
    parser = configparser.ConfigParser(interpolation=None, delimiters=("=",))
    parser.optionxform = str
    parser.read_string(path.read_text(encoding="utf-8"))
    return parser


def rgb(value):
    r, g, b = (int(part) for part in value.split(","))
    return "#%02x%02x%02x" % (r, g, b)


def pairs(path, separator):
    result = []
    for line in path.read_text(encoding="utf-8").splitlines():
        if line and not line.startswith("#"):
            key, value = line.split(separator, 1)
            result.append((key.strip(), value.strip()))
    return result


def luminance(color):
    channels = [int(color[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    linear = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels]
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]


def contrast(a, b):
    high, low = sorted((luminance(a), luminance(b)), reverse=True)
    return (high + 0.05) / (low + 0.05)


def run(*args, cwd=ROOT):
    return subprocess.run(
        [sys.executable, str(SCRIPT), *args], cwd=cwd, capture_output=True, text=True, timeout=60
    )


class Formats(unittest.TestCase):
    def each(self):
        for mode, expected in EXPECTED.items():
            with self.subTest(mode=mode):
                yield mode, expected

    def test_konsole_colorscheme(self):
        for _, e in self.each():
            conf = ini(THEMES / "konsole" / (e["name"].replace(" ", "") + ".colorscheme"))
            color = lambda section: rgb(conf[section]["Color"])
            self.assertEqual(conf["General"]["Description"], e["name"])
            for i in range(8):
                self.assertEqual(color(f"Color{i}"), e["ansi"][i])
                self.assertEqual(color(f"Color{i}Intense"), e["ansi"][i + 8])
                self.assertEqual(color(f"Color{i}Faint"), e["ansi"][i])
            for suffix in ("", "Intense", "Faint"):
                self.assertEqual(color("Background" + suffix), e["bg"])
                self.assertEqual(color("Foreground" + suffix), e["dim_fg"] if suffix == "Faint" else e["fg"])
            self.assertEqual(len(conf.sections()), 31)

    def test_konsole_profile_carries_the_cursor(self):
        for _, e in self.each():
            stem = e["name"].replace(" ", "")
            conf = ini(THEMES / "konsole" / (stem + ".profile"))
            self.assertEqual(conf["General"]["Name"], e["name"])
            self.assertEqual(conf["Appearance"]["ColorScheme"], stem)
            self.assertEqual(conf["Cursor Options"]["UseCustomCursorColor"], "true")
            self.assertEqual(rgb(conf["Cursor Options"]["CustomCursorColor"]), e["cursor"])
            self.assertEqual(rgb(conf["Cursor Options"]["CustomCursorTextColor"]), e["cursor_text"])

    def test_kitty(self):
        for mode, e in self.each():
            found = pairs(THEMES / "kitty" / f"galivelop-{mode}.conf", " ")
            expected = {f"color{i}": c for i, c in enumerate(e["ansi"])}
            expected.update(
                foreground=e["fg"], background=e["bg"], cursor=e["cursor"],
                cursor_text_color=e["cursor_text"], selection_foreground=e["sel_fg"],
                selection_background=e["sel_bg"],
            )
            self.assertEqual(len(found), len(expected))
            self.assertEqual(dict(found), expected)

    def test_alacritty(self):
        for mode, e in self.each():
            data = tomllib.loads((THEMES / "alacritty" / f"galivelop-{mode}.toml").read_text(encoding="utf-8"))
            normal = dict(zip(NAMES, e["ansi"][:8]))
            self.assertEqual(data, {"colors": {
                "primary": {
                    "background": e["bg"], "foreground": e["fg"],
                    "bright_foreground": e["fg"], "dim_foreground": e["dim_fg"],
                },
                "cursor": {"cursor": e["cursor"], "text": e["cursor_text"]},
                "selection": {"background": e["sel_bg"], "text": e["sel_fg"]},
                "normal": normal,
                "bright": dict(zip(NAMES, e["ansi"][8:])),
                "dim": normal,
            }})

    def test_ghostty(self):
        for _, e in self.each():
            found = pairs(THEMES / "ghostty" / e["name"], "=")
            palette = [value for key, value in found if key == "palette"]
            self.assertEqual(palette, [f"{i}={c}" for i, c in enumerate(e["ansi"])])
            rest = [(k, v) for k, v in found if k != "palette"]
            self.assertEqual(len(rest), 6)
            self.assertEqual(dict(rest), {
                "background": e["bg"], "foreground": e["fg"], "cursor-color": e["cursor"],
                "cursor-text": e["cursor_text"], "selection-background": e["sel_bg"],
                "selection-foreground": e["sel_fg"],
            })

    def test_gnome_terminal(self):
        for mode, e in self.each():
            conf = ini(THEMES / "gnome-terminal" / f"galivelop-{mode}.dconf")
            self.assertEqual(conf.sections(), ["/"])
            values = dict(conf["/"])
            palette = ast.literal_eval(values.pop("palette"))
            self.assertEqual(palette, e["ansi"])
            self.assertEqual(values, {
                "visible-name": f"'{e['name']}'",
                "use-theme-colors": "false",
                "background-color": f"'{e['bg']}'",
                "foreground-color": f"'{e['fg']}'",
                "bold-color-same-as-fg": "true",
                "cursor-colors-set": "true",
                "cursor-background-color": f"'{e['cursor']}'",
                "cursor-foreground-color": f"'{e['cursor_text']}'",
                "highlight-colors-set": "true",
                "highlight-background-color": f"'{e['sel_bg']}'",
                "highlight-foreground-color": f"'{e['sel_fg']}'",
            })

    def test_windows_terminal(self):
        names = ["black", "red", "green", "yellow", "blue", "purple", "cyan", "white"]
        for mode, e in self.each():
            data = json.loads((THEMES / "windows-terminal" / f"galivelop-{mode}.json").read_text(encoding="utf-8"))
            expected = {
                "name": e["name"], "background": e["bg"], "foreground": e["fg"],
                "cursorColor": e["cursor"], "selectionBackground": e["sel_bg"],
            }
            expected.update(zip(names, e["ansi"][:8]))
            expected.update(zip(["bright" + n.capitalize() for n in names], e["ansi"][8:]))
            self.assertEqual(data, expected)


class Brand(unittest.TestCase):
    def test_every_color_belongs_to_the_brand_sheet(self):
        sheet = {c.lower() for c in re.findall(r"#[0-9a-fA-F]{6}\b", MARCA.read_text(encoding="utf-8"))}
        for mode, files in FILES.items():
            for name in files:
                with self.subTest(file=name):
                    text = (THEMES / name).read_text(encoding="utf-8")
                    used = {c.lower() for c in re.findall(r"#[0-9a-fA-F]+\b", text) if len(c) > 3}
                    used |= {rgb(m) for m in re.findall(r"=(\d+,\d+,\d+)$", text, re.M)}
                    if not name.endswith(".profile"):
                        self.assertGreaterEqual(len(used), 8, "no se han leído los colores")
                    else:
                        self.assertEqual(len(used), 2)
                    self.assertEqual(used - sheet, set())

    def test_no_theme_sets_a_font(self):
        for files in FILES.values():
            for name in files:
                with self.subTest(file=name):
                    self.assertNotRegex((THEMES / name).read_text(encoding="utf-8").lower(), "font|jetbrains")

    def test_text_colors_reach_4_5_on_their_background(self):
        for mode, e in EXPECTED.items():
            for color in [*e["ansi"][1:7], e["fg"], e["dim_fg"]]:
                with self.subTest(mode=mode, color=color):
                    self.assertGreaterEqual(contrast(color, e["bg"]), 4.5)


class Check(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.themes = Path(temp.name) / "themes"
        result = run("--themes", str(self.themes))
        self.assertEqual(result.returncode, 0, result.stderr)

    def check(self, reason=None, name=None):
        result = run("--check", "--themes", str(self.themes))
        if reason is None:
            self.assertEqual(result.returncode, 0, result.stderr)
        else:
            self.assertEqual(result.returncode, 1, result.stderr)
            self.assertIn(f"{reason}: {self.themes / name}", result.stderr)
        return result

    def test_committed_themes_match_the_generator(self):
        result = run("--check")
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_generates_exactly_the_expected_files(self):
        found = sorted(p.relative_to(self.themes).as_posix() for p in self.themes.rglob("*") if p.is_file())
        self.assertEqual(found, sorted(FILES["dark"] + FILES["light"]))
        self.check()

    def test_edited_file(self):
        path = self.themes / "ghostty" / "Galivelop Dark"
        path.write_bytes(path.read_bytes().replace(b"#0d171e", b"#000000"))
        self.check("distinto", "ghostty/Galivelop Dark")

    def test_line_endings_and_bytes_that_are_not_utf8_count_as_edits(self):
        path = self.themes / "kitty" / "galivelop-dark.conf"
        original = path.read_bytes()
        for content in (original.replace(b"\n", b"\r\n"), b"\xff\xfe"):
            path.write_bytes(content)
            self.check("distinto", "kitty/galivelop-dark.conf")

    def test_missing_file(self):
        (self.themes / "alacritty" / "galivelop-light.toml").unlink()
        self.check("falta", "alacritty/galivelop-light.toml")

    def test_missing_folder_reports_every_file(self):
        shutil.rmtree(self.themes)
        result = self.check("falta", "konsole/GalivelopDark.colorscheme")
        self.assertEqual(result.stderr.count("falta: "), 14)

    def test_directory_in_place_of_a_file(self):
        path = self.themes / "windows-terminal" / "galivelop-dark.json"
        path.unlink()
        path.mkdir()
        self.check("falta", "windows-terminal/galivelop-dark.json")

    def test_generate_into_a_folder_where_a_file_goes(self):
        with tempfile.TemporaryDirectory() as tmp:
            blocker = Path(tmp) / "konsole" / "GalivelopDark.colorscheme"
            blocker.mkdir(parents=True)
            result = run("--themes", tmp)
            self.assertEqual(result.returncode, 1)
            self.assertIn(str(blocker), result.stderr)
            self.assertIn("no se pudo escribir", result.stderr)
            self.assertNotIn("Traceback", result.stderr)

    def test_extra_files(self):
        for name in ("kitty/old.conf", "loose.txt", "other/theme", "konsole/.hidden", "kitty/README.md"):
            with self.subTest(name=name):
                path = self.themes / name
                path.parent.mkdir(exist_ok=True)
                path.write_text("x\n", encoding="utf-8")
                self.check("sobra", name)
                path.unlink()

    def test_root_readme_is_left_alone(self):
        readme = self.themes / "README.md"
        readme.write_text("a mano\n", encoding="utf-8")
        self.check()
        self.assertEqual(run("--themes", str(self.themes)).returncode, 0)
        self.assertEqual(readme.read_text(encoding="utf-8"), "a mano\n")

    def test_check_writes_nothing(self):
        path = self.themes / "kitty" / "galivelop-dark.conf"
        path.unlink()
        self.check("falta", "kitty/galivelop-dark.conf")
        self.assertFalse(path.exists())

    def test_generating_repairs_edits_but_does_not_delete_extras(self):
        path = self.themes / "kitty" / "galivelop-dark.conf"
        original = path.read_bytes()
        path.write_text("x\n", encoding="utf-8")
        extra = self.themes / "kitty" / "mine.conf"
        extra.write_text("x\n", encoding="utf-8")
        result = run("--themes", str(self.themes))
        self.assertEqual(result.returncode, 1)
        self.assertIn(f"sobra: {extra}", result.stderr)
        self.assertEqual(path.read_bytes(), original)
        self.assertTrue(extra.exists())

    def test_runs_from_another_folder(self):
        result = run("--check", cwd=self.themes)
        self.assertEqual(result.returncode, 0, result.stderr)


if __name__ == "__main__":
    unittest.main()
