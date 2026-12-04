//! Lanzar programas externos, detrás de un trait para poder probar sin ellos.

use std::fmt;
use std::io::{ErrorKind, Write};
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
    /// Lanza `programa` con `entrada` en su entrada estándar y espera a que acabe.
    fn ejecutar_con_entrada(
        &self,
        programa: &str,
        args: &[&str],
        entrada: &str,
    ) -> Result<Salida, ErrorEjecutar>;

    /// Lo mismo, sin nada en la entrada estándar.
    fn ejecutar(&self, programa: &str, args: &[&str]) -> Result<Salida, ErrorEjecutar> {
        self.ejecutar_con_entrada(programa, args, "")
    }
}

/// Lanza procesos de verdad, con la entrada estándar que se le dé y la salida capturada.
///
/// Pendiente de T13: en Windows, `claude` instalado con npm es `claude.cmd`, que
/// `Command::new("claude")` no encuentra.
pub struct EjecutorSistema;

impl Ejecutor for EjecutorSistema {
    fn ejecutar_con_entrada(
        &self,
        programa: &str,
        args: &[&str],
        entrada: &str,
    ) -> Result<Salida, ErrorEjecutar> {
        let error = |e: std::io::Error| {
            if e.kind() == ErrorKind::NotFound {
                ErrorEjecutar::NoEncontrado(programa.to_string())
            } else {
                ErrorEjecutar::Io(e.to_string())
            }
        };
        let mut hijo = Command::new(programa)
            .args(args)
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .spawn()
            .map_err(error)?;
        // Se escribe desde otro hilo y se cierra la entrada: con entradas grandes, escribir y leer a la vez
        // evita que el hijo se bloquee con la salida llena.
        let mut stdin = hijo.stdin.take().expect("stdin con pipe");
        let datos = entrada.to_string();
        let escritor = std::thread::spawn(move || {
            // Un hijo que cierra la entrada antes de tiempo (`BrokenPipe`) no es un error nuestro.
            let _ = stdin.write_all(datos.as_bytes());
        });
        let salida = hijo.wait_with_output().map_err(error)?;
        let _ = escritor.join();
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

    #[cfg(unix)]
    #[test]
    fn la_entrada_llega_al_programa() {
        let entrada = "uno\ndos\n".repeat(50_000);
        let s = EjecutorSistema
            .ejecutar_con_entrada("cat", &[], &entrada)
            .unwrap();
        assert!(s.exito());
        assert_eq!(s.stdout, entrada);
        // Sin entrada, `ejecutar` deja la estándar vacía.
        assert_eq!(EjecutorSistema.ejecutar("cat", &[]).unwrap().stdout, "");
    }
}
