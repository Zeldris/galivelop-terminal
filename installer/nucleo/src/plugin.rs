//! El Mod empaquetado como Plugin: instalarlo, actualizarlo y comparar versiones con la CLI de Claude Code.
//!
//! Nunca se pasa `-y` ni `--accept-command`: aceptarían una orden declarada por el marketplace
//! sin que la vea una persona.

use crate::ejecutor::{Ejecutor, ErrorEjecutar, Salida};
use serde_json::Value;
use std::cmp::Ordering;
use std::collections::{BTreeMap, BTreeSet, HashMap, HashSet};
use std::fmt;
use std::path::{Path, PathBuf};
use std::sync::mpsc;
use std::time::{Duration, Instant};

pub const FUENTE_MARKETPLACE: &str = "Zeldris/galivelop-terminal";
pub const MARKETPLACE: &str = "gvterm";
pub const ID_PLUGIN: &str = "gvterm@gvterm";
/// El Mod puesto a mano en `~/.claude/mods/gvterm`, como lo lista `claude plugin list`.
pub const ID_INLINE: &str = "gvterm@inline";

#[derive(Clone, Debug, PartialEq, Eq)]
pub enum ErrorMod {
    /// No hay `claude` en el `PATH`; `path` es aquel en que se buscó, si se sabe.
    SinClaude {
        path: Option<String>,
    },
    Orden {
        orden: String,
        codigo: Option<i32>,
        salida: String,
    },
    Json {
        orden: String,
        detalle: String,
    },
    Io(String),
    /// Una versión que no es semver (`MAYOR.MENOR.PARCHE`, con `-prelanzamiento` y `+compilación` opcionales).
    VersionInvalida(String),
    /// El Mod está instalado pero el marketplace no publica su versión: no se puede decir si hay actualización.
    SinVersionPublicada,
    /// `claude` falló porque no encuentra `git` (H1).
    SinGit {
        orden: String,
        salida: String,
    },
    /// `claude` no acabó en su plazo y se paró (H12).
    Plazo {
        orden: String,
        segundos: u64,
    },
    /// El fallo de la carpeta de un proyecto: [`ErrorMod::Varios`] la nombra aunque no escriba su mensaje.
    EnCarpeta {
        carpeta: PathBuf,
        error: Box<ErrorMod>,
    },
    /// La carpeta de un proyecto no contestó a tiempo: no se sabe si existe y en ella no se ha hecho nada.
    SinRespuesta {
        carpeta: PathBuf,
        segundos: u64,
    },
    /// Al leer el estado, estas carpetas no contestaron y no hay otra instalación a la vista: no se sabe si el Mod
    /// está instalado.
    SinLeer {
        carpetas: Vec<PathBuf>,
        segundos: u64,
    },
    /// Varios fallos al instalar, reponer o actualizar: dos o más. Delante, el del `install` en `user` y las carpetas
    /// que no contestaron; si falla el cambio de marketplace, su error va antes que los dos.
    Varios(Vec<ErrorMod>),
}

impl ErrorMod {
    fn en_carpeta(self, carpeta: &Path) -> Self {
        ErrorMod::EnCarpeta {
            carpeta: carpeta.to_path_buf(),
            error: Box::new(self),
        }
    }

    fn carpeta(&self) -> Option<&Path> {
        match self {
            ErrorMod::EnCarpeta { carpeta, .. } | ErrorMod::SinRespuesta { carpeta, .. } => {
                Some(carpeta)
            }
            _ => None,
        }
    }

    /// El mensaje, con las frases que pone la interfaz; `Display` es este en español. El resto de errores no cambia.
    pub fn mensaje(&self, frase: &dyn Fn(Frase) -> String) -> String {
        match self {
            ErrorMod::SinRespuesta { carpeta, segundos } => frase(Frase::SinRespuesta {
                carpeta,
                segundos: *segundos,
            }),
            ErrorMod::SinLeer { carpetas, segundos } => frase(Frase::SinLeer {
                carpetas,
                segundos: *segundos,
            }),
            ErrorMod::EnCarpeta { carpeta, error } => {
                let mensaje = error.mensaje(frase);
                let carpeta = carpeta.display().to_string();
                if nombra(&mensaje, &carpeta) {
                    mensaje
                } else {
                    format!("{mensaje} ({carpeta})")
                }
            }
            ErrorMod::Varios(fallos) => {
                let lineas: Vec<String> = fallos
                    .iter()
                    .take(FALLOS_VISIBLES)
                    .map(|f| f.mensaje(frase))
                    .collect();
                let mut texto = lineas.join("\n");
                let resto = fallos.len().saturating_sub(FALLOS_VISIBLES);
                if resto > 0 {
                    // Sin palabras: vale en cualquier idioma.
                    texto.push_str(&format!("\n(+{resto})"));
                    // Las carpetas que solo salen en los fallos sin escribir, una por línea.
                    let (visibles, ocultos) = fallos.split_at(FALLOS_VISIBLES);
                    let mut dichas: HashSet<&Path> =
                        visibles.iter().filter_map(ErrorMod::carpeta).collect();
                    let carpetas: Vec<String> = ocultos
                        .iter()
                        .filter_map(ErrorMod::carpeta)
                        .filter(|c| dichas.insert(c))
                        .map(|c| c.display().to_string())
                        .collect();
                    if !carpetas.is_empty() {
                        texto.push_str(&format!(":\n{}", carpetas.join("\n")));
                    }
                }
                texto
            }
            otro => otro.to_string(),
        }
    }
}

/// Lo que la interfaz dice en su idioma dentro del mensaje de un error ([`ErrorMod::mensaje`]).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Frase<'a> {
    /// [`ErrorMod::SinRespuesta`]: al instalar o actualizar.
    SinRespuesta { carpeta: &'a Path, segundos: u64 },
    /// [`ErrorMod::SinLeer`]: al leer el estado.
    SinLeer {
        carpetas: &'a [PathBuf],
        segundos: u64,
    },
}

/// Las frases en español, las de `Display`.
fn frase_es(frase: Frase) -> String {
    match frase {
        Frase::SinRespuesta { carpeta, segundos } => format!(
            "error de entrada y salida: {}: la carpeta no contestó en {segundos} s; el Mod no se ha repuesto ni actualizado en ella",
            carpeta.display()
        ),
        Frase::SinLeer { carpetas, segundos } => {
            let carpetas: Vec<String> = carpetas.iter().map(|c| c.display().to_string()).collect();
            format!(
                "estas carpetas no contestaron en {segundos} s:\n{}",
                carpetas.join("\n")
            )
        }
    }
}

/// Si `mensaje` nombra `carpeta` como ruta completa: ni como comienzo de otra, ni como parte, ni dentro de un `PATH`.
fn nombra(mensaje: &str, carpeta: &str) -> bool {
    // `:`, `;` (en Windows separa las entradas del `PATH`) y `.` cierran la ruta solo si detrás no sigue nada pegado.
    let suelto = |c: Option<char>| c.is_none_or(char::is_whitespace);
    // El `PATH` de «falta Claude Code» o «no encuentra git» (hasta el fin de su línea) no nombra la carpeta: es una
    // lista de rutas, y su última entrada acaba en `)` o en el fin de la línea.
    let mut sin_path = String::with_capacity(mensaje.len());
    for linea in mensaje.split_inclusive('\n') {
        match linea.find("PATH: ") {
            Some(en) => {
                sin_path.push_str(&linea[..en]);
                if linea.ends_with('\n') {
                    sin_path.push('\n');
                }
            }
            None => sin_path.push_str(linea),
        }
    }
    let mensaje = sin_path.as_str();
    mensaje.match_indices(carpeta).any(|(en, _)| {
        let antes = mensaje[..en].chars().next_back();
        let mut detras = mensaje[en + carpeta.len()..].chars();
        antes.is_none_or(|c| c.is_whitespace() || "(['\"`".contains(c))
            && match detras.next() {
                None | Some(')' | ']' | '\'' | '"' | '`' | ',' | '\n') => true,
                Some(':' | '.' | ';') => suelto(detras.next()),
                Some(_) => false,
            }
    })
}

/// Cómo acabó instalar o actualizar.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Cambio<E = ErrorMod> {
    /// Carpetas de proyecto con el Mod que ya no existen (borradas o sin montar): se saltan, acabe bien o mal.
    pub omitidas: Vec<PathBuf>,
    pub resultado: Result<(), E>,
}

/// Plazo de las órdenes `claude` que solo leen.
pub const PLAZO_LECTURA: Duration = Duration::from_secs(60);
/// Plazo de las que instalan, actualizan o añaden el marketplace: clonan con `git`.
pub const PLAZO_CAMBIO: Duration = Duration::from_secs(300);

/// Plazo para mirar en disco las carpetas de los proyectos.
const PLAZO_CARPETAS: Duration = Duration::from_secs(5);
/// Los fallos de [`ErrorMod::Varios`] que se escriben; del resto, cuántos son y sus carpetas.
const FALLOS_VISIBLES: usize = 3;

/// Lo que cabe del detalle de una orden fallida: la salida de `claude` puede traer líneas enteras de `git` (H1).
const DETALLE_LINEAS: usize = 3;
const DETALLE_CARACTERES: usize = 240;

/// Las primeras líneas no vacías de `salida`, unidas y recortadas con `…` si sobra algo.
fn recortar(salida: &str) -> String {
    let lineas: Vec<&str> = salida
        .lines()
        .map(str::trim)
        .filter(|l| !l.is_empty())
        .collect();
    let mut texto = lineas
        .iter()
        .take(DETALLE_LINEAS)
        .copied()
        .collect::<Vec<_>>()
        .join(" / ");
    let mut cortado = lineas.len() > DETALLE_LINEAS;
    if texto.chars().count() > DETALLE_CARACTERES {
        texto = texto.chars().take(DETALLE_CARACTERES).collect();
        cortado = true;
    }
    if cortado {
        texto.push('…');
    }
    texto
}

/// Si la salida de `claude` dice que no encuentra `git`: lo da Node (`spawn git ENOENT`) o el shell.
fn falta_git(salida: &str) -> bool {
    let s = salida.to_lowercase();
    [
        "spawn git enoent",
        "git: not found",
        "git: command not found",
        "git: orden no encontrada",
        "git: no se encontró la orden",
        "'git' is not recognized",
        "\"git\" no se reconoce",
        "'git' no se reconoce",
    ]
    .iter()
    .any(|m| s.contains(m))
}

