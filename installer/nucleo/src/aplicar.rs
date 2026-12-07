//! Aplicar y quitar el Tema de terminal en cada Emulador, con copia de seguridad.
//!
//! El orden es siempre el mismo: primero se lee y se valida la configuración existente y se calcula todo lo que se
//! va a escribir (sin tocar el disco); luego se guarda la copia de cada archivo; por último se escribe.

use crate::copias::Copia;
use crate::ejecutor::{Ejecutor, ErrorEjecutar, Salida};
use crate::emuladores::{Detectado, Emulador};
use crate::rutas::Rutas;
use crate::temas::{self, Modo};
use jsonc_parser::ParseOptions;
use jsonc_parser::cst::{CstInputValue, CstObject, CstRootNode};
use serde_json::Value;
use std::fmt;
use std::fs;
use std::path::{Path, PathBuf};
use toml_edit::{DocumentMut, Item, Table, value};

#[derive(Debug, PartialEq, Eq)]
pub enum ErrorTema {
    /// Una configuración que no se puede leer (TOML roto, por ejemplo); no se toca.
    ConfigIlegible {
        ruta: PathBuf,
        detalle: String,
    },
    Io {
        ruta: PathBuf,
        detalle: String,
    },
    /// Ese Emulador aún no se sabe configurar.
    NoSoportado(Emulador),
    /// Falta un programa que hace falta para configurar el Emulador (`dconf` en GNOME Terminal).
    FaltaPrograma(String),
    /// Una orden externa falló.
    Orden {
        orden: String,
        codigo: Option<i32>,
        salida: String,
    },
}

impl fmt::Display for ErrorTema {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            ErrorTema::ConfigIlegible { ruta, detalle } => write!(
                f,
                "no se pudo leer {}: {detalle}. No se ha cambiado nada",
                ruta.display()
            ),
            ErrorTema::Io { ruta, detalle } => {
                write!(f, "error con {}: {detalle}", ruta.display())
            }
            ErrorTema::NoSoportado(e) => {
                write!(f, "todavía no se puede aplicar el Tema en {}", e.nombre())
            }
            ErrorTema::FaltaPrograma(p) => {
                write!(f, "falta el programa `{p}`: instálalo para aplicar el Tema")
            }
            ErrorTema::Orden {
                orden,
                codigo,
                salida,
            } => {
                let c = codigo.map_or("sin código".to_string(), |c| c.to_string());
                write!(f, "la orden `{orden}` falló ({c}): {}", salida.trim())
            }
        }
    }
}

impl std::error::Error for ErrorTema {}

/// Convierte un error de entrada y salida en `ErrorTema::Io` de esa ruta.
pub(crate) fn io(ruta: &Path) -> impl Fn(std::io::Error) -> ErrorTema {
    let ruta = ruta.to_path_buf();
    move |e| ErrorTema::Io {
        ruta: ruta.clone(),
        detalle: e.to_string(),
    }
}

/// Un archivo con su contenido final, calculado antes de escribir nada.
struct Cambio {
    ruta: PathBuf,
    contenido: String,
}

/// Lee un archivo de texto; `None` si no existe.
fn leer(ruta: &Path) -> Result<Option<String>, ErrorTema> {
    match fs::read_to_string(ruta) {
        Ok(t) => Ok(Some(t)),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(None),
        Err(e) if e.kind() == std::io::ErrorKind::InvalidData => Err(ErrorTema::ConfigIlegible {
            ruta: ruta.to_path_buf(),
            detalle: "no es texto UTF-8".to_string(),
        }),
        Err(e) => Err(io(ruta)(e)),
    }
}

/// Quita las líneas que cumplan `es_nuestra` y añade `nueva` al final; lo demás queda tal cual.
fn reemplazar_lineas(texto: &str, es_nuestra: impl Fn(&str) -> bool, nueva: &str) -> String {
    let mut salida: String = texto
        .split_inclusive('\n')
        .filter(|l| !es_nuestra(l.trim()))
        .collect();
    if !salida.is_empty() && !salida.ends_with('\n') {
        salida.push('\n');
    }
    salida.push_str(nueva);
    salida.push('\n');
    salida
}

fn archivos_del_tema(carpeta: &Path, emulador: Emulador, modo: Modo) -> Vec<Cambio> {
    temas::archivos(emulador, modo)
        .into_iter()
        .map(|a| Cambio {
            ruta: carpeta.join(a.nombre),
            contenido: a.contenido.to_string(),
        })
        .collect()
}

fn preparar_kitty(det: &Detectado, modo: Modo) -> Result<Vec<Cambio>, ErrorTema> {
    let carpeta = det.config.join("kitty");
    let conf = carpeta.join("kitty.conf");
    let previo = leer(&conf)?.unwrap_or_default();
    let linea = format!("include galivelop-{}.conf", modo.sufijo());
    let contenido = reemplazar_lineas(
        &previo,
        |l| l == "include galivelop-dark.conf" || l == "include galivelop-light.conf",
        &linea,
    );
    let mut cambios = archivos_del_tema(&carpeta, Emulador::Kitty, modo);
    cambios.push(Cambio {
        ruta: conf,
        contenido,
    });
    Ok(cambios)
}

fn es_theme_galivelop(l: &str) -> bool {
    let Some((clave, valor)) = l.split_once('=') else {
        return false;
    };
    clave.trim() == "theme" && matches!(valor.trim(), "Galivelop Dark" | "Galivelop Light")
}

fn preparar_ghostty(det: &Detectado, modo: Modo) -> Result<Vec<Cambio>, ErrorTema> {
    let carpeta = det.config.join("ghostty");
    // `config.ghostty` si existe; si no, `config` (que se crea si no hay ninguna). Sin comprobar en Ghostty real: T13.
    let nuevo = carpeta.join("config.ghostty");
    let conf = if nuevo.is_file() {
        nuevo
    } else {
        carpeta.join("config")
    };
    let previo = leer(&conf)?.unwrap_or_default();
    // El `theme =` de la persona se queda: en Ghostty gana la última línea, la nuestra.
    let contenido = reemplazar_lineas(
        &previo,
        es_theme_galivelop,
        &format!("theme = Galivelop {}", modo.nombre()),
    );
    let mut cambios = archivos_del_tema(&carpeta.join("themes"), Emulador::Ghostty, modo);
    cambios.push(Cambio {
        ruta: conf,
        contenido,
    });
    Ok(cambios)
}

fn es_perfil_activo(l: &str) -> bool {
    l.split_once('=')
        .is_some_and(|(clave, _)| clave.trim() == "DefaultProfile")
}

