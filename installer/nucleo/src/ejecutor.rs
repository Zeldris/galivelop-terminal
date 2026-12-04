//! Lanzar programas externos, detrás de un trait para poder probar sin ellos.

use std::fmt;
use std::io::ErrorKind;
use std::process::{Command, Stdio};

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Salida {
    /// `None` si el proceso murió por una señal.
    pub codigo: Option<i32>,
    pub stdout: String,
    pub stderr: String,
}

impl Salida {
    pub fn exito(&self) -> bool {
        self.codigo == Some(0)
    }
}

#[derive(Debug, PartialEq, Eq)]
pub enum ErrorEjecutar {
    /// El programa no existe o no está en el `PATH`.
    NoEncontrado(String),
    Io(String),
}

impl fmt::Display for ErrorEjecutar {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            ErrorEjecutar::NoEncontrado(p) => write!(f, "no se encontró el programa {p}"),
            ErrorEjecutar::Io(d) => write!(f, "no se pudo lanzar el programa: {d}"),
        }
    }
}

impl std::error::Error for ErrorEjecutar {}

pub trait Ejecutor {
    fn ejecutar(&self, programa: &str, args: &[&str]) -> Result<Salida, ErrorEjecutar>;
}

/// Lanza procesos de verdad, sin entrada estándar y con la salida capturada.
///
/// Pendiente de T13: en Windows, `claude` instalado con npm es `claude.cmd`, que
/// `Command::new("claude")` no encuentra.
pub struct EjecutorSistema;

impl Ejecutor for EjecutorSistema {
    fn ejecutar(&self, programa: &str, args: &[&str]) -> Result<Salida, ErrorEjecutar> {
        let salida = Command::new(programa)
            .args(args)
            .stdin(Stdio::null())
            .output()
            .map_err(|e| {
                if e.kind() == ErrorKind::NotFound {
                    ErrorEjecutar::NoEncontrado(programa.to_string())
                } else {
                    ErrorEjecutar::Io(e.to_string())
                }
            })?;
        Ok(Salida {
            codigo: salida.status.code(),
            stdout: String::from_utf8_lossy(&salida.stdout).into_owned(),
            stderr: String::from_utf8_lossy(&salida.stderr).into_owned(),
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn programa_inexistente_da_no_encontrado() {
        let r = EjecutorSistema.ejecutar("gvterm-programa-que-no-existe", &[]);
        assert_eq!(
            r,
            Err(ErrorEjecutar::NoEncontrado(
                "gvterm-programa-que-no-existe".into()
            ))
        );
    }

    #[cfg(unix)]
    #[test]
    fn captura_salida_y_codigo() {
        let s = EjecutorSistema
            .ejecutar("sh", &["-c", "echo hola; echo mal >&2; exit 3"])
            .unwrap();
        assert_eq!(s.codigo, Some(3));
        assert_eq!(s.stdout.trim(), "hola");
        assert_eq!(s.stderr.trim(), "mal");
        assert!(!s.exito());
    }
}
