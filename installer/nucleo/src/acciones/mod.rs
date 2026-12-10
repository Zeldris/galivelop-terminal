//! Las acciones del Instalador: cada función recibe el `Ejecutor` y las `Rutas`, así se prueba con un `Ejecutor`
//! falso y carpetas temporales. La interfaz las llama fuera de su hilo.

mod errores;

pub use errores::ErrorComando;

use crate::aplicar;
use crate::copias::{self, Copia};
use crate::ejecutor::Ejecutor;
use crate::emuladores::{self, Detectado, Emulador, Instalacion};
use crate::plugin::{self, EstadoMod};
use crate::rutas::{Rutas, Sistema};
use crate::temas::Modo;
use std::path::PathBuf;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum EstadoEmulador {
    NoEncontrado,
    Encontrado,
    /// Hay copia de seguridad: el Tema está aplicado.
    Aplicado,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct InfoEmulador {
    /// Clave estable (`copias::clave`): distingue flatpak y Preview de la instalación normal.
    pub id: String,
    pub nombre: String,
    pub estado: EstadoEmulador,
    pub flatpak: bool,
    /// Windows Terminal Preview.
    pub preview: bool,
    /// Si no se pudo leer su copia de seguridad (manifiesto ilegible): el estado queda en `encontrado`, para poder
    /// seguir y quitar; los demás Emuladores no se ven afectados.
    pub error: Option<ErrorComando>,
}

/// Resultado de aplicar o quitar el Tema en un Emulador.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct ResultadoEmulador {
    pub id: String,
    pub ok: bool,
    /// Al quitar: `false` si no había copia y no se cambió nada. Al aplicar, siempre `true` si `ok`.
    pub cambio: bool,
    pub error: Option<ErrorComando>,
}

impl ResultadoEmulador {
    fn de(id: &str, r: Result<bool, ErrorComando>) -> Self {
        match r {
            Ok(cambio) => ResultadoEmulador {
                id: id.to_string(),
                ok: true,
                cambio,
                error: None,
            },
            Err(e) => ResultadoEmulador {
                id: id.to_string(),
                ok: false,
                cambio: false,
                error: Some(e),
            },
        }
    }
}

/// El estado del Mod y las carpetas de proyecto que no contestaron, cuya versión no cuenta en él.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct LecturaMod {
    pub estado: EstadoMod,
    pub sin_respuesta: Vec<PathBuf>,
}

pub fn estado_mod(ej: &dyn Ejecutor) -> Result<EstadoMod, ErrorComando> {
    Ok(leer_mod(ej)?.estado)
}

/// Lee el estado del Mod. Con carpetas que no contestan y ninguna otra instalación es un error: no se sabe.
pub fn leer_mod(ej: &dyn Ejecutor) -> Result<LecturaMod, ErrorComando> {
    let mut instalado = plugin::mod_instalado(ej)?.conocido()?;
    let sin_respuesta = std::mem::take(&mut instalado.sin_respuesta);
    let estado = estado_de(ej, instalado)?;
    Ok(LecturaMod {
        estado,
        sin_respuesta,
    })
}

fn estado_de(
    ej: &dyn Ejecutor,
    instalado: plugin::ModInstalado,
) -> Result<EstadoMod, ErrorComando> {
    // Con un marketplace `gvterm` de otra fuente la versión publicada no es la de GitHub (decía «al día» con la
    // 0.3.0): no se lee de ahí ni se toca nada; con el Mod puesto se ofrece actualizar, y el cambio lo hace el botón.
    if plugin::marketplace_ajeno(ej)? {
        return Ok(match instalado.version {
            Some(instalada) => EstadoMod::ConActualizacion {
                instalada,
                publicada: "GitHub".into(),
            },
            None => plugin::estado_mod_con_inline(None, instalado.inline, None)?,
        });
    }
    let publicada = plugin::version_publicada(ej)?;
    Ok(plugin::estado_mod_con_inline(
        instalado.version.as_deref(),
        instalado.inline,
        publicada.as_deref(),
    )?)
}

/// La ruta del marketplace local que instalar o actualizar sustituiría; `None` si no es de este equipo.
pub fn marketplace_local(ej: &dyn Ejecutor) -> Result<Option<String>, ErrorComando> {
    Ok(plugin::marketplace_local(ej)?)
}

/// Cómo acabó instalar o actualizar el Mod, con las carpetas omitidas.
pub type CambioMod = plugin::Cambio<ErrorComando>;