/// Pone `DefaultProfile=` en `[Desktop Entry]`: cambia la clave si está y crea la sección si falta.
fn poner_perfil(previo: &str, perfil: &str) -> String {
    let nueva = format!("DefaultProfile={perfil}\n");
    let lineas: Vec<&str> = previo.split_inclusive('\n').collect();
    let cabecera = lineas.iter().position(|l| l.trim() == "[Desktop Entry]");
    let Some(inicio) = cabecera else {
        let mut s = previo.to_string();
        if !s.is_empty() && !s.ends_with('\n') {
            s.push('\n');
        }
        if !s.is_empty() {
            s.push('\n');
        }
        s.push_str("[Desktop Entry]\n");
        s.push_str(&nueva);
        return s;
    };
    let fin = lineas[inicio + 1..]
        .iter()
        .position(|l| l.trim_start().starts_with('['))
        .map_or(lineas.len(), |p| inicio + 1 + p);
    let mut salida = Vec::new();
    let mut puesta = false;
    for (i, l) in lineas.iter().enumerate() {
        if i > inicio && i < fin && es_perfil_activo(l) {
            if !puesta {
                salida.push(nueva.clone());
                puesta = true;
            }
            continue;
        }
        salida.push(l.to_string());
    }
    if !puesta {
        // Tras la última línea con contenido de la sección.
        let sitio = (inicio + 1..fin)
            .rev()
            .find(|&i| !lineas[i].trim().is_empty())
            .unwrap_or(inicio)
            + 1;
        // `salida` tiene las mismas posiciones que `lineas` mientras no se quitó ninguna.
        if !salida[sitio - 1].ends_with('\n') {
            salida[sitio - 1].push('\n');
        }
        salida.insert(sitio, nueva);
    }
    salida.concat()
}

fn preparar_konsole(det: &Detectado, modo: Modo) -> Result<Vec<Cambio>, ErrorTema> {
    let conf = det.config.join("konsolerc");
    let previo = leer(&conf)?.unwrap_or_default();
    let contenido = poner_perfil(&previo, &format!("Galivelop{}.profile", modo.nombre()));
    let mut cambios = archivos_del_tema(&det.datos.join("konsole"), Emulador::Konsole, modo);
    cambios.push(Cambio {
        ruta: conf,
        contenido,
    });
    Ok(cambios)
}

fn ilegible(ruta: &Path, detalle: impl fmt::Display) -> ErrorTema {
    ErrorTema::ConfigIlegible {
        ruta: ruta.to_path_buf(),
        detalle: detalle.to_string(),
    }
}

fn es_tema_alacritty(ruta: &str) -> bool {
    ruta.ends_with("galivelop-dark.toml") || ruta.ends_with("galivelop-light.toml")
}

fn preparar_alacritty(det: &Detectado, modo: Modo) -> Result<Vec<Cambio>, ErrorTema> {
    let carpeta = det.config.join("alacritty");
    let conf = carpeta.join("alacritty.toml");
    let tema = carpeta.join(format!("galivelop-{}.toml", modo.sufijo()));
    let previo = leer(&conf)?.unwrap_or_default();
    // toml_edit conserva comentarios y formato; un TOML roto falla aquí, antes de escribir nada.
    let mut doc: DocumentMut = previo.parse().map_err(|e| ilegible(&conf, e))?;
    let general = doc
        .entry("general")
        .or_insert_with(|| Item::Table(Table::new()))
        .as_table_like_mut()
        .ok_or_else(|| ilegible(&conf, "`general` no es una tabla"))?;
    let lista = general
        .entry("import")
        .or_insert_with(|| value(toml_edit::Array::new()))
        .as_array_mut()
        .ok_or_else(|| ilegible(&conf, "`general.import` no es una lista"))?;
    lista.retain(|v| !v.as_str().is_some_and(es_tema_alacritty));
    lista.push(tema.to_string_lossy().as_ref());
    let mut cambios = archivos_del_tema(&carpeta, Emulador::Alacritty, modo);
    cambios.push(Cambio {
        ruta: conf,
        contenido: doc.to_string(),
    });
    Ok(cambios)
}

fn preparar(det: &Detectado, modo: Modo) -> Result<Vec<Cambio>, ErrorTema> {
    match det.emulador {
        Emulador::Kitty => preparar_kitty(det, modo),
        Emulador::Ghostty => preparar_ghostty(det, modo),
        Emulador::Konsole => preparar_konsole(det, modo),
        Emulador::Alacritty => preparar_alacritty(det, modo),
        Emulador::WindowsTerminal => preparar_windows(det, modo),
        // GNOME Terminal no escribe archivos: va por `dconf` (`aplicar_gnome`).
        otro @ Emulador::GnomeTerminal => Err(ErrorTema::NoSoportado(otro)),
    }
}

// ---------------------------------------------------------------------------------------------------------------
// Windows Terminal

/// Los dos esquemas que pone el Instalador; se quitan los dos antes de añadir el del modo.
const ESQUEMAS_GALIVELOP: [&str; 2] = ["Galivelop Dark", "Galivelop Light"];

fn a_entrada(v: &Value) -> CstInputValue {
    match v {
        Value::Null => CstInputValue::Null,
        Value::Bool(b) => CstInputValue::Bool(*b),
        Value::Number(n) => CstInputValue::Number(n.to_string()),
        Value::String(s) => CstInputValue::String(s.clone()),
        Value::Array(l) => CstInputValue::Array(l.iter().map(a_entrada).collect()),
        Value::Object(o) => {
            CstInputValue::Object(o.iter().map(|(k, v)| (k.clone(), a_entrada(v))).collect())
        }
    }
}

/// El objeto que hay en `nombre` dentro de `padre`, creándolo si falta. Error si hay otra cosa.
fn objeto_o_crear(conf: &Path, padre: &CstObject, nombre: &str) -> Result<CstObject, ErrorTema> {
    match padre.get(nombre) {
        None => Ok(padre.object_value_or_set(nombre)),
        Some(p) => p
            .object_value()
            .ok_or_else(|| ilegible(conf, format!("`{nombre}` no es un objeto"))),
    }
}

/// Edita `settings.json` conservando comentarios, comas finales, formato y fines de línea (árbol CST de
/// `jsonc-parser`): quita los esquemas de Galivelop, añade el del modo y fija `profiles.defaults.colorScheme`.
fn editar_settings(conf: &Path, previo: &str, modo: Modo) -> Result<String, ErrorTema> {
    let (bom, cuerpo) = match previo.strip_prefix('\u{feff}') {
        Some(resto) => ("\u{feff}", resto),
        None => ("", previo),
    };
    let cuerpo = if cuerpo.trim().is_empty() {
        "{}"
    } else {
        cuerpo
    };
    let raiz =
        CstRootNode::parse(cuerpo, &ParseOptions::default()).map_err(|e| ilegible(conf, e))?;
    let obj = if raiz.value().is_none() {
        // Solo comentarios: se conservan y el objeto va detrás.
        raiz.object_value_or_set()
    } else {
        raiz.object_value()
            .ok_or_else(|| ilegible(conf, "la raíz no es un objeto"))?
    };

    let nombre = format!("Galivelop {}", modo.nombre());
    let esquema: Value =
        serde_json::from_str(temas::archivos(Emulador::WindowsTerminal, modo)[0].contenido)
            .expect("el esquema de themes/ es JSON válido");

    let esquemas = match obj.get("schemes") {
        None => obj.array_value_or_set("schemes"),
        Some(p) => p
            .array_value()
            .ok_or_else(|| ilegible(conf, "`schemes` no es una lista"))?,
    };
    let nuestros: Vec<CstObject> = esquemas
        .elements()
        .into_iter()
        .filter_map(|e| e.as_object())
        .filter(|o| {
            o.get("name")
                .and_then(|p| p.value())
                .and_then(|v| v.as_string_lit())
                .and_then(|s| s.decoded_value().ok())
                .is_some_and(|n| ESQUEMAS_GALIVELOP.contains(&n.as_str()))
        })
        .collect();
    // Si ya está exactamente el del modo y ningún otro, no se toca: así repetir no cambia ni un byte.
    let ya_esta = nuestros.len() == 1 && nuestros[0].to_serde_value() == Some(esquema.clone());
    if !ya_esta {
        nuestros.into_iter().for_each(CstObject::remove);
        esquemas.append(a_entrada(&esquema));
    }

    let perfiles = objeto_o_crear(conf, &obj, "profiles")?;
    let defaults = objeto_o_crear(conf, &perfiles, "defaults")?;
    match defaults.get("colorScheme") {
        Some(p) => p.set_value(CstInputValue::String(nombre)),
        None => {
            defaults.append("colorScheme", CstInputValue::String(nombre));
        }
    }
    Ok(format!("{bom}{raiz}"))
}

