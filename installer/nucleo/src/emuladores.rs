//! Detección de los Emuladores de terminal instalados.

use crate::rutas::{Rutas, Sistema};
use std::path::{Path, PathBuf};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Emulador {
    Konsole,
    Kitty,
    Alacritty,
    Ghostty,
    GnomeTerminal,
    WindowsTerminal,
}

/// Ids de flatpak por Emulador. Ids sin comprobar en máquina: T13.
const IDS_FLATPAK: &[(Emulador, &str)] = &[
    (Emulador::Konsole, "org.kde.konsole"),
    (Emulador::Ghostty, "com.mitchellh.ghostty"),
    (Emulador::Alacritty, "org.alacritty.Alacritty"),
];

const PAQUETE_WT_ESTABLE: &str = "Microsoft.WindowsTerminal_8wekyb3d8bbwe";
const PAQUETE_WT_PREVIEW: &str = "Microsoft.WindowsTerminalPreview_8wekyb3d8bbwe";

impl Emulador {
    pub fn todos() -> [Emulador; 6] {
        [
            Emulador::Konsole,
            Emulador::Kitty,
            Emulador::Alacritty,
            Emulador::Ghostty,
            Emulador::GnomeTerminal,
            Emulador::WindowsTerminal,
        ]
    }

    pub fn nombre(self) -> &'static str {
        match self {
            Emulador::Konsole => "Konsole",
            Emulador::Kitty => "Kitty",
            Emulador::Alacritty => "Alacritty",
            Emulador::Ghostty => "Ghostty",
            Emulador::GnomeTerminal => "GNOME Terminal",
            Emulador::WindowsTerminal => "Windows Terminal",
        }
    }

    pub fn ejecutable(self) -> &'static str {
        match self {
            Emulador::Konsole => "konsole",
            Emulador::Kitty => "kitty",
            Emulador::Alacritty => "alacritty",
            Emulador::Ghostty => "ghostty",
            Emulador::GnomeTerminal => "gnome-terminal",
            Emulador::WindowsTerminal => "wt.exe",
        }
    }

    pub fn id_flatpak(self) -> Option<&'static str> {
        IDS_FLATPAK
            .iter()
            .find(|(e, _)| *e == self)
            .map(|(_, id)| *id)
    }
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Instalacion {
    /// Ejecutable en `PATH` (Linux) o Windows Terminal estable.
    Sistema,
    Flatpak {
        id: &'static str,
    },
    /// Windows Terminal Preview.
    Preview,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Detectado {
    pub emulador: Emulador,
    pub instalacion: Instalacion,
    /// Carpeta de configuración: en Linux, la general (`~/.config` o la del flatpak); en Windows, la `LocalState`
    /// propia de Windows Terminal.
    pub config: PathBuf,
    /// Carpeta de datos del usuario para ese Emulador.
    pub datos: PathBuf,
}

fn es_ejecutable(ruta: &Path) -> bool {
    let Ok(meta) = std::fs::metadata(ruta) else {
        return false;
    };
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        meta.is_file() && meta.permissions().mode() & 0o111 != 0
    }
    #[cfg(not(unix))]
    {
        meta.is_file()
    }
}

fn en_path(rutas: &Rutas, nombre: &str) -> bool {
    rutas.path.iter().any(|d| es_ejecutable(&d.join(nombre)))
}

pub fn detectar(rutas: &Rutas, sistema: Sistema) -> Vec<Detectado> {
    match sistema {
        Sistema::Linux => detectar_linux(rutas),
        Sistema::Windows => detectar_windows(rutas),
    }
}

fn detectar_linux(rutas: &Rutas) -> Vec<Detectado> {
    let mut salida = Vec::new();
    for emulador in Emulador::todos() {
        if emulador == Emulador::WindowsTerminal {
            continue;
        }
        if en_path(rutas, emulador.ejecutable()) {
            salida.push(Detectado {
                emulador,
                instalacion: Instalacion::Sistema,
                config: rutas.config.clone(),
                datos: rutas.datos_usuario.clone(),
            });
        }
        if let Some(id) = emulador.id_flatpak() {
            let instalado = rutas
                .datos_usuario
                .join("flatpak")
                .join("app")
                .join(id)
                .is_dir()
                || rutas.flatpak_sistema.join("app").join(id).is_dir();
            if instalado {
                let var = rutas.home.join(".var").join("app").join(id);
                salida.push(Detectado {
                    emulador,
                    instalacion: Instalacion::Flatpak { id },
                    config: var.join("config"),
                    datos: var.join("data"),
                });
            }
        }
    }
    salida
}