impl fmt::Display for ErrorMod {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            ErrorMod::SinClaude { path } => {
                write!(f, "falta Claude Code: instálalo antes de instalar el Mod")?;
                if let Some(path) = path {
                    write!(f, " (busqué en PATH: {path})")?;
                }
                Ok(())
            }
            ErrorMod::Orden {
                orden,
                codigo,
                salida,
            } => {
                let c = codigo.map_or("sin código".to_string(), |c| c.to_string());
                write!(f, "la orden `{orden}` falló ({c}): {}", recortar(salida))
            }
            ErrorMod::SinGit { orden, salida } => {
                write!(
                    f,
                    "`{orden}` no encuentra git en el PATH: {}",
                    recortar(salida)
                )
            }
            ErrorMod::Plazo { orden, segundos } => {
                write!(f, "`{orden}` no acabó en {segundos} s y se paró")
            }
            ErrorMod::Json { orden, detalle } => {
                write!(f, "`{orden}` no da un JSON válido: {detalle}")
            }
            ErrorMod::Io(d) => write!(f, "error de entrada y salida: {d}"),
            ErrorMod::VersionInvalida(v) => write!(f, "la versión «{v}» no es una versión semver"),
            ErrorMod::SinVersionPublicada => {
                write!(f, "el marketplace no publica la versión del Mod")
            }
            ErrorMod::EnCarpeta { .. }
            | ErrorMod::SinRespuesta { .. }
            | ErrorMod::SinLeer { .. }
            | ErrorMod::Varios(_) => f.write_str(&self.mensaje(&frase_es)),
        }
    }
}

impl std::error::Error for ErrorMod {}

fn texto_orden(args: &[&str]) -> String {
    format!("claude {}", args.join(" "))
}

/// Lanza `claude` con `args` y lo para si pasa de `plazo`: una orden colgada no deja el bloque esperando para
/// siempre (H12).
fn claude(ej: &dyn Ejecutor, args: &[&str], plazo: Duration) -> Result<Salida, ErrorMod> {
    claude_en(ej, None, args, plazo)
}

/// Como [`claude`], desde `carpeta` si se da: `--scope project` y `local` actúan sobre la carpeta de trabajo.
fn claude_en(
    ej: &dyn Ejecutor,
    carpeta: Option<&Path>,
    args: &[&str],
    plazo: Duration,
) -> Result<Salida, ErrorMod> {
    // La orden de un error lleva la carpeta: sin ella no se puede repetir a mano.
    let orden = || match carpeta {
        Some(c) => format!("{} (en {})", texto_orden(args), c.display()),
        None => texto_orden(args),
    };
    let s = match carpeta {
        Some(c) => ej.ejecutar_en(c, "claude", args, plazo),
        None => ej.ejecutar_con_plazo("claude", args, plazo),
    };
    let s = s
        .map_err(|e| match e {
            ErrorEjecutar::NoEncontrado { path, .. } => ErrorMod::SinClaude { path },
            // Lo que no arranca en una carpeta (un archivo, sin permiso) la nombra.
            ErrorEjecutar::Io(d) if carpeta.is_some() => ErrorMod::Io(format!("{}: {d}", orden())),
            ErrorEjecutar::Io(d) => ErrorMod::Io(d),
        })?
        .ok_or_else(|| ErrorMod::Plazo {
            orden: orden(),
            segundos: plazo.as_secs(),
        })?;
    if s.exito() {
        Ok(s)
    } else {
        // Node da `spawn git ENOENT` también si falta la carpeta del clon: solo es falta de git si no arranca.
        let git_falta = (falta_git(&s.stdout) || falta_git(&s.stderr))
            && matches!(
                ej.ejecutar("git", &["--version"]),
                Err(ErrorEjecutar::NoEncontrado { .. })
            );
        let salida = if s.stderr.trim().is_empty() {
            s.stdout
        } else {
            s.stderr
        };
        if git_falta {
            return Err(ErrorMod::SinGit {
                orden: orden(),
                salida,
            });
        }
        Err(ErrorMod::Orden {
            orden: orden(),
            codigo: s.codigo,
            salida,
        })
    }
}

fn claude_json(ej: &dyn Ejecutor, args: &[&str]) -> Result<Value, ErrorMod> {
    let s = claude(ej, args, PLAZO_LECTURA)?;
    serde_json::from_str(&s.stdout).map_err(|e| ErrorMod::Json {
        orden: texto_orden(args),
        detalle: e.to_string(),
    })
}

fn cadena(v: &Value, campo: &str) -> Option<String> {
    v.get(campo)?.as_str().map(str::to_string)
}

/// El Mod según `claude plugin list`: la versión instalada desde el marketplace y si hay una copia puesta a mano.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct ModInstalado {
    /// La versión más antigua de `gvterm@gvterm` entre las instalaciones que se pueden reponer; si no hay ninguna de
    /// ellas, la de las de `managed`.
    pub version: Option<String>,
    /// Si está `gvterm@inline`: el Mod copiado a mano en `~/.claude/mods/gvterm`.
    pub inline: bool,
    /// Carpetas de proyecto con el Mod que no contestaron a tiempo: su versión no se sabe.
    pub sin_respuesta: Vec<PathBuf>,
}

impl ModInstalado {
    /// Sin ninguna instalación a la vista y con carpetas que no contestaron no se sabe si el Mod está instalado:
    /// es [`ErrorMod::SinLeer`], no «sin instalar».
    pub fn conocido(self) -> Result<Self, ErrorMod> {
        if self.version.is_none() && !self.inline && !self.sin_respuesta.is_empty() {
            return Err(ErrorMod::SinLeer {
                carpetas: self.sin_respuesta,
                segundos: PLAZO_CARPETAS.as_secs(),
            });
        }
        Ok(self)
    }
}

/// Lee `claude plugin list --json`: el Mod del marketplace y si hay copia puesta a mano.
pub fn mod_instalado(ej: &dyn Ejecutor) -> Result<ModInstalado, ErrorMod> {
    let args = ["plugin", "list", "--json"];
    let v = claude_json(ej, &args)?;
    let entradas: Vec<&Value> = v.as_array().into_iter().flatten().collect();
    let id = |e: &Value| cadena(e, "id");
    let (version, sin_respuesta) = version_del_mod_mirando(
        "version_del_mod",
        &entradas,
        PLAZO_CARPETAS,
        ej.comprobador_de_carpetas(),
    );
    Ok(ModInstalado {
        version,
        inline: entradas.iter().any(|e| {
            id(e).as_deref() == Some(ID_INLINE)
                && e.get("enabled").and_then(Value::as_bool) != Some(false)
        }),
        sin_respuesta,
    })
}

/// La versión y las carpetas que no contestaron en `plazo`. La de una carpeta que ya no existe o que no se puede leer
/// no cuenta: no se puede actualizar y «Actualizar» saldría para siempre; la de una que no contesta tampoco, pero se
/// dice. Una que no es semver no tapa a las demás; si ninguna lo es, se da la primera para que salga el error.
fn version_del_mod_mirando(
    quien: &str,
    entradas: &[&Value],
    plazo: Duration,
    es_carpeta: impl Fn(&Path) -> bool + Clone + Send + 'static,
) -> (Option<String>, Vec<PathBuf>) {
    let del_mod: Vec<&Value> = entradas
        .iter()
        .copied()
        .filter(|e| cadena(e, "id").as_deref() == Some(ID_PLUGIN))
        .collect();
    let rutas: BTreeSet<PathBuf> = del_mod
        .iter()
        .filter_map(|e| carpeta_de(e))
        .map(|(carpeta, _)| carpeta)
        .collect();
    // La que no contesta a tiempo no sale en el mapa; la que no existe sale con `false`.
    let vistas = mirar_a_tiempo(quien, rutas.clone(), plazo, move |r| es_carpeta(r));
    let sin_respuesta = rutas
        .into_iter()
        .filter(|r| !vistas.contains_key(r))
        .collect();
    let destinos: Vec<(&Value, Destino)> = del_mod
        .into_iter()
        .map(|e| (e, destino(e, |c| vistas.get(c) == Some(&true))))
        .collect();
    let hay_reponibles = destinos
        .iter()
        .any(|(_, d)| matches!(d, Destino::Reponible(..)));
    let versiones: Vec<String> = destinos
        .iter()
        .filter(|(_, d)| match d {
            Destino::Reponible(..) => true,
            Destino::Ajena => !hay_reponibles,
            Destino::SinCarpeta(_) => false,
        })
        .filter_map(|(e, _)| cadena(e, "version"))
        .collect();
    let version = versiones
        .iter()
        .filter(|v| parsear_semver(v).is_some())
        .min_by(|a, b| comparar_versiones(a, b).unwrap_or(Ordering::Equal))
        .or_else(|| versiones.first())
        .cloned();
    (version, sin_respuesta)
}

/// Las miradas en curso (de qué y a qué): su número y cuándo empezó, para no lanzar otra sobre lo que sigue sin contestar.
static EN_CURSO: std::sync::Mutex<BTreeMap<String, (u64, Instant)>> =
    std::sync::Mutex::new(BTreeMap::new());
static NUMERO: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(0);

/// Una mirada en curso: al soltarla (acabe el hilo o se pierda) deja de estarlo, pero solo si la entrada sigue siendo
/// la suya (un hilo viejo no borra la de uno nuevo).
struct Pendiente(String, Option<u64>);

impl Pendiente {
    /// `None` si la mirada anterior lleva más de `plazo` colgada; si la anterior sigue dentro de su ventana (otro
    /// llamador leyendo a la vez), se lanza igualmente y la entrada se queda con la más antigua.
    fn tomar(clave: String, plazo: Duration) -> Option<Self> {
        let mut en_curso = EN_CURSO.lock().unwrap_or_else(|e| e.into_inner());
        match en_curso.get(&clave) {
            Some((_, desde)) if desde.elapsed() >= plazo => None,
            Some(_) => Some(Pendiente(clave, None)),
            None => {
                let id = NUMERO.fetch_add(1, std::sync::atomic::Ordering::SeqCst);
                en_curso.insert(clave.clone(), (id, Instant::now()));
                Some(Pendiente(clave, Some(id)))
            }
        }
    }
}

impl Drop for Pendiente {
    fn drop(&mut self) {
        let Some(id) = self.1 else { return };
        let mut en_curso = EN_CURSO.lock().unwrap_or_else(|e| e.into_inner());
        if en_curso.get(&self.0).is_some_and(|(otro, _)| *otro == id) {
            en_curso.remove(&self.0);
        }
    }
}

