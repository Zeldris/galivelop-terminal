//! Errores de las acciones como `{ tipo, mensaje }`: `tipo` es una cadena estable que la interfaz puede comparar;
//! `mensaje` es el texto de `Display` y la interfaz no lo interpreta.

use crate::aplicar::ErrorTema;
use crate::plugin::{ErrorMod, Frase};
use crate::rutas::ErrorRutas;

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct ErrorComando {
    pub tipo: String,
    pub mensaje: String,
    /// El error del Mod del que sale, para decir en otro idioma lo que `mensaje` trae en español.
    origen: Option<ErrorMod>,
}

impl ErrorComando {
    pub fn new(tipo: &str, mensaje: impl Into<String>) -> Self {
        ErrorComando {
            tipo: tipo.to_string(),
            mensaje: mensaje.into(),
            origen: None,
        }
    }

    /// `mensaje` con las frases de la interfaz ([`ErrorMod::mensaje`]).
    pub fn mensaje_con(&self, frase: &dyn Fn(Frase) -> String) -> String {
        match &self.origen {
            Some(e) => e.mensaje(frase),
            None => self.mensaje.clone(),
        }
    }
}

impl From<ErrorMod> for ErrorComando {
    fn from(e: ErrorMod) -> Self {
        let mut error = ErrorComando::new(tipo_mod(&e), e.to_string());
        error.origen = Some(e);
        error
    }
}

/// El `tipo` de [`ErrorMod::Varios`] es el del primer fallo que no sea [`ErrorMod::SinRespuesta`] (el del primero si
/// todos lo son); el de [`ErrorMod::EnCarpeta`], el del que envuelve.
fn tipo_mod(e: &ErrorMod) -> &'static str {
    match e {
        ErrorMod::Varios(fallos) => fallos
            .iter()
            .find(|e| !matches!(e, ErrorMod::SinRespuesta { .. }))
            .or(fallos.first())
            .map_or("desconocido", tipo_mod),
        ErrorMod::EnCarpeta { error, .. } => tipo_mod(error),
        ErrorMod::SinClaude { .. } => "sin_claude",
        ErrorMod::Orden { .. } => "orden_fallida",
        ErrorMod::Json { .. } => "json_invalido",
        ErrorMod::Io(_) | ErrorMod::SinRespuesta { .. } => "io",
        ErrorMod::VersionInvalida(_) => "version_invalida",
        ErrorMod::SinVersionPublicada => "sin_version_publicada",
        ErrorMod::SinLeer { .. } => "estado_desconocido",
        ErrorMod::SinGit { .. } => "sin_git",
        ErrorMod::Plazo { .. } => "plazo_agotado",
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