fn preparar_windows(det: &Detectado, modo: Modo) -> Result<Vec<Cambio>, ErrorTema> {
    let conf = det.config.join("settings.json");
    let previo = leer(&conf)?.unwrap_or_default();
    let contenido = editar_settings(&conf, &previo, modo)?;
    Ok(vec![Cambio {
        ruta: conf,
        contenido,
    }])
}

// ---------------------------------------------------------------------------------------------------------------
// GNOME Terminal, por `dconf`

/// Perfil propio de GNOME Terminal: UUID fijo, para que aplicar otra vez lo sobrescriba y no lo duplique.
const UUID_GNOME: &str = "1f8b3f17-d316-491a-b608-1b704d73e90b";
/// Perfil de fábrica de GNOME Terminal: la lista efectiva cuando `list` no tiene valor.
const UUID_GNOME_FABRICA: &str = "b1dcc9dd-5262-4d8d-a863-c897e6d979b9";
const RAIZ_GNOME: &str = "/org/gnome/terminal/legacy/profiles:/";
const EXTRA_LISTA: &str = "dconf-list";
const EXTRA_DEFECTO: &str = "dconf-default";

fn clave_gnome(nombre: &str) -> String {
    format!("{RAIZ_GNOME}{nombre}")
}

fn perfil_gnome() -> String {
    format!("{RAIZ_GNOME}:{UUID_GNOME}/")
}

/// Lanza `dconf` y falla si no existe o sale con error.
fn dconf(ej: &dyn Ejecutor, args: &[&str], entrada: &str) -> Result<Salida, ErrorTema> {
    let orden = format!("dconf {}", args.join(" "));
    let s = ej
        .ejecutar_con_entrada("dconf", args, entrada)
        .map_err(|e| match e {
            ErrorEjecutar::NoEncontrado { programa, .. } => ErrorTema::FaltaPrograma(programa),
            ErrorEjecutar::Io(d) => ErrorTema::Orden {
                orden: orden.clone(),
                codigo: None,
                salida: d,
            },
        })?;
    if s.exito() {
        Ok(s)
    } else {
        let salida = if s.stderr.trim().is_empty() {
            s.stdout
        } else {
            s.stderr
        };
        Err(ErrorTema::Orden {
            orden,
            codigo: s.codigo,
            salida,
        })
    }
}

/// Lee una clave de dconf tal cual; cadena vacía si no tiene valor.
fn dconf_leer(ej: &dyn Ejecutor, clave: &str) -> Result<String, ErrorTema> {
    Ok(dconf(ej, &["read", clave], "")?.stdout)
}

/// Lee una lista GVariant de cadenas: `['a', 'b']`, `[]` o `@as []`. `None` si no la entiende.
fn leer_lista_gvariant(texto: &str) -> Option<Vec<String>> {
    let t = texto.trim();
    let t = t.strip_prefix("@as").map_or(t, str::trim_start);
    let mut c = t.strip_prefix('[')?.chars().peekable();
    let mut lista = Vec::new();
    loop {
        while c.next_if(|x| x.is_whitespace()).is_some() {}
        match c.next()? {
            ']' => break,
            comilla @ ('\'' | '"') => {
                let mut cadena = String::new();
                loop {
                    match c.next()? {
                        '\\' => cadena.push(c.next()?),
                        x if x == comilla => break,
                        x => cadena.push(x),
                    }
                }
                lista.push(cadena);
                while c.next_if(|x| x.is_whitespace()).is_some() {}
                match c.next()? {
                    ',' => {}
                    ']' => break,
                    _ => return None,
                }
            }
            _ => return None,
        }
    }
    // Detrás del corchete de cierre no puede haber nada más.
    c.all(|x| x.is_whitespace()).then_some(lista)
}

fn escribir_lista_gvariant(lista: &[String]) -> String {
    let elementos: Vec<String> = lista
        .iter()
        .map(|u| format!("'{}'", u.replace('\\', "\\\\").replace('\'', "\\'")))
        .collect();
    format!("[{}]", elementos.join(", "))
}

/// Lo leído de dconf y lo que se va a escribir, calculado antes de tocar nada.
struct PlanGnome {
    lista_previa: String,
    defecto_previo: String,
    lista_nueva: String,
}

fn preparar_gnome(ej: &dyn Ejecutor) -> Result<PlanGnome, ErrorTema> {
    let clave_lista = clave_gnome("list");
    let lista_previa = dconf_leer(ej, &clave_lista)?;
    let defecto_previo = dconf_leer(ej, &clave_gnome("default"))?;
    let mut lista = if lista_previa.trim().is_empty() {
        vec![UUID_GNOME_FABRICA.to_string()]
    } else {
        leer_lista_gvariant(&lista_previa).ok_or_else(|| {
            ilegible(
                Path::new(&clave_lista),
                format!(
                    "no se entiende la lista de perfiles {:?}",
                    lista_previa.trim()
                ),
            )
        })?
    };
    if !lista.iter().any(|u| u == UUID_GNOME) {
        lista.push(UUID_GNOME.to_string());
    }
    Ok(PlanGnome {
        lista_previa,
        defecto_previo,
        lista_nueva: escribir_lista_gvariant(&lista),
    })
}