/// `mirar` sobre todas las `claves` a la vez, esperando como mucho `plazo` por el conjunto: el disco de una carpeta de
/// red sin servidor no tiene plazo. `quien` nombra la lectura y entra en la clave, porque lo que captura `mirar` no
/// entra: con ella se evita lanzar otro hilo sobre lo que ya cuelga. La que no contesta no sale en el resultado y su hilo se deja atrás.
fn mirar_a_tiempo<K, T>(
    quien: &str,
    claves: BTreeSet<K>,
    plazo: Duration,
    mirar: impl Fn(&K) -> T + Clone + Send + 'static,
) -> HashMap<K, T>
where
    K: Ord + std::hash::Hash + std::fmt::Debug + Send + 'static,
    T: Send + 'static,
{
    let (envia, recibe) = mpsc::channel();
    for clave in claves {
        // Si el hilo de una lectura anterior lleva más de `plazo` colgado en esta clave, no se lanza otro: cada
        // «Reintentar» dejaría uno más hasta que el disco responda. Sin respuesta, como entonces.
        let Some(pendiente) = Pendiente::tomar(format!("{quien}|{clave:?}"), plazo) else {
            continue;
        };
        let (envia, mirar) = (envia.clone(), mirar.clone());
        std::thread::spawn(move || {
            let _pendiente = pendiente;
            let visto = mirar(&clave);
            // Pasado el plazo ya no escucha nadie.
            let _ = envia.send((clave, visto));
        });
    }
    drop(envia);
    let limite = Instant::now() + plazo;
    std::iter::from_fn(|| {
        recibe
            .recv_timeout(limite.saturating_duration_since(Instant::now()))
            .ok()
    })
    .collect()
}

/// Versión del Mod instalado desde el marketplace; la copia puesta a mano (`gvterm@inline`) no cuenta aquí.
pub fn version_instalada(ej: &dyn Ejecutor) -> Result<Option<String>, ErrorMod> {
    Ok(mod_instalado(ej)?.conocido()?.version)
}

/// La entrada del marketplace `gvterm` en `claude plugin marketplace list --json`, si está añadido.
fn entrada_marketplace(ej: &dyn Ejecutor) -> Result<Option<Value>, ErrorMod> {
    let v = claude_json(ej, &["plugin", "marketplace", "list", "--json"])?;
    Ok(v.as_array()
        .into_iter()
        .flatten()
        .find(|e| cadena(e, "name").as_deref() == Some(MARKETPLACE))
        .cloned())
}

/// El repositorio de siempre escrito como URL de git: `https://github.com/Zeldris/galivelop-terminal[.git]`.
fn es_url_del_repositorio(url: &str) -> bool {
    let url = url.trim_end_matches('/');
    let url = url.strip_suffix(".git").unwrap_or(url);
    url.eq_ignore_ascii_case(&format!("https://github.com/{FUENTE_MARKETPLACE}"))
}

/// Si la entrada del marketplace viene de otra fuente que el repositorio de GitHub de siempre (una carpeta, un clon
/// viejo, otro repositorio): publica otras versiones y el Instalador diría «al día» con la 0.3.0. Una entrada sin
/// `source`, o con una que no se conoce, no se toca: no se sabe que sea ajena.
fn es_ajeno(entrada: &Value) -> bool {
    let Some(fuente) = cadena(entrada, "source") else {
        return false;
    };
    match fuente.as_str() {
        "github" => {
            !cadena(entrada, "repo").is_some_and(|r| r.eq_ignore_ascii_case(FUENTE_MARKETPLACE))
        }
        "git" | "url" => !cadena(entrada, "url").is_some_and(|u| es_url_del_repositorio(&u)),
        "directory" | "file" => true,
        _ => false,
    }
}

/// Lo que hay que pasar a `marketplace add` para volver a poner la fuente de una entrada.
fn fuente_de(entrada: &Value) -> Option<String> {
    ["repo", "url", "path"]
        .iter()
        .find_map(|c| cadena(entrada, c))
}

/// Si hay un marketplace `gvterm` de otra fuente. Solo lee.
pub fn marketplace_ajeno(ej: &dyn Ejecutor) -> Result<bool, ErrorMod> {
    Ok(entrada_marketplace(ej)?.is_some_and(|e| es_ajeno(&e)))
}

/// La ruta del marketplace `gvterm` si es de una carpeta o un archivo de este equipo (`directory`, `file`): instalar o
/// actualizar lo sustituye, y la interfaz lo avisa antes. Solo lee.
pub fn marketplace_local(ej: &dyn Ejecutor) -> Result<Option<String>, ErrorMod> {
    Ok(entrada_marketplace(ej)?
        .filter(|e| matches!(cadena(e, "source").as_deref(), Some("directory" | "file")))
        .and_then(|e| fuente_de(&e)))
}

/// Carpeta local del marketplace `gvterm`, si está añadido.
pub fn marketplace_anadido(ej: &dyn Ejecutor) -> Result<Option<PathBuf>, ErrorMod> {
    Ok(entrada_marketplace(ej)?
        .and_then(|e| cadena(&e, "installLocation"))
        .map(PathBuf::from))
}

/// Añade el marketplace de GitHub solo si falta. No toca uno que ya esté, venga de donde venga: esto lo llama también
/// la lectura del estado, que no cambia nada (instalar y actualizar sí lo sustituyen).
pub fn asegurar_marketplace(ej: &dyn Ejecutor) -> Result<(), ErrorMod> {
    if entrada_marketplace(ej)?.is_none() {
        claude(
            ej,
            &["plugin", "marketplace", "add", FUENTE_MARKETPLACE],
            PLAZO_CAMBIO,
        )?;
    }
    Ok(())
}

/// Cambia el marketplace `gvterm` de otra fuente por el de GitHub y devuelve si se reinstaló en el ámbito `user`.
/// Quitarlo desinstala el Mod en todos sus ámbitos, así que cada instalación (`user`, y `project` o `local` de cada
/// carpeta) se repone en el suyo, desactivada si lo estaba. La de una carpeta que ya no existe no se repone, se apunta
/// en `omitidas` y no impide reponer las demás. Si alguna no contesta a tiempo no se cambia nada (quitar el
/// marketplace quitaría también su Mod, que no se podría reponer) y se devuelven sus errores. Con el marketplace ya cambiado, los fallos al reponer van junto al resultado y no cortan (quien
/// instala todavía tiene que poner el de `user`), y el de `user` va aparte, en `de_usuario`: quien llama lo pone el
/// primero. Si no se puede quitar o añadir, se intenta dejar lo que había (la fuente original y el Mod) y se devuelven
/// todos los errores: el del cambio, el de `user` y el resto.
fn sustituir(
    ej: &dyn Ejecutor,
    entrada: &Value,
    omitidas: &mut Vec<PathBuf>,
    sin_respuesta: &mut Vec<ErrorMod>,
    de_usuario: &mut Option<ErrorMod>,
) -> Result<(bool, Vec<ErrorMod>), ErrorMod> {
    let puestos = instalaciones_del_mod(ej, omitidas, sin_respuesta)?;
    // Quitar el marketplace desinstalaría también el Mod de una carpeta que no contesta, y no se podría reponer: no se
    // quita. Se devuelve su error y, al volver a intentarlo, ya contestará.
    if !sin_respuesta.is_empty() {
        let fallos = std::mem::take(sin_respuesta);
        return Err(juntar(fallos).expect_err("al menos una carpeta"));
    }
    let cambiar = || -> Result<(), ErrorMod> {
        claude(
            ej,
            &["plugin", "marketplace", "remove", MARKETPLACE],
            PLAZO_CAMBIO,
        )?;
        claude(
            ej,
            &["plugin", "marketplace", "add", FUENTE_MARKETPLACE],
            PLAZO_CAMBIO,
        )?;
        Ok(())
    };
    if let Err(e) = cambiar() {
        // Mejor esfuerzo: se vuelve a poner la fuente de antes y el Mod.
        let mut suyo = None;
        let mut otros = Vec::new();
        // Sin poder mirarlo se repone igual, y su error se enseña con los demás.
        let anadido = marketplace_anadido(ej).unwrap_or_else(|otro| {
            otros.push(otro);
            None
        });
        if anadido.is_none()
            && let Some(fuente) = fuente_de(entrada)
        {
            match claude(ej, &["plugin", "marketplace", "add", &fuente], PLAZO_CAMBIO) {
                Ok(_) => otros.extend(reponer(ej, &puestos, &mut suyo)),
                Err(otro) => otros.push(otro),
            }
        }
        let fallos = std::iter::once(e).chain(suyo).chain(otros).collect();
        return Err(juntar(fallos).expect_err("al menos el de cambiar"));
    }
    let en_usuario = puestos.iter().any(|p| p.carpeta.is_none());
    let fallos = reponer(ej, &puestos, de_usuario);
    Ok((en_usuario, fallos))
}

/// Ningún fallo, el único, o [`ErrorMod::Varios`].
fn juntar(mut fallos: Vec<ErrorMod>) -> Result<(), ErrorMod> {
    match fallos.len() {
        0 => Ok(()),
        1 => Err(fallos.remove(0)),
        _ => Err(ErrorMod::Varios(fallos)),
    }
}

/// `resultado` con los fallos de `delante` por delante.
fn anteponer(mut delante: Vec<ErrorMod>, resultado: Result<(), ErrorMod>) -> Result<(), ErrorMod> {
    match resultado {
        Ok(()) => {}
        Err(ErrorMod::Varios(fallos)) => delante.extend(fallos),
        Err(e) => delante.push(e),
    }
    juntar(delante)
}

/// Una instalación del Mod del marketplace.
struct Instalacion {
    ambito: &'static str,
    /// La carpeta del proyecto, en `project` y `local`.
    carpeta: Option<PathBuf>,
    activo: bool,
}

