//! Errores de las acciones como `{ tipo, mensaje }`: `tipo` es una cadena estable que la interfaz puede comparar;
//! `mensaje` es el texto de `Display` y la interfaz no lo interpreta.

use crate::aplicar::ErrorTema;
use crate::plugin::ErrorMod;
use crate::rutas::ErrorRutas;

#[derive(Clone, Debug, PartialEq, Eq)]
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
            ErrorMod::SinClaude { .. } => "sin_claude",
            ErrorMod::Orden { .. } => "orden_fallida",
            ErrorMod::Json { .. } => "json_invalido",
            ErrorMod::Io(_) => "io",
            ErrorMod::VersionInvalida(_) => "version_invalida",
            ErrorMod::SinVersionPublicada => "sin_version_publicada",
            ErrorMod::SinGit { .. } => "sin_git",
            ErrorMod::Plazo { .. } => "plazo_agotado",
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