fn cambio_mod(c: plugin::Cambio) -> CambioMod {
    plugin::Cambio {
        omitidas: c.omitidas,
        resultado: c.resultado.map_err(ErrorComando::from),
    }
}

pub fn instalar_mod(ej: &dyn Ejecutor) -> CambioMod {
    cambio_mod(plugin::instalar(ej))
}

pub fn actualizar_mod(ej: &dyn Ejecutor) -> CambioMod {
    cambio_mod(plugin::actualizar(ej))
}

/// Emuladores que existen en ese sistema.
fn del_sistema(sistema: Sistema) -> Vec<Emulador> {
    Emulador::todos()
        .into_iter()
        .filter(|e| (*e == Emulador::WindowsTerminal) == (sistema == Sistema::Windows))
        .collect()
}

fn detectado_base(emulador: Emulador) -> Detectado {
    Detectado {
        emulador,
        instalacion: Instalacion::Sistema,
        config: PathBuf::new(),
        datos: PathBuf::new(),
    }
}

/// Todos los Emuladores del sistema: los detectados (uno por instalación) y, de los que no se encontró ninguna, uno
/// «no encontrado» con el id de su instalación normal.
pub fn emuladores(rutas: &Rutas, sistema: Sistema) -> Result<Vec<InfoEmulador>, ErrorComando> {
    let detectados = emuladores::detectar(rutas, sistema);
    let mut salida = Vec::new();
    for emulador in del_sistema(sistema) {
        let propios: Vec<&Detectado> = detectados
            .iter()
            .filter(|d| d.emulador == emulador)
            .collect();
        if propios.is_empty() {
            salida.push(InfoEmulador {
                id: copias::clave(&detectado_base(emulador)),
                nombre: emulador.nombre().to_string(),
                estado: EstadoEmulador::NoEncontrado,
                flatpak: false,
                preview: false,
                error: None,
            });
        }
        for det in propios {
            let (aplicado, error) = match Copia::abrir(det, rutas) {
                Ok(c) => (c.existe(), None),
                Err(e) => (false, Some(ErrorComando::from(e))),
            };
            salida.push(InfoEmulador {
                id: copias::clave(det),
                nombre: emulador.nombre().to_string(),
                estado: if aplicado {
                    EstadoEmulador::Aplicado
                } else {
                    EstadoEmulador::Encontrado
                },
                flatpak: matches!(det.instalacion, Instalacion::Flatpak { .. }),
                preview: det.instalacion == Instalacion::Preview,
                error,
            });
        }
    }
    Ok(salida)
}

/// Busca el Emulador detectado de un id: desconocido, o conocido pero no encontrado, son errores de ese id.
fn buscar<'a>(
    id: &str,
    detectados: &'a [Detectado],
    sistema: Sistema,
) -> Result<&'a Detectado, ErrorComando> {
    if let Some(d) = detectados.iter().find(|d| copias::clave(d) == id) {
        return Ok(d);
    }
    if del_sistema(sistema)
        .into_iter()
        .any(|e| copias::clave(&detectado_base(e)) == id)
    {
        Err(ErrorComando::new(
            "emulador_no_encontrado",
            format!("no se encontró el Emulador «{id}» en este equipo"),
        ))
    } else {
        Err(ErrorComando::new(
            "emulador_desconocido",
            format!("«{id}» no es un Emulador conocido"),
        ))
    }
}

fn por_cada(
    ids: &[String],
    rutas: &Rutas,
    sistema: Sistema,
    mut accion: impl FnMut(&Detectado) -> Result<bool, ErrorComando>,
) -> Vec<ResultadoEmulador> {
    let detectados = emuladores::detectar(rutas, sistema);
    // Un id repetido se aplica o quita una sola vez, en el orden de su primera aparición.
    let mut vistos = std::collections::HashSet::new();
    ids.iter()
        .filter(|id| vistos.insert(id.as_str()))
        .map(|id| {
            let r = buscar(id, &detectados, sistema).and_then(&mut accion);
            ResultadoEmulador::de(id, r)
        })
        .collect()
}

pub fn aplicar_tema(
    ids: &[String],
    modo: Modo,
    ej: &dyn Ejecutor,
    rutas: &Rutas,
    sistema: Sistema,
) -> Vec<ResultadoEmulador> {
    por_cada(ids, rutas, sistema, |det| {
        aplicar::aplicar(det, modo, rutas, ej)?;
        Ok(true)
    })
}