fn detectar_windows(rutas: &Rutas) -> Vec<Detectado> {
    let Some(local) = &rutas.local_app_data else {
        return Vec::new();
    };
    [
        (PAQUETE_WT_ESTABLE, Instalacion::Sistema),
        (PAQUETE_WT_PREVIEW, Instalacion::Preview),
    ]
    .into_iter()
    .filter_map(|(paquete, instalacion)| {
        let estado = local.join("Packages").join(paquete).join("LocalState");
        estado.is_dir().then(|| Detectado {
            emulador: Emulador::WindowsTerminal,
            instalacion,
            config: estado.clone(),
            datos: estado,
        })
    })
    .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::ffi::OsString;
    use std::fs;
    use tempfile::TempDir;

    struct Entorno {
        _t: TempDir,
        raiz: PathBuf,
        rutas: Rutas,
    }

    fn entorno(sistema: Sistema) -> Entorno {
        let t = tempfile::tempdir().unwrap();
        let raiz = t.path().to_path_buf();
        let bin = raiz.join("bin");
        fs::create_dir_all(&bin).unwrap();
        let (home, extra): (PathBuf, Vec<(&str, OsString)>) = match sistema {
            Sistema::Linux => (raiz.join("home"), vec![]),
            Sistema::Windows => (
                raiz.join("usuario"),
                vec![("LOCALAPPDATA", raiz.join("local").into_os_string())],
            ),
        };
        let nombre_home = if sistema == Sistema::Linux {
            "HOME"
        } else {
            "USERPROFILE"
        };
        let mut rutas = Rutas::desde_entorno(sistema, |n| {
            if n == nombre_home {
                Some(home.clone().into_os_string())
            } else if n == "PATH" {
                Some(bin.clone().into_os_string())
            } else {
                extra.iter().find(|(k, _)| *k == n).map(|(_, v)| v.clone())
            }
        })
        .unwrap();
        rutas.flatpak_sistema = raiz.join("flatpak-sistema");
        Entorno { _t: t, raiz, rutas }
    }

    fn crear_ejecutable(e: &Entorno, nombre: &str, modo: u32) {
        let ruta = e.raiz.join("bin").join(nombre);
        fs::write(&ruta, "#!/bin/sh\n").unwrap();
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            fs::set_permissions(&ruta, fs::Permissions::from_mode(modo)).unwrap();
        }
        #[cfg(not(unix))]
        let _ = modo;
    }

    #[test]
    fn nada_instalado_no_detecta_nada() {
        let e = entorno(Sistema::Linux);
        assert!(detectar(&e.rutas, Sistema::Linux).is_empty());
    }

    #[test]
    #[cfg_attr(windows, ignore = "escenario de Linux")]
    fn detecta_por_path_y_no_el_que_falta() {
        let e = entorno(Sistema::Linux);
        crear_ejecutable(&e, "kitty", 0o755);
        let d = detectar(&e.rutas, Sistema::Linux);
        assert_eq!(
            d,
            vec![Detectado {
                emulador: Emulador::Kitty,
                instalacion: Instalacion::Sistema,
                config: e.rutas.config.clone(),
                datos: e.rutas.datos_usuario.clone(),
            }]
        );
    }

    #[cfg(unix)]
    #[test]
    fn archivo_no_ejecutable_no_cuenta() {
        let e = entorno(Sistema::Linux);
        crear_ejecutable(&e, "konsole", 0o644);
        fs::create_dir(e.raiz.join("bin").join("ghostty")).unwrap();
        assert!(detectar(&e.rutas, Sistema::Linux).is_empty());
    }

    #[test]
    fn detecta_flatpak_de_usuario_con_sus_carpetas() {
        let e = entorno(Sistema::Linux);
        let app = e.rutas.datos_usuario.join("flatpak/app/org.kde.konsole");
        fs::create_dir_all(&app).unwrap();
        let d = detectar(&e.rutas, Sistema::Linux);
        let var = e.rutas.home.join(".var/app/org.kde.konsole");
        assert_eq!(
            d,
            vec![Detectado {
                emulador: Emulador::Konsole,
                instalacion: Instalacion::Flatpak {
                    id: "org.kde.konsole"
                },
                config: var.join("config"),
                datos: var.join("data"),
            }]
        );
    }

    #[test]
    fn detecta_flatpak_de_sistema() {
        let e = entorno(Sistema::Linux);
        fs::create_dir_all(e.rutas.flatpak_sistema.join("app/com.mitchellh.ghostty")).unwrap();
        let d = detectar(&e.rutas, Sistema::Linux);
        assert_eq!(d.len(), 1);
        assert_eq!(d[0].emulador, Emulador::Ghostty);
        assert_eq!(
            d[0].instalacion,
            Instalacion::Flatpak {
                id: "com.mitchellh.ghostty"
            }
        );
        assert_eq!(
            d[0].config,
            e.rutas.home.join(".var/app/com.mitchellh.ghostty/config")
        );
    }

    #[test]
    #[cfg_attr(windows, ignore = "escenario de Linux")]
    fn con_path_y_flatpak_salen_las_dos_instalaciones() {
        let e = entorno(Sistema::Linux);
        crear_ejecutable(&e, "alacritty", 0o755);
        fs::create_dir_all(e.rutas.flatpak_sistema.join("app/org.alacritty.Alacritty")).unwrap();
        let d = detectar(&e.rutas, Sistema::Linux);
        assert_eq!(d.len(), 2);
        assert_eq!(d[0].instalacion, Instalacion::Sistema);
        assert_eq!(
            d[1].instalacion,
            Instalacion::Flatpak {
                id: "org.alacritty.Alacritty"
            }
        );
    }

    #[test]
    fn kitty_y_gnome_terminal_no_tienen_flatpak() {
        let e = entorno(Sistema::Linux);
        fs::create_dir_all(e.rutas.flatpak_sistema.join("app/net.kovidgoyal.kitty")).unwrap();
        assert!(detectar(&e.rutas, Sistema::Linux).is_empty());
        assert_eq!(Emulador::Kitty.id_flatpak(), None);
        assert_eq!(Emulador::GnomeTerminal.id_flatpak(), None);
    }

    #[test]
    fn windows_terminal_estable_y_preview() {
        let e = entorno(Sistema::Windows);
        let local = e.rutas.local_app_data.clone().unwrap();
        assert!(detectar(&e.rutas, Sistema::Windows).is_empty());

        let estable = local.join("Packages/Microsoft.WindowsTerminal_8wekyb3d8bbwe/LocalState");
        fs::create_dir_all(&estable).unwrap();
        let d = detectar(&e.rutas, Sistema::Windows);
        assert_eq!(d.len(), 1);
        assert_eq!(d[0].instalacion, Instalacion::Sistema);
        assert_eq!(d[0].config, estable);

        let preview =
            local.join("Packages/Microsoft.WindowsTerminalPreview_8wekyb3d8bbwe/LocalState");
        fs::create_dir_all(&preview).unwrap();
        let d = detectar(&e.rutas, Sistema::Windows);
        assert_eq!(d.len(), 2);
        assert_eq!(d[1].instalacion, Instalacion::Preview);
        assert_eq!(d[1].config, preview);
        assert!(d.iter().all(|x| x.emulador == Emulador::WindowsTerminal));
    }

    #[test]
    fn nombres_y_ejecutables() {
        assert_eq!(Emulador::todos().len(), 6);
        assert_eq!(Emulador::GnomeTerminal.nombre(), "GNOME Terminal");
        assert_eq!(Emulador::GnomeTerminal.ejecutable(), "gnome-terminal");
    }
}