/// Qué se puede hacer con una entrada `gvterm@gvterm` de `plugin list`.
enum Destino {
    /// `user`, o `project` y `local` con carpeta.
    Reponible(&'static str, Option<PathBuf>),
    /// De `project` o `local` sin carpeta desde la que ponerla; con la ruta, si la entrada la dice.
    SinCarpeta(Option<PathBuf>),
    /// De `managed` u otro ámbito: no es nuestra.
    Ajena,
}

fn destino(e: &Value, hay_carpeta: impl FnOnce(&Path) -> bool) -> Destino {
    let ambito = match cadena(e, "scope").as_deref() {
        None | Some("user") => return Destino::Reponible("user", None),
        Some("project") => "project",
        Some("local") => "local",
        Some(_) => return Destino::Ajena,
    };
    match cadena(e, "projectPath").map(PathBuf::from) {
        Some(c) if hay_carpeta(&c) => Destino::Reponible(ambito, Some(c)),
        otra => Destino::SinCarpeta(otra),
    }
}

/// La carpeta y el ámbito de una entrada de `project` o `local` que dice su ruta.
fn carpeta_de(e: &Value) -> Option<(PathBuf, &'static str)> {
    let ambito = match cadena(e, "scope")?.as_str() {
        "project" => "project",
        "local" => "local",
        _ => return None,
    };
    Some((PathBuf::from(cadena(e, "projectPath")?), ambito))
}

/// Las instalaciones que se pueden reponer. Las carpetas que ya no existen se apuntan, una vez, en `omitidas`; por
/// las que no contestan en [`PLAZO_CARPETAS`] se apunta un error en `sin_respuesta`: no se sabe si existen.
fn instalaciones_del_mod(
    ej: &dyn Ejecutor,
    omitidas: &mut Vec<PathBuf>,
    sin_respuesta: &mut Vec<ErrorMod>,
) -> Result<Vec<Instalacion>, ErrorMod> {
    let v = claude_json(ej, &["plugin", "list", "--json"])?;
    let entradas: Vec<&Value> = v
        .as_array()
        .into_iter()
        .flatten()
        .filter(|e| cadena(e, "id").as_deref() == Some(ID_PLUGIN))
        .collect();
    // Todo lo que toca el disco de la carpeta va aquí dentro. `None`: no existe; si no, si el Mod está activo.
    let claves = entradas.iter().filter_map(|e| carpeta_de(e)).collect();
    let vistas = mirar_a_tiempo("puestos", claves, PLAZO_CARPETAS, |(c, ambito)| {
        // Solo se omite la que no existe. En la que está y no sirve (sin permiso, un archivo) la orden falla y se ve.
        c.try_exists()
            .unwrap_or(true)
            .then(|| !desactivado_en(c, ambito))
    });
    let mut calladas = BTreeSet::new();
    let mut puestos = Vec::new();
    for e in entradas {
        let clave = carpeta_de(e);
        let visto = match &clave {
            Some(clave) => match vistas.get(clave) {
                Some(visto) => *visto,
                None => {
                    if calladas.insert(clave.0.clone()) {
                        sin_respuesta.push(ErrorMod::SinRespuesta {
                            carpeta: clave.0.clone(),
                            segundos: PLAZO_CARPETAS.as_secs(),
                        });
                    }
                    continue;
                }
            },
            None => None,
        };
        match destino(e, |_| visto.is_some()) {
            Destino::Reponible(ambito, carpeta) => {
                let activo = match &carpeta {
                    Some(_) => visto == Some(true),
                    None => e.get("enabled").and_then(Value::as_bool) != Some(false),
                };
                puestos.push(Instalacion {
                    ambito,
                    carpeta,
                    activo,
                });
            }
            Destino::SinCarpeta(Some(c)) if !omitidas.contains(&c) => omitidas.push(c),
            Destino::SinCarpeta(_) | Destino::Ajena => {}
        }
    }
    Ok(puestos)
}

/// Si los ajustes de ese ámbito en `carpeta` desactivan el Mod. El `enabled` de `plugin list` no sirve: es el que
/// resulta en la carpeta, y con `project` activo y `local` desactivado acabaría cambiando el archivo compartido.
fn desactivado_en(carpeta: &Path, ambito: &str) -> bool {
    let activo = |carpeta: &Path, archivo: &str| {
        let texto = std::fs::read_to_string(carpeta.join(".claude").join(archivo)).ok()?;
        let v: Value = serde_json::from_str(&texto).ok()?;
        v.get("enabledPlugins")?.get(ID_PLUGIN)?.as_bool()
    };
    let valor = if ambito == "local" {
        // `claude` guarda `local` en la raíz del repositorio de git, aunque se instale desde una subcarpeta.
        raiz_git(carpeta)
            .and_then(|r| activo(&r, "settings.local.json"))
            .or_else(|| activo(carpeta, "settings.local.json"))
    } else {
        activo(carpeta, "settings.json")
    };
    valor == Some(false)
}

/// La raíz del repositorio de git que contiene `carpeta`; la de un worktree es la del repositorio principal.
fn raiz_git(carpeta: &Path) -> Option<PathBuf> {
    let raiz = carpeta.ancestors().find(|d| d.join(".git").exists())?;
    let principal = std::fs::read_to_string(raiz.join(".git"))
        .ok()
        .and_then(|t| {
            let gitdir = raiz.join(t.strip_prefix("gitdir:")?.trim());
            let worktrees = gitdir.parent()?;
            let git = worktrees.parent()?;
            (worktrees.ends_with("worktrees") && git.ends_with(".git"))
                .then(|| git.parent().map(Path::to_path_buf))?
        });
    Some(principal.unwrap_or_else(|| raiz.to_path_buf()))
}

/// Vuelve a instalar cada una en su ámbito y la desactiva si lo estaba. Un fallo no detiene a las demás; el de la de
/// `user` queda en `de_usuario` y el resto se devuelve.
fn reponer(
    ej: &dyn Ejecutor,
    puestos: &[Instalacion],
    de_usuario: &mut Option<ErrorMod>,
) -> Vec<ErrorMod> {
    let mut fallos = Vec::new();
    for p in puestos {
        let carpeta = p.carpeta.as_deref();
        let mut instalar = vec!["plugin", "install", ID_PLUGIN];
        if carpeta.is_some() {
            instalar.extend(["--scope", p.ambito]);
        }
        let mut r = claude_en(ej, carpeta, &instalar, PLAZO_CAMBIO);
        if r.is_ok() && !p.activo {
            let desactivar = ["plugin", "disable", ID_PLUGIN, "--scope", p.ambito];
            r = claude_en(ej, carpeta, &desactivar, PLAZO_CAMBIO);
        }
        match (r, carpeta) {
            (Ok(_), _) => {}
            (Err(e), Some(c)) => fallos.push(e.en_carpeta(c)),
            (Err(e), None) if de_usuario.is_none() => *de_usuario = Some(e),
            (Err(e), None) => fallos.push(e),
        }
    }
    fallos
}

/// La versión del `plugin.json` de `fuente`; `None` solo si no la dice. Uno ilegible o roto es un error con su ruta.
fn version_de_plugin_json(carpeta: &Path, fuente: &str) -> Result<Option<String>, ErrorMod> {
    let ruta = carpeta
        .join(fuente)
        .join(".claude-plugin")
        .join("plugin.json");
    let texto = std::fs::read_to_string(&ruta)
        .map_err(|e| ErrorMod::Io(format!("{}: {e}", ruta.display())))?;
    let v: Value = serde_json::from_str(&texto).map_err(|e| ErrorMod::Json {
        orden: ruta.display().to_string(),
        detalle: e.to_string(),
    })?;
    Ok(cadena(&v, "version"))
}

/// Versión del Mod según el `marketplace.json` de la copia local: `claude plugin list --available` no devuelve los
/// plugins ya instalados, y sin esto el Instalador no sabría la versión publicada con el Mod puesto.
fn version_desde_marketplace_json(carpeta: &Path) -> Result<Option<String>, ErrorMod> {
    let entrada = entrada_de_marketplace_json(carpeta);
    let Some(entrada) = entrada else {
        return Ok(None);
    };
    if let Some(version) = cadena(&entrada, "version") {
        return Ok(Some(version));
    }
    match entrada.get("source").and_then(Value::as_str) {
        Some(fuente) => version_de_plugin_json(carpeta, fuente),
        None => Ok(None),
    }
}

/// La entrada del Mod en el `marketplace.json` de `carpeta`.
fn entrada_de_marketplace_json(carpeta: &Path) -> Option<Value> {
    let ruta = carpeta.join(".claude-plugin").join("marketplace.json");
    let v: Value = serde_json::from_str(&std::fs::read_to_string(ruta).ok()?).ok()?;
    v.get("plugins")?
        .as_array()?
        .iter()
        .find(|e| cadena(e, "name").as_deref() == Some(MARKETPLACE))
        .cloned()
}

/// Versión publicada del Mod, tras refrescar el marketplace.
pub fn version_publicada(ej: &dyn Ejecutor) -> Result<Option<String>, ErrorMod> {
    asegurar_marketplace(ej)?;
    claude(
        ej,
        &["plugin", "marketplace", "update", MARKETPLACE],
        PLAZO_CAMBIO,
    )?;
    let v = claude_json(ej, &["plugin", "list", "--available", "--json"])?;
    let entrada = v
        .get("available")
        .and_then(Value::as_array)
        .into_iter()
        .flatten()
        .find(|e| cadena(e, "pluginId").as_deref() == Some(ID_PLUGIN));
    let Some(entrada) = entrada else {
        // Ya instalado: no sale en `available`; se lee del marketplace local.
        return match marketplace_anadido(ej)? {
            Some(carpeta) => version_desde_marketplace_json(&carpeta),
            None => Ok(None),
        };
    };
    if let Some(version) = cadena(entrada, "version") {
        return Ok(Some(version));
    }
    if let Some(fuente) = entrada.get("source").and_then(Value::as_str)
        && let Some(carpeta) = marketplace_anadido(ej)?
    {
        return version_de_plugin_json(&carpeta, fuente);
    }
    Ok(None)
}

pub fn instalar(ej: &dyn Ejecutor) -> Cambio {
    let mut omitidas = Vec::new();
    let mut sin_respuesta = Vec::new();
    let mut de_usuario = None;
    let resultado = instalar_omitiendo(ej, &mut omitidas, &mut sin_respuesta, &mut de_usuario);
    let delante = de_usuario.into_iter().chain(sin_respuesta).collect();
    let resultado = anteponer(delante, resultado);
    Cambio {
        omitidas,
        resultado,
    }
}

fn instalar_omitiendo(
    ej: &dyn Ejecutor,
    omitidas: &mut Vec<PathBuf>,
    sin_respuesta: &mut Vec<ErrorMod>,
    // El fallo del de `user`, aparte: quien llama lo pone el primero.
    de_usuario: &mut Option<ErrorMod>,
) -> Result<(), ErrorMod> {
    let mut fallos = Vec::new();
    match entrada_marketplace(ej)? {
        // De otra fuente: se cambia por el de GitHub; si el Mod estaba puesto en `user`, ya queda instalado.
        Some(e) if es_ajeno(&e) => {
            let (en_usuario, de_reponer) = sustituir(ej, &e, omitidas, sin_respuesta, de_usuario)?;
            fallos = de_reponer;
            if en_usuario {
                return juntar(fallos);
            }
        }
        Some(_) => {}
        None => {
            claude(
                ej,
                &["plugin", "marketplace", "add", FUENTE_MARKETPLACE],
                PLAZO_CAMBIO,
            )?;
        }
    }
    // Una carpeta que no se pudo reponer no deja sin instalar el de `user`; su fallo se devuelve igual.
    *de_usuario = claude(ej, &["plugin", "install", ID_PLUGIN], PLAZO_CAMBIO).err();
    juntar(fallos)
}

pub fn actualizar(ej: &dyn Ejecutor) -> Cambio {
    let mut omitidas = Vec::new();
    let mut sin_respuesta = Vec::new();
    let mut de_usuario = None;
    let resultado = actualizar_omitiendo(ej, &mut omitidas, &mut sin_respuesta, &mut de_usuario);
    let delante = de_usuario.into_iter().chain(sin_respuesta).collect();
    let resultado = anteponer(delante, resultado);
    Cambio {
        omitidas,
        resultado,
    }
}

fn actualizar_omitiendo(
    ej: &dyn Ejecutor,
    omitidas: &mut Vec<PathBuf>,
    sin_respuesta: &mut Vec<ErrorMod>,
    de_usuario: &mut Option<ErrorMod>,
) -> Result<(), ErrorMod> {
    // Con un marketplace de otra fuente no hay nada que actualizar ahí: se pasa al de GitHub (y se reinstala).
    if let Some(e) = entrada_marketplace(ej)?.filter(es_ajeno) {
        let (_, fallos) = sustituir(ej, &e, omitidas, sin_respuesta, de_usuario)?;
        return juntar(fallos);
    }
    // Sin `--scope`, `claude` solo mira una instalación y puede dar «al día» dejando atrasada la de un proyecto.
    let puestos = instalaciones_del_mod(ej, omitidas, sin_respuesta)?;
    if puestos.is_empty() && sin_respuesta.is_empty() {
        claude(ej, &["plugin", "update", ID_PLUGIN], PLAZO_CAMBIO)?;
    }
    let mut fallos = Vec::new();
    for p in &puestos {
        let args = ["plugin", "update", ID_PLUGIN, "--scope", p.ambito];
        let carpeta = p.carpeta.as_deref();
        let error = claude_en(ej, carpeta, &args, PLAZO_CAMBIO).err();
        fallos.extend(error.map(|e| match carpeta {
            Some(c) => e.en_carpeta(c),
            None => e,
        }));
    }
    juntar(fallos)
}

/// Estado del Mod frente al marketplace, para la interfaz.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum EstadoMod {
    SinInstalar {
        publicada: Option<String>,
    },
    /// Sin el del marketplace pero con el Mod copiado a mano en `~/.claude/mods/gvterm`: no hay que instalarlo.
    PuestoAMano {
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

/// Estado del Mod desde su versión instalada y la publicada. Una instalada más nueva que la publicada cuenta como al
/// día. Si alguna de las dos no es semver (la CLI da `unknown` a veces) es `ErrorMod::VersionInvalida`, nunca un
/// estado inventado; instalado sin versión publicada es `ErrorMod::SinVersionPublicada`.
pub fn estado_mod(instalada: Option<&str>, publicada: Option<&str>) -> Result<EstadoMod, ErrorMod> {
    estado_mod_con_inline(instalada, false, publicada)
}

/// Como [`estado_mod`], sabiendo si hay copia puesta a mano (`gvterm@inline`): sin el del marketplace, es
/// `EstadoMod::PuestoAMano`; con los dos, manda el del marketplace.
pub fn estado_mod_con_inline(
    instalada: Option<&str>,
    inline: bool,
    publicada: Option<&str>,
) -> Result<EstadoMod, ErrorMod> {
    let Some(i) = instalada else {
        let publicada = publicada.map(str::to_string);
        return Ok(if inline {
            EstadoMod::PuestoAMano { publicada }
        } else {
            EstadoMod::SinInstalar { publicada }
        });
    };
    let p = publicada.ok_or(ErrorMod::SinVersionPublicada)?;
    let (instalada, publicada) = (i.to_string(), p.to_string());
    Ok(if comparar_versiones(i, p)? == Ordering::Less {
        EstadoMod::ConActualizacion {
            instalada,
            publicada,
        }
    } else {
        EstadoMod::AlDia {
            instalada,
            publicada,
        }
    })
}

type Semver<'a> = ([u64; 3], Vec<&'a str>);

fn parsear_semver(v: &str) -> Option<Semver<'_>> {
    let sin_build = v.split('+').next()?;
    let (nucleo, pre) = match sin_build.split_once('-') {
        Some((n, p)) => (n, Some(p)),
        None => (sin_build, None),
    };
    let mut numeros = [0u64; 3];
    let mut partes = nucleo.split('.');
    for n in &mut numeros {
        let t = partes.next()?;
        // Sin ceros a la izquierda, como manda semver.
        if t.is_empty()
            || (t.len() > 1 && t.starts_with('0'))
            || !t.bytes().all(|b| b.is_ascii_digit())
        {
            return None;
        }
        *n = t.parse().ok()?;
    }
    if partes.next().is_some() {
        return None;
    }
    let pre: Vec<&str> = pre.map_or(vec![], |p| p.split('.').collect());
    let valido = pre
        .iter()
        .all(|t| !t.is_empty() && t.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-'));
    valido.then_some((numeros, pre))
}

/// Compara dos versiones semver (la compilación `+x` no cuenta): `0.10.0` > `0.9.0`, y un prelanzamiento es menor que
/// su versión (`1.0.0-rc.1` < `1.0.0`). Una versión que no es semver da `ErrorMod::VersionInvalida`.
pub fn comparar_versiones(a: &str, b: &str) -> Result<Ordering, ErrorMod> {
    let invalida = |v: &str| ErrorMod::VersionInvalida(v.to_string());
    let (na, pa) = parsear_semver(a).ok_or_else(|| invalida(a))?;
    let (nb, pb) = parsear_semver(b).ok_or_else(|| invalida(b))?;
    Ok(na
        .cmp(&nb)
        .then_with(|| match (pa.is_empty(), pb.is_empty()) {
            (true, true) => Ordering::Equal,
            (true, false) => Ordering::Greater,
            (false, true) => Ordering::Less,
            (false, false) => comparar_prelanzamientos(&pa, &pb),
        }))
}

fn comparar_prelanzamientos(a: &[&str], b: &[&str]) -> Ordering {
    for (x, y) in a.iter().zip(b) {
        let o = match (x.parse::<u64>(), y.parse::<u64>()) {
            (Ok(x), Ok(y)) => x.cmp(&y),
            // Un identificador numérico es menor que uno alfanumérico.
            (Ok(_), Err(_)) => Ordering::Less,
            (Err(_), Ok(_)) => Ordering::Greater,
            (Err(_), Err(_)) => x.cmp(y),
        };
        if o != Ordering::Equal {
            return o;
        }
    }
    a.len().cmp(&b.len())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::cell::RefCell;
    use std::collections::VecDeque;

    /// Responde por orden y apunta lo lanzado.
    struct EjecutorFalso {
        respuestas: RefCell<VecDeque<Result<Salida, ErrorEjecutar>>>,
        lanzadas: RefCell<Vec<String>>,
    }

    impl EjecutorFalso {
        fn new(respuestas: Vec<Result<Salida, ErrorEjecutar>>) -> Self {
            EjecutorFalso {
                respuestas: RefCell::new(respuestas.into()),
                lanzadas: RefCell::new(vec![]),
            }
        }
        fn lanzadas(&self) -> Vec<String> {
            self.lanzadas.borrow().clone()
        }
    }

    impl Ejecutor for EjecutorFalso {
        fn ejecutar_con_entrada(
            &self,
            programa: &str,
            args: &[&str],
            _entrada: &str,
        ) -> Result<Salida, ErrorEjecutar> {
            self.lanzadas
                .borrow_mut()
                .push(format!("{programa} {}", args.join(" ")));
            self.respuestas
                .borrow_mut()
                .pop_front()
                .expect("orden no esperada")
        }
    }

    fn ok(stdout: &str) -> Result<Salida, ErrorEjecutar> {
        Ok(Salida {
            codigo: Some(0),
            stdout: stdout.into(),
            stderr: String::new(),
        })
    }

    const LISTA_CON_MOD: &str = r#"[
        {"id":"gvterm@inline","version":"0.0.0","scope":"session","enabled":true,"installPath":"/casa/mods/gvterm"},
        {"id":"gvterm@gvterm","version":"0.1.0","scope":"user","enabled":true},
        {"id":"cc-plugin-easel@builtin","version":"unknown","scope":"user","enabled":true}
    ]"#;
    const LISTA_SOLO_INLINE: &str = r#"[
        {"id":"gvterm@inline","version":"0.0.0","scope":"session","enabled":true}
    ]"#;
    const MARKETPLACE_ANADIDO: &str = r#"[
        {"name":"claude-plugins-official","source":"github","repo":"anthropics/claude-plugins-official","installLocation":"/casa/otro"},
        {"name":"gvterm","source":"github","repo":"Zeldris/galivelop-terminal","installLocation":"/casa/mkt"}
    ]"#;
    const MARKETPLACE_OTROS: &str = r#"[
        {"name":"claude-plugins-official","source":"github","repo":"anthropics/claude-plugins-official","installLocation":"/casa/otro"}
    ]"#;

    #[test]
    fn instalada_presente() {
        let ej = EjecutorFalso::new(vec![ok(LISTA_CON_MOD)]);
        assert_eq!(version_instalada(&ej), Ok(Some("0.1.0".to_string())));
        assert_eq!(ej.lanzadas(), ["claude plugin list --json"]);
    }

    #[test]
    fn instalada_ausente_e_inline_se_distingue() {
        let ej = EjecutorFalso::new(vec![ok(LISTA_SOLO_INLINE)]);
        assert_eq!(
            mod_instalado(&ej),
            Ok(ModInstalado {
                version: None,
                inline: true,
                sin_respuesta: Vec::new()
            })
        );
    }

    /// Un `gvterm@inline` desactivado no está «puesto a mano»: no se carga.
    #[test]
    fn inline_desactivado_no_cuenta() {
        let lista =
            r#"[{"id":"gvterm@inline","version":"0.0.0","scope":"session","enabled":false}]"#;
        let m = mod_instalado(&EjecutorFalso::new(vec![ok(lista)])).unwrap();
        assert!(!m.inline);
    }

    /// Sin el campo `enabled`, un `gvterm@inline` cuenta como activo.
    #[test]
    fn inline_sin_enabled_cuenta() {
        let lista = r#"[{"id":"gvterm@inline","version":"0.0.0","scope":"session"}]"#;
        let m = mod_instalado(&EjecutorFalso::new(vec![ok(lista)])).unwrap();
        assert!(m.inline);
    }

    /// Con dos listas de `PATH` (claude y git), ninguna cuenta como nombrar la carpeta.
    #[test]
    fn nombra_quita_todos_los_path() {
        let mensaje =
            "falta Claude Code (busqué en PATH: /a:/b)\nno encuentra git en el PATH: /x/p";
        assert!(!nombra(mensaje, "/x/p"));
        assert!(nombra("falla en /x/p\nPATH: /a", "/x/p"));
    }

    fn estado_desde_lista(lista: &str) -> EstadoMod {
        let m = mod_instalado(&EjecutorFalso::new(vec![ok(lista)])).unwrap();
        estado_mod_con_inline(m.version.as_deref(), m.inline, Some("0.1.0")).unwrap()
    }

    #[test]
    fn solo_inline_es_puesto_a_mano() {
        assert_eq!(
            estado_desde_lista(LISTA_SOLO_INLINE),
            EstadoMod::PuestoAMano {
                publicada: Some("0.1.0".into())
            }
        );
    }

    #[test]
    fn con_inline_y_marketplace_manda_el_marketplace() {
        assert!(matches!(
            estado_desde_lista(LISTA_CON_MOD),
            EstadoMod::AlDia { .. }
        ));
    }

    #[test]
    fn sin_ninguno_es_sin_instalar() {
        assert_eq!(
            estado_desde_lista(r#"[{"id":"otro@x","version":"1.0.0"}]"#),
            EstadoMod::SinInstalar {
                publicada: Some("0.1.0".into())
            }
        );
    }

    /// Una instalación `user` en la 0.3.0 y las de estas carpetas en la 0.1.0.
    fn leer_con_carpetas(
        quien: &str,
        carpetas: &[(&str, &str)],
        plazo: Duration,
        es_carpeta: impl Fn(&Path) -> bool + Clone + Send + 'static,
    ) -> (Option<String>, Vec<PathBuf>) {
        let mut lista = vec![serde_json::json!({"id": ID_PLUGIN, "version": "0.3.0"})];
        lista.extend(carpetas.iter().map(|(ambito, carpeta)| {
            serde_json::json!({"id": ID_PLUGIN, "version": "0.1.0", "scope": ambito, "projectPath": carpeta})
        }));
        let entradas: Vec<&Value> = lista.iter().collect();
        version_del_mod_mirando(quien, &entradas, plazo, es_carpeta)
    }

    /// Cada «Reintentar» lee el estado otra vez: sobre una carpeta que sigue sin contestar no se lanza otro hilo.
    #[test]
    fn una_carpeta_que_sigue_colgada_no_suma_hilos_en_cada_lectura() {
        let lanzados = std::sync::Arc::new(std::sync::atomic::AtomicUsize::new(0));
        for _ in 0..3 {
            let cuenta = lanzados.clone();
            let vistas = mirar_a_tiempo(
                "test_colgada_sin_sumar",
                BTreeSet::from([PathBuf::from("/colgada/sin-sumar")]),
                Duration::from_millis(50),
                move |_| {
                    cuenta.fetch_add(1, std::sync::atomic::Ordering::SeqCst);
                    std::thread::sleep(Duration::from_secs(30));
                    true
                },
            );
            assert!(vistas.is_empty());
        }
        // Mismo código de mirar: es la misma lectura repetida, no tres.
        assert_eq!(lanzados.load(std::sync::atomic::Ordering::SeqCst), 1);
    }

    /// Dos lecturas a la vez sobre una carpeta lenta pero sana: la segunda no la da por muda.
    #[test]
    fn dos_lecturas_concurrentes_de_una_carpeta_lenta_pero_sana_no_dan_sin_respuesta() {
        let leer = || {
            std::thread::spawn(|| {
                mirar_a_tiempo(
                    "test_lenta_concurrente",
                    BTreeSet::from([PathBuf::from("/lenta/concurrente")]),
                    Duration::from_secs(5),
                    |_| {
                        std::thread::sleep(Duration::from_millis(300));
                        true
                    },
                )
            })
        };
        let (a, b) = (leer(), leer());
        for vistas in [a.join().unwrap(), b.join().unwrap()] {
            assert_eq!(
                vistas.get(&PathBuf::from("/lenta/concurrente")),
                Some(&true),
                "la lectura concurrente no debe quedar sin respuesta"
            );
        }
    }

    #[test]
    fn cada_carpeta_se_mira_una_sola_vez() {
        let miradas = std::sync::Arc::new(std::sync::Mutex::new(Vec::new()));
        let apunta = miradas.clone();
        let version = leer_con_carpetas(
            "test_una_sola_vez",
            &[("project", "/a"), ("local", "/a"), ("local", "/b")],
            PLAZO_CARPETAS,
            move |c| {
                apunta.lock().unwrap().push(c.to_path_buf());
                true
            },
        );
        assert_eq!(version, (Some("0.1.0".to_string()), vec![]));
        let mut miradas = miradas.lock().unwrap().clone();
        miradas.sort();
        assert_eq!(miradas, [PathBuf::from("/a"), PathBuf::from("/b")]);
    }

    /// Una carpeta de red sin servidor: su `stat` no vuelve.
    #[test]
    fn una_carpeta_que_no_contesta_no_deja_la_lectura_esperando() {
        let antes = Instant::now();
        let version = leer_con_carpetas(
            "test_no_deja_esperando",
            &[("local", "/colgada")],
            Duration::from_millis(200),
            |_| {
                std::thread::sleep(Duration::from_secs(30));
                true
            },
        );
        // No cuenta, como la que no existe, pero se dice.
        assert_eq!(
            version,
            (Some("0.3.0".to_string()), vec![PathBuf::from("/colgada")])
        );
        assert!(
            antes.elapsed() < Duration::from_secs(10),
            "{:?}",
            antes.elapsed()
        );
    }

    #[test]
    fn publicada_con_version_en_la_entrada() {
        let disponibles = r#"{"installed":[],"available":[
            {"pluginId":"otro@claude-plugins-official","name":"otro","marketplaceName":"claude-plugins-official","source":"./plugins/otro","installCount":3},
            {"pluginId":"gvterm@gvterm","name":"gvterm","marketplaceName":"gvterm","source":{"source":"git-subdir","url":"https://example.com/x.git","path":"mod"},"version":"0.2.0"}
        ]}"#;
        let ej = EjecutorFalso::new(vec![ok(MARKETPLACE_ANADIDO), ok(""), ok(disponibles)]);
        assert_eq!(version_publicada(&ej), Ok(Some("0.2.0".to_string())));
        assert_eq!(
            ej.lanzadas(),
            [
                "claude plugin marketplace list --json",
                "claude plugin marketplace update gvterm",
                "claude plugin list --available --json",
            ]
        );
    }

    #[test]
    fn publicada_desde_plugin_json_de_la_copia() {
        let dir = tempfile::tempdir().unwrap();
        let carpeta = dir.path().join("mod/.claude-plugin");
        std::fs::create_dir_all(&carpeta).unwrap();
        std::fs::write(
            carpeta.join("plugin.json"),
            r#"{"name":"gvterm","version":"0.3.1"}"#,
        )
        .unwrap();
        let listado = format!(
            r#"[{{"name":"gvterm","source":"github","repo":"Zeldris/galivelop-terminal","installLocation":{}}}]"#,
            serde_json::to_string(dir.path().to_str().unwrap()).unwrap()
        );
        let disponibles = r#"{"installed":[],"available":[
            {"pluginId":"gvterm@gvterm","name":"gvterm","marketplaceName":"gvterm","source":"./mod","installCount":0}
        ]}"#;
        let ej = EjecutorFalso::new(vec![ok(&listado), ok(""), ok(disponibles), ok(&listado)]);
        assert_eq!(version_publicada(&ej), Ok(Some("0.3.1".to_string())));
    }

    #[test]
    fn publicada_ausente() {
        let ej = EjecutorFalso::new(vec![
            ok(MARKETPLACE_ANADIDO),
            ok(""),
            ok(r#"{"installed":[],"available":[]}"#),
            ok(MARKETPLACE_ANADIDO),
        ]);
        assert_eq!(version_publicada(&ej), Ok(None));
    }

    /// H5: con el Mod ya instalado, `available` no lo trae; la versión sale del marketplace local.
    #[test]
    fn publicada_con_el_mod_ya_instalado_sale_del_marketplace_local() {
        let dir = tempfile::tempdir().unwrap();
        std::fs::create_dir_all(dir.path().join(".claude-plugin")).unwrap();
        std::fs::write(
            dir.path().join(".claude-plugin/marketplace.json"),
            r#"{"name":"gvterm","plugins":[{"name":"gvterm","source":"./mod"}]}"#,
        )
        .unwrap();
        std::fs::create_dir_all(dir.path().join("mod/.claude-plugin")).unwrap();
        std::fs::write(
            dir.path().join("mod/.claude-plugin/plugin.json"),
            r#"{"name":"gvterm","version":"1.0.0"}"#,
        )
        .unwrap();
        let listado = format!(
            r#"[{{"name":"gvterm","source":"github","repo":"Zeldris/galivelop-terminal","installLocation":{}}}]"#,
            serde_json::to_string(dir.path().to_str().unwrap()).unwrap()
        );
        let ej = EjecutorFalso::new(vec![
            ok(&listado),
            ok(""),
            ok(r#"{"installed":[{"id":"gvterm@gvterm","version":"1.0.0"}],"available":[]}"#),
            ok(&listado),
        ]);
        assert_eq!(version_publicada(&ej), Ok(Some("1.0.0".to_string())));
    }

    #[test]
    fn sin_claude() {
        let ej = EjecutorFalso::new(vec![Err(ErrorEjecutar::NoEncontrado {
            programa: "claude".into(),
            path: None,
        })]);
        let e = version_instalada(&ej).unwrap_err();
        assert_eq!(e, ErrorMod::SinClaude { path: None });
        let texto = e.to_string();
        assert!(texto.contains("Claude Code"));
        assert!(!texto.contains("PATH"), "{texto}");
        assert!(!texto.contains('('), "{texto}");
    }

    #[test]
    fn sin_claude_dice_el_path_buscado() {
        let path = "/usr/bin:/casa/.local/bin";
        let ej = EjecutorFalso::new(vec![Err(ErrorEjecutar::NoEncontrado {
            programa: "claude".into(),
            path: Some(path.into()),
        })]);
        let e = version_instalada(&ej).unwrap_err();
        assert_eq!(
            e.to_string(),
            format!(
                "falta Claude Code: instálalo antes de instalar el Mod (busqué en PATH: {path})"
            )
        );
    }

    #[test]
    fn json_roto_nombra_la_orden() {
        let ej = EjecutorFalso::new(vec![ok("esto no es json")]);
        match version_instalada(&ej).unwrap_err() {
            ErrorMod::Json { orden, .. } => assert_eq!(orden, "claude plugin list --json"),
            otro => panic!("error inesperado: {otro:?}"),
        }
    }

    #[test]
    fn orden_fallida_lleva_la_salida_de_error() {
        let ej = EjecutorFalso::new(vec![
            ok(MARKETPLACE_ANADIDO),
            ok("[]"),
            Ok(Salida {
                codigo: Some(1),
                stdout: String::new(),
                stderr: "boom".into(),
            }),
        ]);
        let e = actualizar(&ej).resultado.unwrap_err();
        assert_eq!(
            e,
            ErrorMod::Orden {
                orden: "claude plugin update gvterm@gvterm".into(),
                codigo: Some(1),
                salida: "boom".into()
            }
        );
        assert!(e.to_string().contains("boom"));
    }

    const MARKETPLACE_DE_CARPETA: &str = r#"[
        {"name":"gvterm","source":"directory","path":"/casa/viejo","installLocation":"/casa/viejo"}
    ]"#;

    fn orden_falla(stderr: &str) -> Result<Salida, ErrorEjecutar> {
        Ok(Salida {
            codigo: Some(1),
            stdout: String::new(),
            stderr: stderr.into(),
        })
    }

    /// El Instalador decía «al día» con la 0.3.0: un marketplace `gvterm` de otra fuente publicaba la 0.3.0.
    #[test]
    fn actualizar_con_marketplace_de_otra_fuente_lo_cambia_y_reinstala_el_mod() {
        let ej = EjecutorFalso::new(vec![
            ok(MARKETPLACE_DE_CARPETA),
            ok(LISTA_CON_MOD),
            ok(""),
            ok(""),
            ok(""),
        ]);
        actualizar(&ej).resultado.unwrap();
        assert_eq!(
            ej.lanzadas(),
            [
                "claude plugin marketplace list --json",
                "claude plugin list --json",
                "claude plugin marketplace remove gvterm",
                "claude plugin marketplace add Zeldris/galivelop-terminal",
                "claude plugin install gvterm@gvterm",
            ]
        );
    }

    #[test]
    fn el_marketplace_ajeno_se_cambia_y_el_mod_desactivado_sigue_desactivado() {
        let lista = r#"[{"id":"gvterm@gvterm","version":"0.3.0","enabled":false}]"#;
        let ej = EjecutorFalso::new(vec![
            ok(MARKETPLACE_DE_CARPETA),
            ok(lista),
            ok(""),
            ok(""),
            ok(""),
            ok(""),
        ]);
        assert_eq!(actualizar(&ej).resultado, Ok(()));
        assert_eq!(
            ej.lanzadas().last().unwrap(),
            "claude plugin disable gvterm@gvterm --scope user"
        );
    }

    #[test]
    fn instalar_con_marketplace_ajeno_y_sin_el_mod_lo_cambia_y_lo_instala() {
        let ej = EjecutorFalso::new(vec![
            ok(MARKETPLACE_DE_CARPETA),
            ok(LISTA_SOLO_INLINE),
            ok(""),
            ok(""),
            ok(MARKETPLACE_ANADIDO),
            ok(""),
        ]);
        instalar(&ej).resultado.unwrap();
        let l = ej.lanzadas();
        assert!(l.contains(&"claude plugin marketplace remove gvterm".to_string()));
        assert_eq!(l.last().unwrap(), "claude plugin install gvterm@gvterm");
    }

    #[test]
    fn marketplace_de_github_de_otro_repositorio_es_ajeno() {
        let otro = r#"[{"name":"gvterm","source":"github","repo":"alguien/galivelop-terminal","installLocation":"/casa/x"}]"#;
        assert_eq!(
            marketplace_ajeno(&EjecutorFalso::new(vec![ok(otro)])),
            Ok(true)
        );
    }

    #[test]
    fn marketplace_del_mismo_repositorio_por_url_o_sin_fuente_conocida_no_es_ajeno() {
        for listado in [
            r#"[{"name":"gvterm","source":"git","url":"https://github.com/Zeldris/galivelop-terminal.git","installLocation":"/x"}]"#,
            r#"[{"name":"gvterm","source":"github","repo":"zeldris/Galivelop-Terminal","installLocation":"/x"}]"#,
            r#"[{"name":"gvterm","installLocation":"/x"}]"#,
            r#"[{"name":"gvterm","source":"algo-nuevo","installLocation":"/x"}]"#,
        ] {
            assert_eq!(
                marketplace_ajeno(&EjecutorFalso::new(vec![ok(listado)])),
                Ok(false),
                "{listado}"
            );
        }
    }

    #[test]
    fn asegurar_marketplace_no_toca_uno_ajeno() {
        let ej = EjecutorFalso::new(vec![ok(MARKETPLACE_DE_CARPETA)]);
        asegurar_marketplace(&ej).unwrap();
        assert_eq!(ej.lanzadas(), ["claude plugin marketplace list --json"]);
    }

    /// Sin red, `add` falla tras `remove`: se vuelve a poner la carpeta de antes y el Mod, y el error es el de `add`.
    #[test]
    fn si_falla_el_add_se_restaura_la_fuente_y_el_mod() {
        let ej = EjecutorFalso::new(vec![
            ok(MARKETPLACE_DE_CARPETA),
            ok(LISTA_CON_MOD),
            ok(""),
            orden_falla("sin red"),
            ok(MARKETPLACE_OTROS),
            ok(""),
            ok(""),
        ]);
        let e = actualizar(&ej).resultado.unwrap_err();
        assert!(e.to_string().contains("sin red"), "{e}");
        assert!(
            e.to_string()
                .contains("marketplace add Zeldris/galivelop-terminal"),
            "{e}"
        );
        let l = ej.lanzadas();
        assert_eq!(
            l[l.len() - 2..],
            [
                "claude plugin marketplace add /casa/viejo",
                "claude plugin install gvterm@gvterm"
            ]
        );
    }

    #[test]
    fn si_falla_el_install_se_restaura_y_el_error_es_el_del_install() {
        let ej = EjecutorFalso::new(vec![
            ok(MARKETPLACE_DE_CARPETA),
            ok(LISTA_CON_MOD),
            ok(""),
            ok(""),
            orden_falla("no se pudo instalar"),
        ]);
        let e = actualizar(&ej).resultado.unwrap_err();
        assert!(e.to_string().contains("no se pudo instalar"), "{e}");
        // La fuente de GitHub ya estaba puesta: no se añade otra vez.
        assert!(
            !ej.lanzadas()
                .contains(&"claude plugin marketplace add /casa/viejo".to_string())
        );
    }

    #[test]
    fn instalar_anade_el_marketplace_si_falta() {
        let ej = EjecutorFalso::new(vec![ok(MARKETPLACE_OTROS), ok(""), ok("")]);
        instalar(&ej).resultado.unwrap();
        assert_eq!(
            ej.lanzadas(),
            [
                "claude plugin marketplace list --json",
                "claude plugin marketplace add Zeldris/galivelop-terminal",
                "claude plugin install gvterm@gvterm",
            ]
        );
    }

    #[test]
    fn instalar_no_anade_el_marketplace_si_esta() {
        let ej = EjecutorFalso::new(vec![ok(MARKETPLACE_ANADIDO), ok("")]);
        instalar(&ej).resultado.unwrap();
        assert_eq!(
            ej.lanzadas(),
            [
                "claude plugin marketplace list --json",
                "claude plugin install gvterm@gvterm",
            ]
        );
    }

    #[test]
    fn actualizar_lanza_solo_update() {
        let ej = EjecutorFalso::new(vec![ok(MARKETPLACE_ANADIDO), ok(LISTA_CON_MOD), ok("")]);
        actualizar(&ej).resultado.unwrap();
        assert_eq!(
            ej.lanzadas(),
            [
                "claude plugin marketplace list --json",
                "claude plugin list --json",
                "claude plugin update gvterm@gvterm --scope user"
            ]
        );
    }

    #[test]
    fn ninguna_orden_acepta_sin_ver() {
        let ej = EjecutorFalso::new(vec![
            ok(MARKETPLACE_OTROS),
            ok(""),
            ok(""),
            ok(MARKETPLACE_ANADIDO),
            ok(LISTA_CON_MOD),
            ok(""),
        ]);
        instalar(&ej).resultado.unwrap();
        actualizar(&ej).resultado.unwrap();
        for orden in ej.lanzadas() {
            let args: Vec<&str> = orden.split(' ').collect();
            assert!(!args.contains(&"-y"), "{orden}");
            assert!(!args.contains(&"--accept-command"), "{orden}");
        }
    }

    #[test]
    fn versiones_se_comparan_como_semver() {
        let c = |a, b| comparar_versiones(a, b).unwrap();
        assert_eq!(c("0.10.0", "0.9.0"), Ordering::Greater);
        assert_eq!(c("0.9.0", "0.10.0"), Ordering::Less);
        assert_eq!(c("1.2.3", "1.2.3"), Ordering::Equal);
        assert_eq!(c("1.2.3+a", "1.2.3+b"), Ordering::Equal);
        assert_eq!(c("1.0.0-rc.1", "1.0.0"), Ordering::Less);
        assert_eq!(c("1.0.0", "1.0.0-rc.1"), Ordering::Greater);
        assert_eq!(c("1.0.0-alpha", "1.0.0-alpha.1"), Ordering::Less);
        assert_eq!(c("1.0.0-alpha.2", "1.0.0-alpha.10"), Ordering::Less);
        assert_eq!(c("1.0.0-1", "1.0.0-alpha"), Ordering::Less);
        assert_eq!(c("1.0.0-alpha", "1.0.0-beta"), Ordering::Less);
        assert_eq!(c("2.0.0", "1.99.99"), Ordering::Greater);
    }

    #[test]
    fn version_que_no_es_semver_es_error_con_la_version() {
        for mala in [
            "unknown", "", "1.2", "1.2.3.4", "01.2.3", "v1.2.3", "1.2.3-", "1.a.3",
        ] {
            assert_eq!(
                comparar_versiones(mala, "1.0.0"),
                Err(ErrorMod::VersionInvalida(mala.to_string())),
                "{mala:?}"
            );
            assert_eq!(
                comparar_versiones("1.0.0", mala),
                Err(ErrorMod::VersionInvalida(mala.to_string()))
            );
        }
    }

    #[test]
    fn estado_sin_instalar_al_dia_y_con_actualizacion() {
        assert_eq!(
            estado_mod(None, Some("0.2.0")),
            Ok(EstadoMod::SinInstalar {
                publicada: Some("0.2.0".into())
            })
        );
        let v = |i: &str, p: &str| (i.to_string(), p.to_string());
        let (instalada, publicada) = v("0.9.0", "0.10.0");
        assert_eq!(
            estado_mod(Some("0.9.0"), Some("0.10.0")),
            Ok(EstadoMod::ConActualizacion {
                instalada,
                publicada
            })
        );
        let (instalada, publicada) = v("0.10.0", "0.10.0");
        assert_eq!(
            estado_mod(Some("0.10.0"), Some("0.10.0")),
            Ok(EstadoMod::AlDia {
                instalada,
                publicada
            })
        );
        // Más nueva que la publicada: al día, no hay nada que actualizar.
        assert!(matches!(
            estado_mod(Some("0.11.0"), Some("0.10.0")),
            Ok(EstadoMod::AlDia { .. })
        ));
    }

    #[test]
    fn estado_con_versiones_dudosas_es_error() {
        assert_eq!(
            estado_mod(Some("unknown"), Some("0.1.0")),
            Err(ErrorMod::VersionInvalida("unknown".into()))
        );
        assert_eq!(
            estado_mod(Some("0.1.0"), None),
            Err(ErrorMod::SinVersionPublicada)
        );
        assert_eq!(
            estado_mod(None, None),
            Ok(EstadoMod::SinInstalar { publicada: None })
        );
    }

    /// Carpetas de proyecto `p0`, `p1`… dentro de una temporal, y su entrada `local` de `plugin list`.
    fn proyectos(n: usize) -> (tempfile::TempDir, Vec<PathBuf>, Vec<Value>) {
        let dir = tempfile::tempdir().unwrap();
        let carpetas: Vec<PathBuf> = (0..n).map(|i| dir.path().join(format!("p{i}"))).collect();
        let entradas = carpetas
            .iter()
            .map(|c| {
                std::fs::create_dir(c).unwrap();
                entrada_local(c)
            })
            .collect();
        (dir, carpetas, entradas)
    }

    fn entrada_local(carpeta: &Path) -> Value {
        serde_json::json!({"id": ID_PLUGIN, "scope": "local", "projectPath": carpeta})
    }

    const FALLA_EL_DE_USUARIO: &str = "la orden `claude plugin install gvterm@gvterm` falló";

    /// Marketplace ajeno que se cambia bien y `instalaciones` que fallan todas.
    fn sustitucion_con_fallos(lista: Vec<Value>, instalaciones: usize) -> EjecutorFalso {
        let mut respuestas = vec![
            ok(MARKETPLACE_DE_CARPETA),
            ok(&Value::from(lista).to_string()),
            ok(""),
            ok(""),
        ];
        respuestas.extend((0..instalaciones).map(|_| orden_falla("no se pudo instalar")));
        EjecutorFalso::new(respuestas)
    }

    #[test]
    fn el_fallo_del_install_de_usuario_va_el_primero() {
        let (_dir, _, entradas) = proyectos(3);
        let ej = sustitucion_con_fallos(entradas, 4);
        let e = instalar(&ej).resultado.unwrap_err().to_string();
        assert!(e.starts_with(FALLA_EL_DE_USUARIO), "{e}");
    }

    #[test]
    fn con_el_mod_en_usuario_y_la_reposicion_fallida_no_se_instala_dos_veces() {
        let usuario = serde_json::json!({"id": ID_PLUGIN, "scope": "user"});
        let instalaciones_de_usuario = |ej: &EjecutorFalso| {
            let l = ej.lanzadas();
            l.iter()
                .filter(|o| *o == "claude plugin install gvterm@gvterm")
                .count()
        };
        let ej = sustitucion_con_fallos(vec![usuario.clone()], 1);
        assert_eq!(
            instalar(&ej).resultado,
            Err(ErrorMod::Orden {
                orden: "claude plugin install gvterm@gvterm".into(),
                codigo: Some(1),
                salida: "no se pudo instalar".into(),
            })
        );
        assert_eq!(instalaciones_de_usuario(&ej), 1);
        // Detrás de tres proyectos en `plugin list`, su fallo sigue saliendo el primero.
        let (_dir, carpetas, mut entradas) = proyectos(3);
        entradas.push(usuario);
        let ej = sustitucion_con_fallos(entradas, 4);
        let e = instalar(&ej).resultado.unwrap_err().to_string();
        assert!(e.starts_with(FALLA_EL_DE_USUARIO), "{e}");
        assert_eq!(e.matches("no se pudo").count(), FALLOS_VISIBLES, "{e}");
        assert!(e.contains("(+1)"), "{e}");
        for c in &carpetas {
            assert!(e.contains(&c.display().to_string()), "{e}");
        }
        assert_eq!(instalaciones_de_usuario(&ej), 1);
    }

    fn entrada_de_usuario() -> Value {
        serde_json::json!({"id": ID_PLUGIN, "scope": "user"})
    }

    /// Marketplace ajeno cuyo `add` de GitHub falla; se repone la carpeta de antes y fallan las `instalaciones`.
    fn restauracion_con_fallos(lista: Vec<Value>, instalaciones: usize) -> EjecutorFalso {
        let mut respuestas = vec![
            ok(MARKETPLACE_DE_CARPETA),
            ok(&Value::from(lista).to_string()),
            ok(""),
            orden_falla("sin red"),
            ok(MARKETPLACE_OTROS),
            ok(""),
        ];
        respuestas.extend((0..instalaciones).map(|_| orden_falla("no se pudo instalar")));
        EjecutorFalso::new(respuestas)
    }

    const FALLA_EL_ADD: &str =
        "la orden `claude plugin marketplace add Zeldris/galivelop-terminal` falló";

    #[test]
    fn al_actualizar_el_fallo_del_install_de_usuario_va_el_primero() {
        let (_dir, _, mut entradas) = proyectos(3);
        entradas.push(entrada_de_usuario());
        let ej = sustitucion_con_fallos(entradas.clone(), 4);
        let e = actualizar(&ej).resultado.unwrap_err().to_string();
        assert!(e.starts_with(FALLA_EL_DE_USUARIO), "{e}");
        // Si falla el cambio de marketplace, va justo detrás de su error.
        let ej = restauracion_con_fallos(entradas, 4);
        let e = actualizar(&ej).resultado.unwrap_err().to_string();
        let lineas: Vec<&str> = e.lines().collect();
        assert!(lineas[0].starts_with(FALLA_EL_ADD), "{e}");
        assert!(lineas[1].starts_with(FALLA_EL_DE_USUARIO), "{e}");
    }

    /// Una carpeta que no contesta: leer su `settings.local.json`, una tubería sin escritor, no acaba nunca.
    #[cfg(unix)]
    fn carpeta_colgada(dir: &Path, nombre: &str) -> PathBuf {
        let colgada = dir.join(nombre);
        std::fs::create_dir_all(colgada.join(".claude")).unwrap();
        let hecha = std::process::Command::new("mkfifo")
            .arg(colgada.join(".claude").join("settings.local.json"))
            .status()
            .unwrap();
        assert!(hecha.success());
        colgada
    }

    #[cfg(unix)]
    #[test]
    fn la_carpeta_que_no_contesta_va_delante() {
        let (dir, _, mut entradas) = proyectos(3);
        let colgada = carpeta_colgada(dir.path(), "colgada");
        entradas.push(entrada_local(&colgada));
        let aviso = format!("{}: la carpeta no contestó", colgada.display());

        // Actualizando, la primera.
        let mut respuestas = vec![
            ok(MARKETPLACE_ANADIDO),
            ok(&Value::from(entradas).to_string()),
        ];
        respuestas.extend((0..3).map(|_| orden_falla("no se pudo actualizar")));
        let e = actualizar(&EjecutorFalso::new(respuestas))
            .resultado
            .unwrap_err();
        assert!(
            e.to_string().lines().next().unwrap().contains(&aviso),
            "{e}"
        );
    }

    #[test]
    fn se_nombran_todas_las_carpetas_afectadas() {
        let (_dir, carpetas, entradas) = proyectos(5);
        let nombra_todas = |e: ErrorMod| {
            let e = e.to_string();
            for c in &carpetas {
                // Una vez: la que ya sale en su mensaje no se repite.
                assert_eq!(e.matches(&c.display().to_string()).count(), 1, "{e}");
            }
            assert_eq!(e.matches("no se pudo").count(), FALLOS_VISIBLES, "{e}");
            assert!(e.contains("(+2)"), "{e}");
        };
        // Reponiendo.
        let ej = sustitucion_con_fallos(entradas.clone(), 5);
        nombra_todas(actualizar(&ej).resultado.unwrap_err());
        // Actualizando.
        let mut respuestas = vec![
            ok(MARKETPLACE_ANADIDO),
            ok(&Value::from(entradas).to_string()),
        ];
        respuestas.extend((0..5).map(|_| orden_falla("no se pudo actualizar")));
        nombra_todas(
            actualizar(&EjecutorFalso::new(respuestas))
                .resultado
                .unwrap_err(),
        );
    }

    #[test]
    fn un_fallo_que_no_dice_su_carpeta_la_lleva_detras() {
        let (_dir, carpetas, entradas) = proyectos(1);
        let ej = EjecutorFalso::new(vec![
            ok(MARKETPLACE_ANADIDO),
            ok(&Value::from(entradas).to_string()),
            Err(ErrorEjecutar::NoEncontrado {
                programa: "claude".into(),
                path: None,
            }),
        ]);
        let e = crate::acciones::ErrorComando::from(actualizar(&ej).resultado.unwrap_err());
        assert_eq!(e.tipo, "sin_claude");
        let detras = format!(" ({})", carpetas[0].display());
        assert!(e.mensaje.ends_with(&detras), "{}", e.mensaje);
    }
}
