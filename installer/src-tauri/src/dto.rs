//! Lo que la ventana de Tauri serializa para la interfaz de React, copiado de los tipos de `gvterm_nucleo`. Los
//! errores salen como `{ tipo, mensaje }`. Convención de nombres con `installer/src/tipos.ts`: campos de Rust tal
//! cual y enums en `snake_case`.

use gvterm_nucleo::acciones;
use gvterm_nucleo::plugin;
use gvterm_nucleo::rutas::ErrorRutas;
use gvterm_nucleo::temas::Modo;
use serde::{Deserialize, Serialize};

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

impl From<acciones::ErrorComando> for ErrorComando {
    fn from(e: acciones::ErrorComando) -> Self {
        ErrorComando {
            tipo: e.tipo,
            mensaje: e.mensaje,
        }
    }
}

impl From<ErrorRutas> for ErrorComando {
    fn from(e: ErrorRutas) -> Self {
        acciones::ErrorComando::from(e).into()
    }
}

/// Oscuro o claro, una sola elección para todos los Emuladores (Q-54).
#[derive(Clone, Copy, Debug, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ModoTema {
    Oscuro,
    Claro,
}

impl From<ModoTema> for Modo {
    fn from(m: ModoTema) -> Modo {
        match m {
            ModoTema::Oscuro => Modo::Oscuro,
            ModoTema::Claro => Modo::Claro,
        }
    }
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[serde(tag = "estado", rename_all = "snake_case")]
pub enum EstadoMod {
    SinInstalar {
        publicada: Option<String>,
    },
    AlDia {
        instalada: String,
        publicada: String,
    },
    ConActualizacion {
        instalada: String,
        publicada: String,
    },
}

impl From<plugin::EstadoMod> for EstadoMod {
    fn from(e: plugin::EstadoMod) -> Self {
        match e {
            plugin::EstadoMod::SinInstalar { publicada } => EstadoMod::SinInstalar { publicada },
            plugin::EstadoMod::AlDia {
                instalada,
                publicada,
            } => EstadoMod::AlDia {
                instalada,
                publicada,
            },
            plugin::EstadoMod::ConActualizacion {
                instalada,
                publicada,
            } => EstadoMod::ConActualizacion {
                instalada,
                publicada,
            },
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum EstadoEmulador {
    NoEncontrado,
    Encontrado,
    Aplicado,
}

impl From<acciones::EstadoEmulador> for EstadoEmulador {
    fn from(e: acciones::EstadoEmulador) -> Self {
        match e {
            acciones::EstadoEmulador::NoEncontrado => EstadoEmulador::NoEncontrado,
            acciones::EstadoEmulador::Encontrado => EstadoEmulador::Encontrado,
            acciones::EstadoEmulador::Aplicado => EstadoEmulador::Aplicado,
        }
    }
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct InfoEmulador {
    pub id: String,
    pub nombre: String,
    pub estado: EstadoEmulador,
    pub flatpak: bool,
    pub preview: bool,
    pub error: Option<ErrorComando>,
}

impl From<acciones::InfoEmulador> for InfoEmulador {
    fn from(i: acciones::InfoEmulador) -> Self {
        InfoEmulador {
            id: i.id,
            nombre: i.nombre,
            estado: i.estado.into(),
            flatpak: i.flatpak,
            preview: i.preview,
            error: i.error.map(ErrorComando::from),
        }
    }
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct ResultadoEmulador {
    pub id: String,
    pub ok: bool,
    pub cambio: bool,
    pub error: Option<ErrorComando>,
}

impl From<acciones::ResultadoEmulador> for ResultadoEmulador {
    fn from(r: acciones::ResultadoEmulador) -> Self {
        ResultadoEmulador {
            id: r.id,
            ok: r.ok,
            cambio: r.cambio,
            error: r.error.map(ErrorComando::from),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use gvterm_nucleo::plugin::ErrorMod;

    #[test]
    fn estado_se_serializa_con_su_etiqueta() {
        let e = EstadoMod::from(plugin::estado_mod(Some("0.1.0"), Some("0.2.0")).unwrap());
        assert_eq!(
            serde_json::to_value(&e).unwrap(),
            serde_json::json!({"estado":"con_actualizacion","instalada":"0.1.0","publicada":"0.2.0"})
        );
        let e = EstadoMod::from(plugin::estado_mod(None, Some("0.1.0")).unwrap());
        assert_eq!(
            serde_json::to_value(&e).unwrap(),
            serde_json::json!({"estado":"sin_instalar","publicada":"0.1.0"})
        );
    }

    #[test]
    fn el_error_se_serializa_con_tipo_y_mensaje() {
        let e = ErrorComando::from(acciones::ErrorComando::from(ErrorMod::SinClaude));
        assert_eq!(
            serde_json::to_value(e).unwrap(),
            serde_json::json!({"tipo":"sin_claude","mensaje":"falta Claude Code: instálalo antes de instalar el Mod"})
        );
    }

    #[test]
    fn el_modo_llega_en_snake_case() {
        let m: ModoTema = serde_json::from_str("\"claro\"").unwrap();
        assert_eq!(m, ModoTema::Claro);
        assert!(serde_json::from_str::<ModoTema>("\"Claro\"").is_err());
    }
}
