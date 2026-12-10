//! Abrir un enlace en el navegador de la persona, con el programa que trae cada sistema.

use std::process::{Command, Stdio};
use std::sync::Arc;

/// Quien abre un enlace; los tests lo cambian por uno que solo lo apunta.
pub type Abridor = Arc<dyn Fn(&str) + Send + Sync>;

/// El programa y sus argumentos para abrir `url` en `sistema` (los valores de `std::env::consts::OS`). En Windows no
/// pasa por `cmd`, que leería `&` y `%` de la dirección.
pub fn orden(sistema: &str, url: &str) -> (&'static str, Vec<String>) {
    match sistema {
        "windows" => (
            "rundll32",
            vec!["url.dll,FileProtocolHandler".into(), url.into()],
        ),
        "macos" => ("open", vec![url.into()]),
        _ => ("xdg-open", vec![url.into()]),
    }
}

/// Abre `url` sin esperar. No va por el `Ejecutor`: su programa puede ser el propio navegador, que no debe pararse al
/// cerrar el Instalador. Si no se puede lanzar, no pasa nada: la Ayuda enseña la dirección.
pub fn abrir(url: &str) {
    let (programa, argumentos) = orden(std::env::consts::OS, url);
    let hijo = Command::new(programa)
        .args(argumentos)
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn();
    if let Ok(mut hijo) = hijo {
        // Sin recogerlo quedaría como zombi.
        std::thread::spawn(move || {
            let _ = hijo.wait();
        });
    }
}