fn aplicar_gnome(
    det: &Detectado,
    modo: Modo,
    rutas: &Rutas,
    ej: &dyn Ejecutor,
) -> Result<(), ErrorTema> {
    let plan = preparar_gnome(ej)?;
    let tema = temas::archivos(Emulador::GnomeTerminal, modo)[0].contenido;
    let mut copia = Copia::abrir(det, rutas)?;
    copia.guardar_extra(EXTRA_LISTA, &plan.lista_previa)?;
    copia.guardar_extra(EXTRA_DEFECTO, &plan.defecto_previo)?;

    let perfil = perfil_gnome();
    // Se limpia el perfil antes de cargar: si estaba el otro modo, no quedan claves suyas.
    dconf(ej, &["reset", "-f", &perfil], "")?;
    dconf(ej, &["load", &perfil], tema)?;
    dconf(ej, &["write", &clave_gnome("list"), &plan.lista_nueva], "")?;
    dconf(
        ej,
        &["write", &clave_gnome("default"), &format!("'{UUID_GNOME}'")],
        "",
    )?;
    Ok(())
}

/// Deja una clave como estaba: sin valor, se borra; con valor, se escribe el guardado.
fn restaurar_clave(ej: &dyn Ejecutor, clave: &str, guardado: &str) -> Result<(), ErrorTema> {
    if guardado.trim().is_empty() {
        dconf(ej, &["reset", clave], "")?;
    } else {
        dconf(ej, &["write", clave, guardado.trim()], "")?;
    }
    Ok(())
}

fn quitar_gnome(det: &Detectado, rutas: &Rutas, ej: &dyn Ejecutor) -> Result<bool, ErrorTema> {
    let copia = Copia::abrir(det, rutas)?;
    if !copia.existe() {
        return Ok(false);
    }
    dconf(ej, &["reset", "-f", &perfil_gnome()], "")?;
    for (extra, nombre) in [(EXTRA_LISTA, "list"), (EXTRA_DEFECTO, "default")] {
        if let Some(guardado) = copia.manifiesto().extras.get(extra) {
            restaurar_clave(ej, &clave_gnome(nombre), guardado)?;
        }
    }
    copia.restaurar()
}

fn escribir(c: &Cambio) -> Result<(), ErrorTema> {
    if let Some(padre) = c.ruta.parent() {
        fs::create_dir_all(padre).map_err(io(padre))?;
    }
    fs::write(&c.ruta, &c.contenido).map_err(io(&c.ruta))
}

/// Copia el Tema al Emulador y lo deja activo. Aplicarlo otra vez, con el mismo modo o con el otro, no duplica nada.
///
/// `ej` solo lo usa GNOME Terminal (`dconf`); los demás Emuladores escriben archivos.
pub fn aplicar(
    det: &Detectado,
    modo: Modo,
    rutas: &Rutas,
    ej: &dyn Ejecutor,
) -> Result<(), ErrorTema> {
    if det.emulador == Emulador::GnomeTerminal {
        return aplicar_gnome(det, modo, rutas, ej);
    }
    let cambios = preparar(det, modo)?;
    let mut copia = Copia::abrir(det, rutas)?;
    for c in &cambios {
        copia.guardar(&c.ruta)?;
    }
    cambios.iter().try_for_each(escribir)
}

