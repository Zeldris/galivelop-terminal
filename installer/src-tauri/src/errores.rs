//! Errores de los comandos, serializados como `{ tipo, mensaje }`: `tipo` es una cadena estable que la interfaz
//! puede comparar; `mensaje` es el texto de `Display` y la interfaz no lo interpreta.
//! Convención de nombres de campo con la interfaz (`installer/src/tipos.ts`): los de Rust tal cual, en minúsculas con
//! guion bajo, y los valores de enum en `snake_case`.

use gvterm_nucleo::aplicar::ErrorTema;
use gvterm_nucleo::plugin::ErrorMod;
use gvterm_nucleo::rutas::ErrorRutas;
use serde::Serialize;

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct ErrorComando {
    pub tipo: String,
    pub mensaje: String,
}

impl ErrorComando {
    pub fn new(tipo: &str, mensaje: impl Into<String>) -> Self {
        ErrorComando {
            tipo: tipo.to_string(),
            mensaje: mensaje.into(),
        }
    }
}

impl From<ErrorMod> for ErrorComando {
    fn from(e: ErrorMod) -> Self {
        let tipo = match &e {
            ErrorMod::SinClaude => "sin_claude",
            ErrorMod::Orden { .. } => "orden_fallida",
            ErrorMod::Json { .. } => "json_invalido",
            ErrorMod::Io(_) => "io",
            ErrorMod::VersionInvalida(_) => "version_invalida",
            ErrorMod::SinVersionPublicada => "sin_version_publicada",
        };
        ErrorComando::new(tipo, e.to_string())
    }
}

impl From<ErrorTema> for ErrorComando {
    fn from(e: ErrorTema) -> Self {
        let tipo = match &e {
            ErrorTema::ConfigIlegible { .. } => "config_ilegible",
            ErrorTema::Io { .. } => "io",
            ErrorTema::NoSoportado(_) => "no_soportado",
            ErrorTema::FaltaPrograma(_) => "falta_programa",
            ErrorTema::Orden { .. } => "orden_fallida",
        };
        ErrorComando::new(tipo, e.to_string())
    }
}

impl From<ErrorRutas> for ErrorComando {
    fn from(e: ErrorRutas) -> Self {
        ErrorComando::new("sin_carpeta_personal", e.to_string())
    }
}
