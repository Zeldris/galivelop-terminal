//! Copia de seguridad de los archivos que toca el Instalador, con un manifiesto para devolverlos a como estaban.

use crate::aplicar::{ErrorTema, io};
use crate::emuladores::{Detectado, Emulador, Instalacion};
use crate::rutas::Rutas;
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::fs;
use std::path::{Path, PathBuf};

const MANIFIESTO: &str = "manifiesto.json";

/// Un archivo tocado: dónde está, si existía antes de la primera aplicación y el nombre de su copia.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Entrada {
    pub ruta: PathBuf,
    pub existia: bool,
    pub copia: Option<String>,
}

#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct Manifiesto {
    #[serde(default)]
    pub archivos: Vec<Entrada>,
    /// Datos que no son archivos (en GNOME Terminal, el volcado de dconf).
    #[serde(default)]
    pub extras: BTreeMap<String, String>,
}

pub struct Copia {
    carpeta: PathBuf,
    manifiesto: Manifiesto,
    /// Si ya hay un manifiesto en disco.
    existe: bool,
}

fn nombre_emulador(e: Emulador) -> &'static str {
    match e {
        Emulador::Konsole => "konsole",
        Emulador::Kitty => "kitty",
        Emulador::Alacritty => "alacritty",
        Emulador::Ghostty => "ghostty",
        Emulador::GnomeTerminal => "gnome-terminal",
        Emulador::WindowsTerminal => "windows-terminal",
    }
}

/// Clave estable de una instalación detectada, apta para nombre de carpeta.
pub fn clave(det: &Detectado) -> String {
    let base = nombre_emulador(det.emulador);
    match &det.instalacion {
        Instalacion::Sistema => base.to_string(),
        Instalacion::Flatpak { id } => format!("{base}-flatpak-{id}"),
        Instalacion::Preview => format!("{base}-preview"),
    }
}

impl Copia {
    /// Abre la copia de esa instalación. No escribe nada hasta el primer `guardar`.
    pub fn abrir(det: &Detectado, rutas: &Rutas) -> Result<Copia, ErrorTema> {
        let carpeta = rutas.datos.join("copias").join(clave(det));
        let ruta = carpeta.join(MANIFIESTO);
        match fs::read_to_string(&ruta) {
            Ok(texto) => {
                let manifiesto =
                    serde_json::from_str(&texto).map_err(|e| ErrorTema::ConfigIlegible {
                        ruta: ruta.clone(),
                        detalle: e.to_string(),
                    })?;
                Ok(Copia {
                    carpeta,
                    manifiesto,
                    existe: true,
                })
            }
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(Copia {
                carpeta,
                manifiesto: Manifiesto::default(),
                existe: false,
            }),
            Err(e) => Err(io(&ruta)(e)),
        }
    }

    /// Si ya hay una copia guardada de esa instalación.
    pub fn existe(&self) -> bool {
        self.existe
    }

    pub fn manifiesto(&self) -> &Manifiesto {
        &self.manifiesto
    }

    /// Guarda la copia de `ruta` antes de tocarla. Si ya está en el manifiesto no hace nada: la copia buena es la
    /// de la primera aplicación.
    pub fn guardar(&mut self, ruta: &Path) -> Result<(), ErrorTema> {
        if self.manifiesto.archivos.iter().any(|e| e.ruta == ruta) {
            return Ok(());
        }
        fs::create_dir_all(&self.carpeta).map_err(io(&self.carpeta))?;
        let existia = ruta.is_file();
        let copia = if existia {
            let nombre = format!("{}.copia", self.manifiesto.archivos.len());
            let destino = self.carpeta.join(&nombre);
            fs::copy(ruta, &destino).map_err(io(&destino))?;
            Some(nombre)
        } else {
            None
        };
        self.manifiesto.archivos.push(Entrada {
            ruta: ruta.to_path_buf(),
            existia,
            copia,
        });
        self.escribir_manifiesto()
    }

    /// Apunta un dato que no es un archivo (si ya estaba, se conserva el primero).
    pub fn guardar_extra(&mut self, clave: &str, valor: &str) -> Result<(), ErrorTema> {
        if self.manifiesto.extras.contains_key(clave) {
            return Ok(());
        }
        fs::create_dir_all(&self.carpeta).map_err(io(&self.carpeta))?;
        self.manifiesto
            .extras
            .insert(clave.to_string(), valor.to_string());
        self.escribir_manifiesto()
    }

    /// Escribe el manifiesto en un temporal y lo renombra: un fallo a medias no lo deja cortado.
    fn escribir_manifiesto(&mut self) -> Result<(), ErrorTema> {
        let ruta = self.carpeta.join(MANIFIESTO);
        let tmp = self.carpeta.join(format!("{MANIFIESTO}.tmp"));
        let texto = serde_json::to_string_pretty(&self.manifiesto).map_err(|e| {
            ErrorTema::ConfigIlegible {
                ruta: ruta.clone(),
                detalle: e.to_string(),
            }
        })?;
        fs::write(&tmp, texto).map_err(io(&tmp))?;
        fs::rename(&tmp, &ruta).map_err(io(&ruta))?;
        self.existe = true;
        Ok(())
    }

    /// Devuelve cada archivo a como estaba, borra los que no existían y borra la copia. `false` si no había copia.
    pub fn restaurar(self) -> Result<bool, ErrorTema> {
        if !self.existe {
            return Ok(false);
        }
        for e in &self.manifiesto.archivos {
            match (&e.copia, e.existia) {
                (Some(nombre), true) => {
                    if let Some(padre) = e.ruta.parent() {
                        fs::create_dir_all(padre).map_err(io(padre))?;
                    }
                    fs::copy(self.carpeta.join(nombre), &e.ruta).map_err(io(&e.ruta))?;
                }
                _ => match fs::remove_file(&e.ruta) {
                    Ok(()) => {}
                    Err(x) if x.kind() == std::io::ErrorKind::NotFound => {}
                    Err(x) => return Err(io(&e.ruta)(x)),
                },
            }
        }
        fs::remove_dir_all(&self.carpeta).map_err(io(&self.carpeta))?;
        Ok(true)
    }
}