/// Devuelve los archivos del Emulador a como estaban antes de la primera aplicación. `false` si no había copia.
pub fn quitar(det: &Detectado, rutas: &Rutas, ej: &dyn Ejecutor) -> Result<bool, ErrorTema> {
    if det.emulador == Emulador::GnomeTerminal {
        return quitar_gnome(det, rutas, ej);
    }
    Copia::abrir(det, rutas)?.restaurar()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::emuladores::Instalacion;
    use std::cell::RefCell;
    use std::collections::BTreeMap;
    use tempfile::TempDir;

    /// Para los Emuladores que escriben archivos: si se le llama, falla.
    struct NoLlamar;

    impl Ejecutor for NoLlamar {
        fn ejecutar_con_entrada(
            &self,
            programa: &str,
            _args: &[&str],
            _entrada: &str,
        ) -> Result<Salida, ErrorEjecutar> {
            panic!("no se debía lanzar {programa}");
        }
    }

    struct Entorno {
        _t: TempDir,
        raiz: PathBuf,
        rutas: Rutas,
    }

    fn entorno() -> Entorno {
        let t = tempfile::tempdir().unwrap();
        let raiz = t.path().to_path_buf();
        let home = raiz.join("casa");
        let rutas = Rutas {
            config: home.join(".config"),
            datos_usuario: home.join(".local/share"),
            datos: raiz.join("datos-gvterm"),
            home,
            path: Vec::new(),
            local_app_data: None,
            flatpak_sistema: raiz.join("flatpak-sistema"),
        };
        Entorno { _t: t, raiz, rutas }
    }

    fn detectado(e: &Entorno, emulador: Emulador) -> Detectado {
        Detectado {
            emulador,
            instalacion: Instalacion::Sistema,
            config: e.rutas.config.clone(),
            datos: e.rutas.datos_usuario.clone(),
        }
    }

    /// Todos los archivos bajo la raíz con su contenido.
    fn foto(raiz: &Path) -> BTreeMap<PathBuf, Vec<u8>> {
        fn rec(d: &Path, m: &mut BTreeMap<PathBuf, Vec<u8>>) {
            let Ok(it) = fs::read_dir(d) else { return };
            for x in it {
                let p = x.unwrap().path();
                if p.is_dir() {
                    rec(&p, m);
                } else {
                    m.insert(p.clone(), fs::read(&p).unwrap());
                }
            }
        }
        let mut m = BTreeMap::new();
        rec(raiz, &mut m);
        m
    }

    fn escribir_previo(ruta: &Path, texto: &str) {
        fs::create_dir_all(ruta.parent().unwrap()).unwrap();
        fs::write(ruta, texto).unwrap();
    }

    fn texto(ruta: &Path) -> String {
        fs::read_to_string(ruta).unwrap()
    }

    fn lineas_con(t: &str, aguja: &str) -> usize {
        t.lines().filter(|l| l.contains(aguja)).count()
    }

    /// Prueba común: aplicar, repetir, cambiar de modo y quitar, con y sin configuración previa.
    /// `previa` es (ruta, contenido) de la configuración; `activa` dice si el texto la deja activa en ese modo.
    fn recorrido(
        emulador: Emulador,
        previa: (&dyn Fn(&Detectado) -> PathBuf, &str),
        activa: &dyn Fn(&str, Modo) -> bool,
        tema: &dyn Fn(&Detectado, Modo) -> Vec<PathBuf>,
        conservado: &[&str],
    ) {
        for con_previa in [true, false] {
            let e = entorno();
            let det = detectado(&e, emulador);
            let conf = previa.0(&det);
            if con_previa {
                escribir_previo(&conf, previa.1);
            }
            let antes = foto(&e.raiz);

            aplicar(&det, Modo::Oscuro, &e.rutas, &NoLlamar).unwrap();
            for t in tema(&det, Modo::Oscuro) {
                assert!(t.is_file(), "falta {}", t.display());
            }
            let t1 = texto(&conf);
            assert!(activa(&t1, Modo::Oscuro), "{t1}");
            assert!(!activa(&t1, Modo::Claro), "{t1}");
            if con_previa {
                for c in conservado {
                    assert!(t1.contains(c), "se perdió {c:?} en:\n{t1}");
                }
            }

            // Mismo modo otra vez: nada cambia.
            let tras_una = foto(&e.raiz);
            aplicar(&det, Modo::Oscuro, &e.rutas, &NoLlamar).unwrap();
            assert_eq!(foto(&e.raiz), tras_una);

            // El otro modo: una sola activa, sin duplicados, y la otra configuración sigue.
            aplicar(&det, Modo::Claro, &e.rutas, &NoLlamar).unwrap();
            let t2 = texto(&conf);
            assert!(activa(&t2, Modo::Claro), "{t2}");
            assert!(!activa(&t2, Modo::Oscuro), "{t2}");
            for c in conservado.iter().filter(|_| con_previa) {
                assert!(t2.contains(c), "se perdió {c:?} en:\n{t2}");
            }
            for t in tema(&det, Modo::Claro) {
                assert!(t.is_file());
            }

            // Y de vuelta, tampoco duplica.
            aplicar(&det, Modo::Oscuro, &e.rutas, &NoLlamar).unwrap();
            assert_eq!(texto(&conf), t1);

            assert!(quitar(&det, &e.rutas, &NoLlamar).unwrap());
            assert_eq!(foto(&e.raiz), antes, "con_previa={con_previa}");
            assert!(
                !e.rutas
                    .datos
                    .join("copias")
                    .join(crate::copias::clave(&det))
                    .exists()
            );
            // Ya no hay copia.
            assert!(!quitar(&det, &e.rutas, &NoLlamar).unwrap());
        }
    }

    #[test]
    fn kitty() {
        recorrido(
            Emulador::Kitty,
            (
                &|d| d.config.join("kitty/kitty.conf"),
                "font_size 12\n# mi nota\ninclude otro.conf",
            ),
            &|t, m| lineas_con(t, &format!("include galivelop-{}.conf", m.sufijo())) == 1,
            &|d, m| {
                vec![
                    d.config
                        .join(format!("kitty/galivelop-{}.conf", m.sufijo())),
                ]
            },
            &["font_size 12\n", "# mi nota\n", "include otro.conf\n"],
        );
    }

    #[test]
    fn ghostty_con_config_sin_extension() {
        recorrido(
            Emulador::Ghostty,
            (
                &|d| d.config.join("ghostty/config"),
                "font-size = 12\ntheme = Mi Tema\n",
            ),
            &|t, m| lineas_con(t, &format!("theme = Galivelop {}", m.nombre())) == 1,
            &|d, m| {
                vec![
                    d.config
                        .join(format!("ghostty/themes/Galivelop {}", m.nombre())),
                ]
            },
            &["font-size = 12\n", "theme = Mi Tema\n"],
        );
    }

    #[test]
    fn konsole() {
        recorrido(
            Emulador::Konsole,
            (
                &|d| d.config.join("konsolerc"),
                "[General]\nX=1\n\n[Desktop Entry]\nDefaultProfile=Mio.profile\nOtra=2\n\n[Otra]\nY=2\n",
            ),
            &|t, m| {
                lineas_con(t, "DefaultProfile=") == 1
                    && lineas_con(
                        t,
                        &format!("DefaultProfile=Galivelop{}.profile", m.nombre()),
                    ) == 1
            },
            &|d, m| {
                ["colorscheme", "profile"]
                    .map(|x| d.datos.join(format!("konsole/Galivelop{}.{x}", m.nombre())))
                    .to_vec()
            },
            &["[General]\nX=1\n", "Otra=2\n", "[Otra]\nY=2\n"],
        );
    }

    #[test]
    fn konsole_crea_la_seccion_si_falta_y_la_conserva_si_no() {
        assert_eq!(
            poner_perfil("[General]\nX=1", "A.profile"),
            "[General]\nX=1\n\n[Desktop Entry]\nDefaultProfile=A.profile\n"
        );
        assert_eq!(
            poner_perfil("", "A.profile"),
            "[Desktop Entry]\nDefaultProfile=A.profile\n"
        );
        // Sección sin la clave: se añade tras su última línea, sin tocar la siguiente sección.
        assert_eq!(
            poner_perfil("[Desktop Entry]\nB=1\n\n[Otra]\nC=2\n", "A.profile"),
            "[Desktop Entry]\nB=1\nDefaultProfile=A.profile\n\n[Otra]\nC=2\n"
        );
        // Una clave igual en otra sección no se toca.
        assert_eq!(
            poner_perfil("[Otra]\nDefaultProfile=Z\n", "A.profile"),
            "[Otra]\nDefaultProfile=Z\n\n[Desktop Entry]\nDefaultProfile=A.profile\n"
        );
    }

    #[test]
    fn alacritty() {
        recorrido(
            Emulador::Alacritty,
            (
                &|d| d.config.join("alacritty/alacritty.toml"),
                "# mi config\n[window]\nopacity = 0.9 # casi\n\n[general]\nlive_config_reload = true\nimport = [\"/otra/ruta.toml\"]\n",
            ),
            &|t, m| {
                lineas_con(t, "galivelop-") == 1
                    && t.contains(&format!("galivelop-{}.toml", m.sufijo()))
            },
            &|d, m| {
                vec![
                    d.config
                        .join(format!("alacritty/galivelop-{}.toml", m.sufijo())),
                ]
            },
            &[
                "# mi config\n",
                "[window]\nopacity = 0.9 # casi\n",
                "live_config_reload = true\n",
                "/otra/ruta.toml",
            ],
        );
    }

    #[test]
    #[cfg_attr(windows, ignore = "escenario de Linux")]
    fn alacritty_crea_general_e_import_si_faltan() {
        let e = entorno();
        let det = detectado(&e, Emulador::Alacritty);
        let conf = det.config.join("alacritty/alacritty.toml");
        escribir_previo(&conf, "[general]\nlive_config_reload = true\n");
        aplicar(&det, Modo::Claro, &e.rutas, &NoLlamar).unwrap();
        let doc: DocumentMut = texto(&conf).parse().unwrap();
        assert_eq!(doc["general"]["live_config_reload"].as_bool(), Some(true));
        let lista = doc["general"]["import"].as_array().unwrap();
        assert_eq!(lista.len(), 1);
        assert_eq!(
            lista.get(0).unwrap().as_str().unwrap(),
            det.config
                .join("alacritty/galivelop-light.toml")
                .to_str()
                .unwrap()
        );
    }

    #[test]
    fn alacritty_roto_da_config_ilegible_y_no_escribe_nada() {
        let e = entorno();
        let det = detectado(&e, Emulador::Alacritty);
        let conf = det.config.join("alacritty/alacritty.toml");
        escribir_previo(&conf, "[general\nimport = [");
        let antes = foto(&e.raiz);
        let err = aplicar(&det, Modo::Oscuro, &e.rutas, &NoLlamar).unwrap_err();
        match &err {
            ErrorTema::ConfigIlegible { ruta, detalle } => {
                assert_eq!(ruta, &conf);
                assert!(!detalle.is_empty());
            }
            otro => panic!("se esperaba ConfigIlegible, salió {otro:?}"),
        }
        assert!(err.to_string().contains("No se ha cambiado nada"));
        assert_eq!(foto(&e.raiz), antes);
        assert!(!e.rutas.datos.exists(), "no debe haber carpeta de copias");
        assert!(!det.config.join("alacritty/galivelop-dark.toml").exists());
    }

    #[test]
    fn alacritty_con_import_que_no_es_lista_da_config_ilegible() {
        let e = entorno();
        let det = detectado(&e, Emulador::Alacritty);
        escribir_previo(
            &det.config.join("alacritty/alacritty.toml"),
            "[general]\nimport = \"x\"\n",
        );
        let err = aplicar(&det, Modo::Oscuro, &e.rutas, &NoLlamar).unwrap_err();
        assert!(matches!(err, ErrorTema::ConfigIlegible { .. }), "{err:?}");
        assert!(!e.rutas.datos.exists());
    }

    #[test]
    fn ghostty_prefiere_config_ghostty_si_existe() {
        let e = entorno();
        let det = detectado(&e, Emulador::Ghostty);
        let nuevo = det.config.join("ghostty/config.ghostty");
        escribir_previo(&nuevo, "font-size = 9\n");
        aplicar(&det, Modo::Claro, &e.rutas, &NoLlamar).unwrap();
        let t = texto(&nuevo);
        assert!(t.starts_with("font-size = 9\n"));
        assert!(t.ends_with("theme = Galivelop Light\n"));
        assert!(!det.config.join("ghostty/config").exists());
    }

    #[test]
    fn la_ultima_linea_theme_es_la_nuestra() {
        let e = entorno();
        let det = detectado(&e, Emulador::Ghostty);
        escribir_previo(&det.config.join("ghostty/config"), "theme = Mio\n");
        aplicar(&det, Modo::Oscuro, &e.rutas, &NoLlamar).unwrap();
        let t = texto(&det.config.join("ghostty/config"));
        assert_eq!(t, "theme = Mio\ntheme = Galivelop Dark\n");
    }

    #[test]
    fn la_copia_original_se_conserva_tras_otra_aplicacion() {
        let e = entorno();
        let det = detectado(&e, Emulador::Kitty);
        let conf = det.config.join("kitty/kitty.conf");
        escribir_previo(&conf, "original\n");
        aplicar(&det, Modo::Oscuro, &e.rutas, &NoLlamar).unwrap();
        aplicar(&det, Modo::Claro, &e.rutas, &NoLlamar).unwrap();
        let copia = Copia::abrir(&det, &e.rutas).unwrap();
        let entrada = copia
            .manifiesto()
            .archivos
            .iter()
            .find(|x| x.ruta == conf)
            .unwrap();
        assert!(entrada.existia);
        let guardada = e
            .rutas
            .datos
            .join("copias/kitty")
            .join(entrada.copia.as_ref().unwrap());
        assert_eq!(texto(&guardada), "original\n");
    }

    #[test]
    fn quitar_sin_copia_devuelve_false() {
        let e = entorno();
        let det = detectado(&e, Emulador::Kitty);
        assert!(!quitar(&det, &e.rutas, &NoLlamar).unwrap());
        assert!(foto(&e.raiz).is_empty());
    }

    #[test]
    fn copias_de_instalaciones_distintas_no_se_pisan() {
        let e = entorno();
        let sistema = detectado(&e, Emulador::Konsole);
        let mut flatpak = sistema.clone();
        flatpak.instalacion = Instalacion::Flatpak {
            id: "org.kde.konsole",
        };
        assert_eq!(crate::copias::clave(&sistema), "konsole");
        assert_eq!(
            crate::copias::clave(&flatpak),
            "konsole-flatpak-org.kde.konsole"
        );
    }

    #[test]
    fn un_manifiesto_roto_da_config_ilegible() {
        let e = entorno();
        let det = detectado(&e, Emulador::Kitty);
        escribir_previo(&e.rutas.datos.join("copias/kitty/manifiesto.json"), "{");
        let err = aplicar(&det, Modo::Oscuro, &e.rutas, &NoLlamar).unwrap_err();
        assert!(matches!(err, ErrorTema::ConfigIlegible { .. }), "{err:?}");
        assert!(!det.config.join("kitty").exists());
    }

    // --- GNOME Terminal ---

    /// Simula `dconf` en memoria: `read`, `write`, `reset`, `reset -f` y `load`.
    struct DconfFalso {
        mapa: RefCell<BTreeMap<String, String>>,
        llamadas: RefCell<Vec<String>>,
        ausente: bool,
    }

    impl DconfFalso {
        fn con(claves: &[(&str, &str)]) -> Self {
            DconfFalso {
                mapa: RefCell::new(
                    claves
                        .iter()
                        .map(|(k, v)| (k.to_string(), v.to_string()))
                        .collect(),
                ),
                llamadas: RefCell::new(Vec::new()),
                ausente: false,
            }
        }
        fn mapa(&self) -> BTreeMap<String, String> {
            self.mapa.borrow().clone()
        }
        fn valor(&self, clave: &str) -> Option<String> {
            self.mapa.borrow().get(clave).cloned()
        }
        fn llamadas(&self) -> Vec<String> {
            self.llamadas.borrow().clone()
        }
    }

    impl Ejecutor for DconfFalso {
        fn ejecutar_con_entrada(
            &self,
            programa: &str,
            args: &[&str],
            entrada: &str,
        ) -> Result<Salida, ErrorEjecutar> {
            assert_eq!(programa, "dconf");
            if self.ausente {
                return Err(ErrorEjecutar::NoEncontrado {
                    programa: programa.to_string(),
                    path: None,
                });
            }
            self.llamadas
                .borrow_mut()
                .push(format!("{programa} {}", args.join(" ")));
            let mut mapa = self.mapa.borrow_mut();
            let mut stdout = String::new();
            match args {
                ["read", k] => {
                    stdout = mapa.get(*k).map(|v| format!("{v}\n")).unwrap_or_default();
                }
                ["write", k, v] => {
                    mapa.insert(k.to_string(), v.to_string());
                }
                ["reset", "-f", p] => mapa.retain(|k, _| !k.starts_with(p)),
                ["reset", k] => {
                    mapa.remove(*k);
                }
                ["load", p] => {
                    for l in entrada.lines() {
                        if let Some((k, v)) = l.split_once('=')
                            && !l.starts_with('#')
                        {
                            mapa.insert(format!("{p}{}", k.trim()), v.to_string());
                        }
                    }
                }
                otra => panic!("orden de dconf no esperada: {otra:?}"),
            }
            Ok(Salida {
                codigo: Some(0),
                stdout,
                stderr: String::new(),
            })
        }
    }

    const LISTA: &str = "/org/gnome/terminal/legacy/profiles:/list";
    const DEFECTO: &str = "/org/gnome/terminal/legacy/profiles:/default";
    const PERFIL: &str =
        "/org/gnome/terminal/legacy/profiles:/:1f8b3f17-d316-491a-b608-1b704d73e90b/";

    fn claves_del_perfil(d: &DconfFalso) -> BTreeMap<String, String> {
        d.mapa()
            .into_iter()
            .filter(|(k, _)| k.starts_with(PERFIL))
            .collect()
    }

    fn previo_gnome() -> DconfFalso {
        DconfFalso::con(&[
            (LISTA, "['aaa', 'bbb']"),
            (DEFECTO, "'aaa'"),
            (
                "/org/gnome/terminal/legacy/profiles:/:aaa/visible-name",
                "'Mio'",
            ),
            ("/org/gnome/desktop/interface/otra", "1"),
        ])
    }

    #[test]
    fn gnome_aplicar_crea_el_perfil_y_conserva_los_que_habia() {
        let e = entorno();
        let det = detectado(&e, Emulador::GnomeTerminal);
        let d = previo_gnome();
        aplicar(&det, Modo::Oscuro, &e.rutas, &d).unwrap();
        assert_eq!(
            d.valor(LISTA).unwrap(),
            "['aaa', 'bbb', '1f8b3f17-d316-491a-b608-1b704d73e90b']"
        );
        assert_eq!(
            d.valor(DEFECTO).unwrap(),
            "'1f8b3f17-d316-491a-b608-1b704d73e90b'"
        );
        let perfil = claves_del_perfil(&d);
        assert_eq!(perfil[&format!("{PERFIL}visible-name")], "'Galivelop Dark'");
        assert_eq!(perfil[&format!("{PERFIL}background-color")], "'#0d171e'");
        // Lo ajeno sigue.
        assert!(
            d.valor("/org/gnome/terminal/legacy/profiles:/:aaa/visible-name")
                .is_some()
        );
        assert!(d.valor("/org/gnome/desktop/interface/otra").is_some());
    }

    #[test]
    fn gnome_sin_lista_conserva_el_perfil_de_fabrica() {
        let e = entorno();
        let det = detectado(&e, Emulador::GnomeTerminal);
        let d = DconfFalso::con(&[]);
        aplicar(&det, Modo::Claro, &e.rutas, &d).unwrap();
        assert_eq!(
            d.valor(LISTA).unwrap(),
            "['b1dcc9dd-5262-4d8d-a863-c897e6d979b9', '1f8b3f17-d316-491a-b608-1b704d73e90b']"
        );
    }

    #[test]
    fn gnome_aplicar_otra_vez_no_duplica_y_deja_solo_el_ultimo_modo() {
        let e = entorno();
        let det = detectado(&e, Emulador::GnomeTerminal);
        let d = previo_gnome();
        aplicar(&det, Modo::Oscuro, &e.rutas, &d).unwrap();
        let tras_una = d.mapa();
        aplicar(&det, Modo::Oscuro, &e.rutas, &d).unwrap();
        assert_eq!(d.mapa(), tras_una);

        // Una clave que solo estaba en el modo anterior no se queda.
        d.mapa
            .borrow_mut()
            .insert(format!("{PERFIL}solo-oscuro"), "1".into());
        aplicar(&det, Modo::Claro, &e.rutas, &d).unwrap();
        let perfil = claves_del_perfil(&d);
        assert_eq!(
            perfil[&format!("{PERFIL}visible-name")],
            "'Galivelop Light'"
        );
        assert!(!perfil.contains_key(&format!("{PERFIL}solo-oscuro")));
        assert_eq!(d.valor(LISTA).unwrap().matches("1f8b3f17").count(), 1);

        aplicar(&det, Modo::Oscuro, &e.rutas, &d).unwrap();
        assert_eq!(d.mapa(), tras_una);
    }

    #[test]
    fn gnome_quitar_devuelve_dconf_a_como_estaba() {
        for previo in [
            previo_gnome(),
            DconfFalso::con(&[]),
            DconfFalso::con(&[(LISTA, "@as []")]),
        ] {
            let e = entorno();
            let det = detectado(&e, Emulador::GnomeTerminal);
            let antes = previo.mapa();
            aplicar(&det, Modo::Oscuro, &e.rutas, &previo).unwrap();
            aplicar(&det, Modo::Claro, &e.rutas, &previo).unwrap();
            assert_ne!(previo.mapa(), antes);
            assert!(quitar(&det, &e.rutas, &previo).unwrap());
            assert_eq!(previo.mapa(), antes);
            assert!(!e.rutas.datos.join("copias/gnome-terminal").exists());
            assert!(!quitar(&det, &e.rutas, &previo).unwrap());
        }
    }

    #[test]
    fn gnome_con_lista_ilegible_no_escribe_nada() {
        let e = entorno();
        let det = detectado(&e, Emulador::GnomeTerminal);
        for lista in ["['aaa', ", "{'a'}", "['a' 'b']", "['a'] x", "[1]"] {
            let d = DconfFalso::con(&[(LISTA, lista)]);
            let err = aplicar(&det, Modo::Oscuro, &e.rutas, &d).unwrap_err();
            assert!(
                matches!(err, ErrorTema::ConfigIlegible { .. }),
                "{lista}: {err:?}"
            );
            assert!(err.to_string().contains("No se ha cambiado nada"));
            assert!(
                d.llamadas().iter().all(|l| l.starts_with("dconf read ")),
                "{:?}",
                d.llamadas()
            );
            assert!(!e.rutas.datos.exists());
        }
    }

    #[test]
    fn gnome_lee_las_formas_de_lista_de_gvariant() {
        assert_eq!(leer_lista_gvariant("@as []\n"), Some(vec![]));
        assert_eq!(leer_lista_gvariant("[]"), Some(vec![]));
        assert_eq!(
            leer_lista_gvariant("['a', \"b\" ,'c\\'d']\n"),
            Some(vec!["a".into(), "b".into(), "c'd".into()])
        );
        assert_eq!(leer_lista_gvariant("['a',]"), Some(vec!["a".into()]));
        assert_eq!(leer_lista_gvariant("[,]"), None);
        assert_eq!(
            escribir_lista_gvariant(&["a".into(), "b".into()]),
            "['a', 'b']"
        );
    }

    #[test]
    fn gnome_sin_dconf_da_falta_programa() {
        let e = entorno();
        let det = detectado(&e, Emulador::GnomeTerminal);
        let mut d = DconfFalso::con(&[]);
        d.ausente = true;
        let err = aplicar(&det, Modo::Oscuro, &e.rutas, &d).unwrap_err();
        assert_eq!(err, ErrorTema::FaltaPrograma("dconf".into()));
        assert!(err.to_string().contains("dconf"));
        assert!(!e.rutas.datos.exists());
    }

    #[test]
    fn gnome_una_orden_que_falla_da_orden() {
        struct Falla;
        impl Ejecutor for Falla {
            fn ejecutar_con_entrada(
                &self,
                _: &str,
                _: &[&str],
                _: &str,
            ) -> Result<Salida, ErrorEjecutar> {
                Ok(Salida {
                    codigo: Some(1),
                    stdout: String::new(),
                    stderr: "boom\n".into(),
                })
            }
        }
        let e = entorno();
        let det = detectado(&e, Emulador::GnomeTerminal);
        let err = aplicar(&det, Modo::Oscuro, &e.rutas, &Falla).unwrap_err();
        assert_eq!(
            err,
            ErrorTema::Orden {
                orden: format!("dconf read {LISTA}"),
                codigo: Some(1),
                salida: "boom\n".into()
            }
        );
        assert!(err.to_string().contains("boom"));
    }

    #[test]
    fn gnome_quitar_sin_copia_devuelve_false_sin_llamar_a_dconf() {
        let e = entorno();
        let det = detectado(&e, Emulador::GnomeTerminal);
        let d = previo_gnome();
        assert!(!quitar(&det, &e.rutas, &d).unwrap());
        assert!(d.llamadas().is_empty());
    }

    // --- Windows Terminal ---

    fn conf_wt(det: &Detectado) -> PathBuf {
        det.config.join("settings.json")
    }

    const SETTINGS_WT: &str = "\u{feff}// Ajustes de la persona\r\n{\r\n    \"defaultProfile\": \"{abc}\", // el de siempre\r\n    /* esquemas */\r\n    \"schemes\": [\r\n        { \"name\": \"Otro\", \"background\": \"#000000\" },\r\n    ],\r\n    \"profiles\": {\r\n        \"defaults\": { \"font\": { \"size\": 11 }, },\r\n        \"list\": [ { \"guid\": \"{abc}\", \"name\": \"PowerShell\" } ],\r\n    },\r\n}\r\n";

    fn valor_wt(det: &Detectado) -> Value {
        let t = texto(&conf_wt(det));
        let t = t.strip_prefix('\u{feff}').unwrap_or(&t);
        CstRootNode::parse(t, &ParseOptions::default())
            .unwrap()
            .to_serde_value()
            .unwrap()
    }

    fn nombres_de_esquemas(v: &Value) -> Vec<String> {
        v["schemes"]
            .as_array()
            .unwrap()
            .iter()
            .map(|x| x["name"].as_str().unwrap().to_string())
            .collect()
    }

    #[test]
    fn windows_terminal_conserva_comentarios_comas_bom_y_lo_ajeno() {
        let e = entorno();
        let det = detectado(&e, Emulador::WindowsTerminal);
        escribir_previo(&conf_wt(&det), SETTINGS_WT);
        aplicar(&det, Modo::Oscuro, &e.rutas, &NoLlamar).unwrap();
        let t = texto(&conf_wt(&det));
        assert!(t.starts_with('\u{feff}'), "se perdió la BOM");
        for c in [
            "// Ajustes de la persona\r\n",
            "// el de siempre\r\n",
            "/* esquemas */",
            "\"font\": { \"size\": 11 },",
            "{ \"name\": \"Otro\", \"background\": \"#000000\" },",
        ] {
            assert!(t.contains(c), "se perdió {c:?} en:\n{t:?}");
        }
        assert!(
            !t.replace("\r\n", "").contains('\n'),
            "fines de línea mezclados"
        );
        let v = valor_wt(&det);
        assert_eq!(nombres_de_esquemas(&v), ["Otro", "Galivelop Dark"]);
        assert_eq!(v["profiles"]["defaults"]["colorScheme"], "Galivelop Dark");
        assert_eq!(v["profiles"]["defaults"]["font"]["size"], 11);
        assert_eq!(v["profiles"]["list"][0]["name"], "PowerShell");
        assert_eq!(v["schemes"][1]["background"], "#0d171e");
    }

    #[test]
    fn windows_terminal_aplicar_otra_vez_no_duplica_y_cambia_de_modo() {
        for previo in [Some(SETTINGS_WT), Some("{}"), Some(""), None] {
            let e = entorno();
            let det = detectado(&e, Emulador::WindowsTerminal);
            if let Some(p) = previo {
                escribir_previo(&conf_wt(&det), p);
            }
            let antes = foto(&e.raiz);
            aplicar(&det, Modo::Oscuro, &e.rutas, &NoLlamar).unwrap();
            let t1 = texto(&conf_wt(&det));
            aplicar(&det, Modo::Oscuro, &e.rutas, &NoLlamar).unwrap();
            assert_eq!(texto(&conf_wt(&det)), t1, "{previo:?}");

            aplicar(&det, Modo::Claro, &e.rutas, &NoLlamar).unwrap();
            let v = valor_wt(&det);
            let n = nombres_de_esquemas(&v);
            assert_eq!(n.iter().filter(|x| x.starts_with("Galivelop")).count(), 1);
            assert!(n.contains(&"Galivelop Light".to_string()), "{n:?}");
            assert_eq!(v["profiles"]["defaults"]["colorScheme"], "Galivelop Light");

            aplicar(&det, Modo::Oscuro, &e.rutas, &NoLlamar).unwrap();
            assert_eq!(texto(&conf_wt(&det)), t1, "{previo:?}");

            assert!(quitar(&det, &e.rutas, &NoLlamar).unwrap());
            assert_eq!(foto(&e.raiz), antes, "{previo:?}");
            assert!(!quitar(&det, &e.rutas, &NoLlamar).unwrap());
        }
    }

    #[test]
    fn windows_terminal_quita_los_dos_esquemas_de_galivelop_y_cambia_el_color_activo() {
        let e = entorno();
        let det = detectado(&e, Emulador::WindowsTerminal);
        escribir_previo(
            &conf_wt(&det),
            r#"{"schemes":[{"name":"Galivelop Light"},{"name":"X"},{"name":"Galivelop Dark"}],"profiles":{"defaults":{"colorScheme":"X"}}}"#,
        );
        aplicar(&det, Modo::Oscuro, &e.rutas, &NoLlamar).unwrap();
        let v = valor_wt(&det);
        assert_eq!(nombres_de_esquemas(&v), ["X", "Galivelop Dark"]);
        assert_eq!(v["profiles"]["defaults"]["colorScheme"], "Galivelop Dark");
    }

    #[test]
    fn windows_terminal_ilegible_da_config_ilegible_y_no_escribe_nada() {
        let casos = [
            "{ \"schemes\": [",
            "[1, 2]",
            "{\"schemes\": {}}",
            "{\"schemes\": 3}",
            "{\"profiles\": []}",
            "{\"profiles\": 5}",
            "{\"profiles\": {\"defaults\": []}}",
            "{\"a\": 1} {\"b\": 2}",
        ];
        for caso in casos {
            let e = entorno();
            let det = detectado(&e, Emulador::WindowsTerminal);
            escribir_previo(&conf_wt(&det), caso);
            let antes = foto(&e.raiz);
            let err = aplicar(&det, Modo::Oscuro, &e.rutas, &NoLlamar).unwrap_err();
            match &err {
                ErrorTema::ConfigIlegible { ruta, detalle } => {
                    assert_eq!(ruta, &conf_wt(&det));
                    assert!(!detalle.is_empty());
                }
                otro => panic!("{caso}: se esperaba ConfigIlegible, salió {otro:?}"),
            }
            assert_eq!(foto(&e.raiz), antes, "{caso}");
            assert!(!e.rutas.datos.exists(), "{caso}");
        }
    }
}
