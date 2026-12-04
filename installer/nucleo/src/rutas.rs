//! Rutas del usuario, resueltas solo con variables de entorno (sin crates como `dirs`).

use std::ffi::OsString;
use std::fmt;
use std::path::{Path, PathBuf};

/// Raíz de flatpak instalado para todo el sistema.
const FLATPAK_SISTEMA: &str = "/var/lib/flatpak";

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Sistema {
    Linux,
    Windows,
}

impl Sistema {
    /// El sistema para el que se compiló el Instalador.
    pub fn actual() -> Sistema {
        if cfg!(windows) {
            Sistema::Windows
        } else {
            Sistema::Linux
        }
    }
}

#[derive(Debug, PartialEq, Eq)]
pub enum ErrorRutas {
    /// Falta la variable que da la carpeta personal (`HOME` o `USERPROFILE`).
    SinCarpetaPersonal(&'static str),
}

impl fmt::Display for ErrorRutas {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            ErrorRutas::SinCarpetaPersonal(v) => write!(
                f,
                "no se encontró la carpeta personal: la variable {v} no existe o está vacía"
            ),
        }
    }
}

impl std::error::Error for ErrorRutas {}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Rutas {
    pub home: PathBuf,
    /// Configuración del usuario: `XDG_CONFIG_HOME` o `~/.config`; en Windows, `%APPDATA%`.
    pub config: PathBuf,
    /// Datos del usuario: `XDG_DATA_HOME` o `~/.local/share`; en Windows, `%LOCALAPPDATA%`.
    pub datos_usuario: PathBuf,
    /// Datos propios del Instalador: `GVTERM_DATOS`, o `<datos_usuario>/gvterm` (Linux) o `%APPDATA%\GVTerm` (Windows).
    pub datos: PathBuf,
    pub path: Vec<PathBuf>,
    /// Solo en Windows.
    pub local_app_data: Option<PathBuf>,
    /// Raíz de flatpak del sistema; los tests la apuntan a una carpeta temporal.
    pub flatpak_sistema: PathBuf,
}

/// Valor no vacío de una variable.
fn no_vacia(var: &impl Fn(&str) -> Option<OsString>, nombre: &str) -> Option<PathBuf> {
    var(nombre).filter(|v| !v.is_empty()).map(PathBuf::from)
}

/// Variable XDG: vacía o relativa se ignora (especificación XDG).
fn xdg(var: &impl Fn(&str) -> Option<OsString>, nombre: &str) -> Option<PathBuf> {
    no_vacia(var, nombre).filter(|p| p.is_absolute())
}

impl Rutas {
    pub fn desde_entorno(
        sistema: Sistema,
        var: impl Fn(&str) -> Option<OsString>,
    ) -> Result<Rutas, ErrorRutas> {
        let nombre_home = match sistema {
            Sistema::Linux => "HOME",
            Sistema::Windows => "USERPROFILE",
        };
        let home =
            no_vacia(&var, nombre_home).ok_or(ErrorRutas::SinCarpetaPersonal(nombre_home))?;
        let path = var("PATH")
            .map(|p| {
                std::env::split_paths(&p)
                    .filter(|d| !d.as_os_str().is_empty())
                    .collect()
            })
            .unwrap_or_default();

        let (config, datos_usuario, predeterminados, local_app_data) = match sistema {
            Sistema::Linux => {
                let config = xdg(&var, "XDG_CONFIG_HOME").unwrap_or_else(|| home.join(".config"));
                let datos_usuario =
                    xdg(&var, "XDG_DATA_HOME").unwrap_or_else(|| home.join(".local").join("share"));
                let propios = datos_usuario.join("gvterm");
                (config, datos_usuario, propios, None)
            }
            Sistema::Windows => {
                let roaming = no_vacia(&var, "APPDATA")
                    .unwrap_or_else(|| home.join("AppData").join("Roaming"));
                let local = no_vacia(&var, "LOCALAPPDATA")
                    .unwrap_or_else(|| home.join("AppData").join("Local"));
                let propios = roaming.join("GVTerm");
                (roaming, local.clone(), propios, Some(local))
            }
        };
        let datos = no_vacia(&var, "GVTERM_DATOS").unwrap_or(predeterminados);

        Ok(Rutas {
            home,
            config,
            datos_usuario,
            datos,
            path,
            local_app_data,
            flatpak_sistema: Path::new(FLATPAK_SISTEMA).to_path_buf(),
        })
    }