pub fn quitar_tema(
    ids: &[String],
    ej: &dyn Ejecutor,
    rutas: &Rutas,
    sistema: Sistema,
) -> Vec<ResultadoEmulador> {
    por_cada(ids, rutas, sistema, |det| {
        Ok(aplicar::quitar(det, rutas, ej)?)
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::ejecutor::{ErrorEjecutar, Salida};
    use std::ffi::OsString;
    use std::fs;
    use tempfile::TempDir;

    /// Responde según el texto de la orden (`claude plugin list --json`); una orden sin respuesta es un fallo.
    struct EjecutorFalso(Vec<(&'static str, Result<Salida, ErrorEjecutar>)>);

    impl Ejecutor for EjecutorFalso {
        fn ejecutar_con_entrada(
            &self,
            programa: &str,
            args: &[&str],
            _entrada: &str,
        ) -> Result<Salida, ErrorEjecutar> {
            let orden = format!("{programa} {}", args.join(" "));
            match self.0.iter().find(|(o, _)| *o == orden) {
                Some((_, r)) => r.clone_resultado(),
                None => panic!("orden no esperada: {orden}"),
            }
        }
    }

    trait ClonarResultado {
        fn clone_resultado(&self) -> Self;
    }

    impl ClonarResultado for Result<Salida, ErrorEjecutar> {
        fn clone_resultado(&self) -> Self {
            match self {
                Ok(s) => Ok(s.clone()),
                Err(ErrorEjecutar::NoEncontrado { programa, path }) => {
                    Err(ErrorEjecutar::NoEncontrado {
                        programa: programa.clone(),
                        path: path.clone(),
                    })
                }
                Err(ErrorEjecutar::Io(d)) => Err(ErrorEjecutar::Io(d.clone())),
            }
        }
    }

    fn ok(stdout: &str) -> Result<Salida, ErrorEjecutar> {
        Ok(Salida {
            codigo: Some(0),
            stdout: stdout.into(),
            stderr: String::new(),
        })
    }

    /// Un `Ejecutor` para los Emuladores que escriben archivos: si se le llama, falla.
    fn sin_ordenes() -> EjecutorFalso {
        EjecutorFalso(vec![])
    }

    fn mod_con(instalada: Option<&str>, publicada: Option<&str>) -> EjecutorFalso {
        let lista = match instalada {
            Some(v) => format!(r#"[{{"id":"gvterm@gvterm","version":"{v}"}}]"#),
            None => "[]".to_string(),
        };
        let disponibles = match publicada {
            Some(v) => format!(
                r#"{{"available":[{{"pluginId":"gvterm@gvterm","source":"./mod","version":"{v}"}}]}}"#
            ),
            None => r#"{"available":[]}"#.to_string(),
        };
        EjecutorFalso(vec![
            ("claude plugin list --json", ok(&lista)),
            (
                "claude plugin marketplace list --json",
                ok(
                    r#"[{"name":"gvterm","source":"github","repo":"Zeldris/galivelop-terminal","installLocation":"/casa/mkt"}]"#,
                ),
            ),
            ("claude plugin marketplace update gvterm", ok("")),
            ("claude plugin list --available --json", ok(&disponibles)),
        ])
    }

    #[test]
    fn estado_mod_sin_instalar() {
        let r = estado_mod(&mod_con(None, Some("0.1.0"))).unwrap();
        assert_eq!(
            r,
            EstadoMod::SinInstalar {
                publicada: Some("0.1.0".into())
            }
        );
    }

    #[test]
    fn estado_mod_al_dia() {
        let r = estado_mod(&mod_con(Some("0.10.0"), Some("0.10.0"))).unwrap();
        assert!(matches!(r, EstadoMod::AlDia { .. }), "{r:?}");
    }

    #[test]
    fn estado_mod_con_actualizacion_compara_como_semver() {
        let r = estado_mod(&mod_con(Some("0.9.0"), Some("0.10.0"))).unwrap();
        assert_eq!(
            r,
            EstadoMod::ConActualizacion {
                instalada: "0.9.0".into(),
                publicada: "0.10.0".into()
            }
        );
    }

    #[test]
    fn estado_mod_solo_inline_es_puesto_a_mano() {
        let mut ej = mod_con(None, Some("0.1.0"));
        ej.0[0] = (
            "claude plugin list --json",
            ok(r#"[{"id":"gvterm@inline","version":"0.0.0","scope":"session"}]"#),
        );
        assert_eq!(
            estado_mod(&ej).unwrap(),
            EstadoMod::PuestoAMano {
                publicada: Some("0.1.0".into())
            }
        );
    }

    #[test]
    fn estado_mod_sin_claude_es_un_error_propio() {
        let ej = EjecutorFalso(vec![(
            "claude plugin list --json",
            Err(ErrorEjecutar::NoEncontrado {
                programa: "claude".into(),
                path: None,
            }),
        )]);
        let e = estado_mod(&ej).unwrap_err();
        assert_eq!(e.tipo, "sin_claude");
        assert!(e.mensaje.contains("Claude Code"), "{}", e.mensaje);
    }

    #[test]
    fn estado_mod_con_marketplace_de_otra_fuente_ofrece_actualizar_sin_tocar_nada() {
        let ej = EjecutorFalso(vec![
            (
                "claude plugin list --json",
                ok(r#"[{"id":"gvterm@gvterm","version":"0.3.0"}]"#),
            ),
            (
                "claude plugin marketplace list --json",
                ok(
                    r#"[{"name":"gvterm","source":"directory","path":"/casa/viejo","installLocation":"/casa/viejo"}]"#,
                ),
            ),
        ]);
        // Cualquier otra orden (quitar, añadir, actualizar el marketplace) hace entrar en pánico al doble.
        assert_eq!(
            estado_mod(&ej).unwrap(),
            EstadoMod::ConActualizacion {
                instalada: "0.3.0".into(),
                publicada: "GitHub".into(),
            }
        );
    }

    #[test]
    fn estado_mod_con_version_rara_es_error_de_version() {
        let e = estado_mod(&mod_con(Some("unknown"), Some("0.1.0"))).unwrap_err();
        assert_eq!(e.tipo, "version_invalida");
        assert!(e.mensaje.contains("unknown"));
    }

    #[test]
    fn instalar_y_actualizar_lanzan_su_orden_y_dan_su_error() {
        let ej = EjecutorFalso(vec![
            (
                "claude plugin marketplace list --json",
                ok(
                    r#"[{"name":"gvterm","source":"github","repo":"Zeldris/galivelop-terminal","installLocation":"/x"}]"#,
                ),
            ),
            ("claude plugin install gvterm@gvterm", ok("")),
            ("claude plugin list --json", ok("[]")),
            (
                "claude plugin update gvterm@gvterm",
                Ok(Salida {
                    codigo: Some(1),
                    stdout: String::new(),
                    stderr: "boom".into(),
                }),
            ),
        ]);
        instalar_mod(&ej).resultado.unwrap();
        let e = actualizar_mod(&ej).resultado.unwrap_err();
        assert_eq!(e.tipo, "orden_fallida");
        assert!(e.mensaje.contains("boom"));
    }

    struct Entorno {
        _t: TempDir,
        raiz: PathBuf,
        rutas: Rutas,
        sistema: Sistema,
    }

    fn entorno(sistema: Sistema, ejecutables: &[&str]) -> Entorno {
        let t = tempfile::tempdir().unwrap();
        let raiz = t.path().to_path_buf();
        let bin = raiz.join("bin");
        fs::create_dir_all(&bin).unwrap();
        for e in ejecutables {
            let ruta = bin.join(e);
            fs::write(&ruta, "").unwrap();
            #[cfg(unix)]
            {
                use std::os::unix::fs::PermissionsExt;
                fs::set_permissions(&ruta, fs::Permissions::from_mode(0o755)).unwrap();
            }
        }
        let (home, local) = (raiz.join("home"), raiz.join("local"));
        let var = |n: &str| -> Option<OsString> {
            match n {
                "HOME" | "USERPROFILE" => Some(home.clone().into_os_string()),
                "PATH" => Some(bin.clone().into_os_string()),
                "LOCALAPPDATA" => Some(local.clone().into_os_string()),
                _ => None,
            }
        };
        let rutas = Rutas::desde_entorno(sistema, var).unwrap();
        Entorno {
            _t: t,
            raiz,
            rutas,
            sistema,
        }
    }

    fn estados(e: &Entorno) -> Vec<(String, EstadoEmulador)> {
        emuladores(&e.rutas, e.sistema)
            .unwrap()
            .into_iter()
            .map(|i| (i.id, i.estado))
            .collect()
    }

    fn ids(v: &[&str]) -> Vec<String> {
        v.iter().map(|s| s.to_string()).collect()
    }

    #[test]
    #[cfg_attr(windows, ignore = "escenario de Linux")]
    fn emuladores_de_linux_son_los_cinco_con_su_estado() {
        let e = entorno(Sistema::Linux, &["kitty", "alacritty"]);
        let lista = emuladores(&e.rutas, e.sistema).unwrap();
        let nombres: Vec<&str> = lista.iter().map(|i| i.nombre.as_str()).collect();
        assert_eq!(
            nombres,
            ["Konsole", "Kitty", "Alacritty", "Ghostty", "GNOME Terminal"]
        );
        assert_eq!(
            estados(&e),
            [
                ("konsole".into(), EstadoEmulador::NoEncontrado),
                ("kitty".into(), EstadoEmulador::Encontrado),
                ("alacritty".into(), EstadoEmulador::Encontrado),
                ("ghostty".into(), EstadoEmulador::NoEncontrado),
                ("gnome-terminal".into(), EstadoEmulador::NoEncontrado),
            ]
        );
        assert!(lista.iter().all(|i| !i.flatpak && !i.preview));
    }

    #[test]
    fn emulador_flatpak_lleva_su_id_y_la_marca() {
        let e = entorno(Sistema::Linux, &[]);
        fs::create_dir_all(e.rutas.datos_usuario.join("flatpak/app/org.kde.konsole")).unwrap();
        let lista = emuladores(&e.rutas, e.sistema).unwrap();
        let konsole: Vec<_> = lista.iter().filter(|i| i.nombre == "Konsole").collect();
        assert_eq!(konsole.len(), 1, "solo la instalación flatpak: {konsole:?}");
        assert_eq!(konsole[0].id, "konsole-flatpak-org.kde.konsole");
        assert!(konsole[0].flatpak);
        assert_eq!(konsole[0].estado, EstadoEmulador::Encontrado);
    }

    #[test]
    fn emuladores_de_windows_distinguen_estable_y_preview() {
        let e = entorno(Sistema::Windows, &[]);
        assert_eq!(
            estados(&e),
            [("windows-terminal".into(), EstadoEmulador::NoEncontrado)]
        );
        let paquetes = e.raiz.join("local/Packages");
        for p in [
            "Microsoft.WindowsTerminal_8wekyb3d8bbwe",
            "Microsoft.WindowsTerminalPreview_8wekyb3d8bbwe",
        ] {
            fs::create_dir_all(paquetes.join(p).join("LocalState")).unwrap();
        }
        let lista = emuladores(&e.rutas, e.sistema).unwrap();
        let datos: Vec<(&str, bool)> = lista.iter().map(|i| (i.id.as_str(), i.preview)).collect();
        assert_eq!(
            datos,
            [
                ("windows-terminal", false),
                ("windows-terminal-preview", true)
            ]
        );
        assert!(lista.iter().all(|i| !i.flatpak));
    }

    #[test]
    #[cfg_attr(windows, ignore = "escenario de Linux")]
    fn aplicar_y_quitar_cambian_el_estado_de_encontrado_a_aplicado() {
        let e = entorno(Sistema::Linux, &["kitty"]);
        let r = aplicar_tema(
            &ids(&["kitty"]),
            Modo::Claro,
            &sin_ordenes(),
            &e.rutas,
            e.sistema,
        );
        assert_eq!(r.len(), 1);
        assert!(r[0].ok && r[0].error.is_none(), "{r:?}");
        assert!(estados(&e).contains(&("kitty".into(), EstadoEmulador::Aplicado)));

        let r = quitar_tema(&ids(&["kitty"]), &sin_ordenes(), &e.rutas, e.sistema);
        assert!(r[0].ok && r[0].cambio, "{r:?}");
        assert!(estados(&e).contains(&("kitty".into(), EstadoEmulador::Encontrado)));

        // Sin copia no hay nada que quitar: bien, pero sin cambio.
        let r = quitar_tema(&ids(&["kitty"]), &sin_ordenes(), &e.rutas, e.sistema);
        assert!(r[0].ok && !r[0].cambio, "{r:?}");
    }

    #[test]
    #[cfg_attr(windows, ignore = "escenario de Linux")]
    fn el_fallo_de_uno_no_para_a_los_demas() {
        let e = entorno(Sistema::Linux, &["kitty", "alacritty"]);
        // Un alacritty.toml roto: ese falla y no se toca; kitty va después y debe aplicarse.
        let conf = e.rutas.config.join("alacritty/alacritty.toml");
        fs::create_dir_all(conf.parent().unwrap()).unwrap();
        fs::write(&conf, "esto = [no es toml").unwrap();
        let r = aplicar_tema(
            &ids(&["alacritty", "kitty"]),
            Modo::Oscuro,
            &sin_ordenes(),
            &e.rutas,
            e.sistema,
        );
        assert_eq!(r.len(), 2);
        assert_eq!(r[0].id, "alacritty");
        assert!(!r[0].ok);
        assert_eq!(r[0].error.as_ref().unwrap().tipo, "config_ilegible");
        assert_eq!(r[1].id, "kitty");
        assert!(r[1].ok, "{r:?}");
        assert!(estados(&e).contains(&("kitty".into(), EstadoEmulador::Aplicado)));
        assert_eq!(fs::read_to_string(&conf).unwrap(), "esto = [no es toml");
    }

    #[test]
    #[cfg_attr(windows, ignore = "escenario de Linux")]
    fn id_desconocido_o_no_encontrado_es_resultado_con_error() {
        let e = entorno(Sistema::Linux, &["kitty"]);
        let pedidos = ids(&["nope", "ghostty", "kitty"]);
        let tipos = |r: &[ResultadoEmulador]| -> Vec<Option<String>> {
            r.iter()
                .map(|x| x.error.as_ref().map(|e| e.tipo.clone()))
                .collect()
        };
        let r = aplicar_tema(&pedidos, Modo::Oscuro, &sin_ordenes(), &e.rutas, e.sistema);
        assert_eq!(
            tipos(&r),
            [
                Some("emulador_desconocido".to_string()),
                Some("emulador_no_encontrado".to_string()),
                None
            ]
        );
        assert!(r[0].mensaje_contiene("nope"));
        let r = quitar_tema(&pedidos, &sin_ordenes(), &e.rutas, e.sistema);
        assert_eq!(r[0].error.as_ref().unwrap().tipo, "emulador_desconocido");
        assert_eq!(r[1].error.as_ref().unwrap().tipo, "emulador_no_encontrado");
        assert!(r[2].ok);
        // Windows no conoce los Emuladores de Linux.
        let w = entorno(Sistema::Windows, &[]);
        let r = aplicar_tema(
            &ids(&["kitty"]),
            Modo::Oscuro,
            &sin_ordenes(),
            &w.rutas,
            w.sistema,
        );
        assert_eq!(r[0].error.as_ref().unwrap().tipo, "emulador_desconocido");
    }

    impl ResultadoEmulador {
        fn mensaje_contiene(&self, t: &str) -> bool {
            self.error.as_ref().is_some_and(|e| e.mensaje.contains(t))
        }
    }

    #[test]
    #[cfg_attr(windows, ignore = "escenario de Linux")]
    fn copia_ilegible_de_un_emulador_no_tira_la_lista() {
        let e = entorno(Sistema::Linux, &["kitty", "alacritty"]);
        let carpeta = e.rutas.datos.join("copias/kitty");
        fs::create_dir_all(&carpeta).unwrap();
        fs::write(carpeta.join("manifiesto.json"), "{ esto no es json").unwrap();
        let lista = emuladores(&e.rutas, e.sistema).unwrap();
        assert_eq!(lista.len(), 5);
        let kitty = lista.iter().find(|i| i.id == "kitty").unwrap();
        assert_eq!(kitty.estado, EstadoEmulador::Encontrado);
        assert_eq!(kitty.error.as_ref().unwrap().tipo, "config_ilegible");
        let alacritty = lista.iter().find(|i| i.id == "alacritty").unwrap();
        assert!(alacritty.error.is_none());
    }

    #[test]
    #[cfg_attr(windows, ignore = "escenario de Linux")]
    fn ids_repetidos_se_procesan_una_vez_en_orden() {
        let e = entorno(Sistema::Linux, &["kitty", "alacritty"]);
        let pedidos = ids(&["kitty", "alacritty", "kitty", "kitty"]);
        let r = aplicar_tema(&pedidos, Modo::Oscuro, &sin_ordenes(), &e.rutas, e.sistema);
        let id: Vec<&str> = r.iter().map(|x| x.id.as_str()).collect();
        assert_eq!(id, ["kitty", "alacritty"]);
        let r = quitar_tema(&pedidos, &sin_ordenes(), &e.rutas, e.sistema);
        assert_eq!(r.len(), 2);
        assert!(r.iter().all(|x| x.ok && x.cambio), "{r:?}");
    }
}
