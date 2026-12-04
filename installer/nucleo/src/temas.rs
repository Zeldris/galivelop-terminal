//! Los archivos de los Temas de terminal, dentro del binario.

use crate::emuladores::Emulador;

/// Elección única de oscuro o claro para todos los Emuladores (Q-54).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Modo {
    Oscuro,
    Claro,
}

impl Modo {
    /// Sufijo de los nombres en minúsculas: `galivelop-<sufijo>.conf`.
    pub fn sufijo(self) -> &'static str {
        match self {
            Modo::Oscuro => "dark",
            Modo::Claro => "light",
        }
    }

    /// Nombre del Tema: `Galivelop <Dark|Light>`.
    pub fn nombre(self) -> &'static str {
        match self {
            Modo::Oscuro => "Dark",
            Modo::Claro => "Light",
        }
    }

    pub fn otro(self) -> Modo {
        match self {
            Modo::Oscuro => Modo::Claro,
            Modo::Claro => Modo::Oscuro,
        }
    }
}

/// Un archivo del Tema: su nombre de destino y su contenido.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct ArchivoTema {
    pub nombre: &'static str,
    pub contenido: &'static str,
}

const fn a(nombre: &'static str, contenido: &'static str) -> ArchivoTema {
    ArchivoTema { nombre, contenido }
}

/// Archivos del Tema para un Emulador y un Modo. En GNOME Terminal y Windows Terminal no se copian a una carpeta:
/// su contenido se carga con `dconf` o se inserta en `settings.json`.
pub fn archivos(emulador: Emulador, modo: Modo) -> Vec<ArchivoTema> {
    use Modo::{Claro, Oscuro};
    match (emulador, modo) {
        (Emulador::Konsole, Oscuro) => vec![
            a(
                "GalivelopDark.colorscheme",
                include_str!("../../../themes/konsole/GalivelopDark.colorscheme"),
            ),
            a(
                "GalivelopDark.profile",
                include_str!("../../../themes/konsole/GalivelopDark.profile"),
            ),
        ],
        (Emulador::Konsole, Claro) => vec![
            a(
                "GalivelopLight.colorscheme",
                include_str!("../../../themes/konsole/GalivelopLight.colorscheme"),
            ),
            a(
                "GalivelopLight.profile",
                include_str!("../../../themes/konsole/GalivelopLight.profile"),
            ),
        ],
        (Emulador::Kitty, Oscuro) => vec![a(
            "galivelop-dark.conf",
            include_str!("../../../themes/kitty/galivelop-dark.conf"),
        )],
        (Emulador::Kitty, Claro) => vec![a(
            "galivelop-light.conf",
            include_str!("../../../themes/kitty/galivelop-light.conf"),
        )],
        (Emulador::Alacritty, Oscuro) => vec![a(
            "galivelop-dark.toml",
            include_str!("../../../themes/alacritty/galivelop-dark.toml"),
        )],
        (Emulador::Alacritty, Claro) => vec![a(
            "galivelop-light.toml",
            include_str!("../../../themes/alacritty/galivelop-light.toml"),
        )],
        (Emulador::Ghostty, Oscuro) => vec![a(
            "Galivelop Dark",
            include_str!("../../../themes/ghostty/Galivelop Dark"),
        )],
        (Emulador::Ghostty, Claro) => vec![a(
            "Galivelop Light",
            include_str!("../../../themes/ghostty/Galivelop Light"),
        )],
        (Emulador::GnomeTerminal, Oscuro) => vec![a(
            "galivelop-dark.dconf",
            include_str!("../../../themes/gnome-terminal/galivelop-dark.dconf"),
        )],
        (Emulador::GnomeTerminal, Claro) => vec![a(
            "galivelop-light.dconf",
            include_str!("../../../themes/gnome-terminal/galivelop-light.dconf"),
        )],
        (Emulador::WindowsTerminal, Oscuro) => vec![a(
            "galivelop-dark.json",
            include_str!("../../../themes/windows-terminal/galivelop-dark.json"),
        )],
        (Emulador::WindowsTerminal, Claro) => vec![a(
            "galivelop-light.json",
            include_str!("../../../themes/windows-terminal/galivelop-light.json"),
        )],
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cada_emulador_con_tema_trae_archivos_no_vacios() {
        for e in [
            Emulador::Konsole,
            Emulador::Kitty,
            Emulador::Alacritty,
            Emulador::Ghostty,
            Emulador::GnomeTerminal,
            Emulador::WindowsTerminal,
        ] {
            for m in [Modo::Oscuro, Modo::Claro] {
                let f = archivos(e, m);
                assert!(!f.is_empty(), "{e:?} {m:?}");
                assert!(f.iter().all(|x| !x.contenido.is_empty()));
                assert!(
                    f.iter()
                        .all(|x| x.nombre.to_lowercase().contains("galivelop"))
                );
            }
        }
        assert_eq!(archivos(Emulador::Konsole, Modo::Claro).len(), 2);
        assert_eq!(archivos(Emulador::GnomeTerminal, Modo::Oscuro).len(), 1);
    }

    #[test]
    fn oscuro_y_claro_son_distintos() {
        for e in [Emulador::Kitty, Emulador::Ghostty] {
            assert_ne!(
                archivos(e, Modo::Oscuro)[0].contenido,
                archivos(e, Modo::Claro)[0].contenido
            );
        }
        assert_eq!(Modo::Oscuro.otro(), Modo::Claro);
    }
}