    /// Rutas del entorno real y del sistema actual.
    pub fn del_sistema() -> Result<Rutas, ErrorRutas> {
        Rutas::desde_entorno(Sistema::actual(), |n| std::env::var_os(n))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashMap;

    fn entorno(pares: &[(&str, &str)]) -> impl Fn(&str) -> Option<OsString> {
        let mapa: HashMap<String, OsString> = pares
            .iter()
            .map(|(k, v)| (k.to_string(), OsString::from(v)))
            .collect();
        move |n| mapa.get(n).cloned()
    }

    #[test]
    fn linux_con_valores_por_defecto() {
        let r = Rutas::desde_entorno(
            Sistema::Linux,
            entorno(&[("HOME", "/casa/ana"), ("PATH", "/usr/bin:/opt/bin")]),
        )
        .unwrap();
        assert_eq!(r.home, PathBuf::from("/casa/ana"));
        assert_eq!(r.config, PathBuf::from("/casa/ana/.config"));
        assert_eq!(r.datos_usuario, PathBuf::from("/casa/ana/.local/share"));
        assert_eq!(r.datos, PathBuf::from("/casa/ana/.local/share/gvterm"));
        assert_eq!(
            r.path,
            vec![PathBuf::from("/usr/bin"), PathBuf::from("/opt/bin")]
        );
        assert_eq!(r.local_app_data, None);
    }

    #[test]
    fn linux_con_xdg() {
        let r = Rutas::desde_entorno(
            Sistema::Linux,
            entorno(&[
                ("HOME", "/casa/ana"),
                ("XDG_CONFIG_HOME", "/x/config"),
                ("XDG_DATA_HOME", "/x/datos"),
            ]),
        )
        .unwrap();
        assert_eq!(r.config, PathBuf::from("/x/config"));
        assert_eq!(r.datos_usuario, PathBuf::from("/x/datos"));
        assert_eq!(r.datos, PathBuf::from("/x/datos/gvterm"));
        assert!(r.path.is_empty());
    }

    #[test]
    fn xdg_vacia_o_relativa_se_ignora() {
        let r = Rutas::desde_entorno(
            Sistema::Linux,
            entorno(&[
                ("HOME", "/casa/ana"),
                ("XDG_CONFIG_HOME", ""),
                ("XDG_DATA_HOME", "relativa/datos"),
            ]),
        )
        .unwrap();
        assert_eq!(r.config, PathBuf::from("/casa/ana/.config"));
        assert_eq!(r.datos_usuario, PathBuf::from("/casa/ana/.local/share"));
    }

    #[test]
    fn gvterm_datos_manda() {
        let r = Rutas::desde_entorno(
            Sistema::Linux,
            entorno(&[("HOME", "/casa/ana"), ("GVTERM_DATOS", "/tmp/mis-datos")]),
        )
        .unwrap();
        assert_eq!(r.datos, PathBuf::from("/tmp/mis-datos"));

        let w = Rutas::desde_entorno(
            Sistema::Windows,
            entorno(&[
                ("USERPROFILE", "C:\\Users\\ana"),
                ("APPDATA", "C:\\Users\\ana\\AppData\\Roaming"),
                ("GVTERM_DATOS", "D:\\datos"),
            ]),
        )
        .unwrap();
        assert_eq!(w.datos, PathBuf::from("D:\\datos"));
    }

    #[test]
    fn gvterm_datos_vacia_no_cuenta() {
        let r = Rutas::desde_entorno(
            Sistema::Linux,
            entorno(&[("HOME", "/casa/ana"), ("GVTERM_DATOS", "")]),
        )
        .unwrap();
        assert_eq!(r.datos, PathBuf::from("/casa/ana/.local/share/gvterm"));
    }

    #[test]
    fn windows_desde_appdata() {
        let r = Rutas::desde_entorno(
            Sistema::Windows,
            entorno(&[
                ("USERPROFILE", "C:\\Users\\ana"),
                ("APPDATA", "C:\\Users\\ana\\AppData\\Roaming"),
                ("LOCALAPPDATA", "C:\\Users\\ana\\AppData\\Local"),
            ]),
        )
        .unwrap();
        assert_eq!(r.home, PathBuf::from("C:\\Users\\ana"));
        assert_eq!(r.config, PathBuf::from("C:\\Users\\ana\\AppData\\Roaming"));
        assert_eq!(
            r.datos_usuario,
            PathBuf::from("C:\\Users\\ana\\AppData\\Local")
        );
        assert_eq!(
            r.datos,
            PathBuf::from("C:\\Users\\ana\\AppData\\Roaming").join("GVTerm")
        );
        assert_eq!(
            r.local_app_data,
            Some(PathBuf::from("C:\\Users\\ana\\AppData\\Local"))
        );
    }

    #[test]
    fn windows_sin_appdata_parte_de_la_carpeta_personal() {
        let r =
            Rutas::desde_entorno(Sistema::Windows, entorno(&[("USERPROFILE", "C:\\u")])).unwrap();
        assert_eq!(
            r.config,
            PathBuf::from("C:\\u").join("AppData").join("Roaming")
        );
        assert_eq!(
            r.local_app_data,
            Some(PathBuf::from("C:\\u").join("AppData").join("Local"))
        );
    }

    #[test]
    fn sin_home_da_error_con_su_motivo() {
        let e = Rutas::desde_entorno(Sistema::Linux, entorno(&[("PATH", "/usr/bin")])).unwrap_err();
        assert_eq!(e, ErrorRutas::SinCarpetaPersonal("HOME"));
        assert!(e.to_string().contains("HOME"), "{e}");

        let e = Rutas::desde_entorno(Sistema::Linux, entorno(&[("HOME", "")])).unwrap_err();
        assert_eq!(e, ErrorRutas::SinCarpetaPersonal("HOME"));

        let e = Rutas::desde_entorno(Sistema::Windows, entorno(&[("HOME", "/x")])).unwrap_err();
        assert_eq!(e, ErrorRutas::SinCarpetaPersonal("USERPROFILE"));
        assert!(e.to_string().contains("USERPROFILE"), "{e}");
    }
}
