//! Lanzar programas externos, detrás de un trait para poder probar sin ellos.

use std::collections::HashMap;
use std::fmt;
use std::io::{ErrorKind, Read, Write};
use std::path::PathBuf;
use std::process::{Child, Command, Stdio};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex, OnceLock};
use std::time::{Duration, Instant};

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

    /// Como [`Self::ejecutar`], pero si la orden no acaba en `plazo` se para y da `Ok(None)`. Los ejecutores
    /// falsos no esperan a nada: por defecto es `ejecutar`.
    fn ejecutar_con_plazo(
        &self,
        programa: &str,
        args: &[&str],
        _plazo: Duration,
    ) -> Result<Option<Salida>, ErrorEjecutar> {
        self.ejecutar(programa, args).map(Some)
    }
}

/// Las órdenes en marcha, para pararlas al cerrar la ventana (H12).
type Vivos = Mutex<HashMap<u64, Arc<Mutex<Child>>>>;

fn vivos() -> &'static Vivos {
    static VIVOS: OnceLock<Vivos> = OnceLock::new();
    VIVOS.get_or_init(Default::default)
}

static SIGUIENTE: AtomicU64 = AtomicU64::new(0);
/// Tras [`matar_hijos`] no se lanza nada más: la ventana ya se cerró.
static CERRADO: AtomicBool = AtomicBool::new(false);

/// Lo que se espera a los tubos una vez acabado el hijo: un nieto que siga vivo puede tenerlos abiertos.
const ESPERA_TUBOS: Duration = Duration::from_secs(2);
const PASO_ESPERA: Duration = Duration::from_millis(20);

/// Para el hijo y, en Unix, su grupo de procesos entero (lo que lanzó, como el `git` de `claude`).
///
/// En Windows solo se para el hijo: los suyos seguirían vivos (haría falta un Job Object). No retienen ningún
/// montaje porque también arrancan en la carpeta personal.
fn parar(hijo: &mut Child) {
    #[cfg(unix)]
    {
        // Sin `libc`: la orden `kill` del sistema, con el grupo en negativo.
        let _ = Command::new("kill")
            .args(["-KILL", "--", &format!("-{}", hijo.id())])
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .status();
    }
    let _ = hijo.kill();
}

fn bloquear<T>(m: &Mutex<T>) -> std::sync::MutexGuard<'_, T> {
    m.lock().unwrap_or_else(|e| e.into_inner())
}

/// Para todas las órdenes en marcha y no deja lanzar más. La llama el binario al cerrarse la ventana: si no, una
/// orden colgada sigue viva, huérfana (H12).
pub fn matar_hijos() {
    CERRADO.store(true, Ordering::SeqCst);
    let hijos: Vec<_> = bloquear(vivos()).values().cloned().collect();
    for hijo in hijos {
        parar(&mut bloquear(&hijo));
    }
}

/// La carpeta de trabajo de las órdenes: la personal (`casa`) o, sin ella, la temporal; nunca la heredada. La del
/// proceso puede estar dentro del montaje del AppImage (`/tmp/.mount_…`), y un hijo que se quedara allí no le
/// dejaría terminar (H12).
fn carpeta_de_trabajo(casa: Option<std::ffi::OsString>) -> PathBuf {
    casa.map(PathBuf::from)
        .filter(|p| p.is_dir())
        .unwrap_or_else(std::env::temp_dir)
}

/// Lo leído de un tubo hasta ahora, y si ya llegó a su fin.
type Leido = Arc<Mutex<(Vec<u8>, bool)>>;

/// Lee un tubo en otro hilo y va guardando lo leído: un nieto que lo deje abierto no hace perder lo que ya llegó.
fn leer_aparte(mut tubo: impl Read + Send + 'static) -> Leido {
    let leido: Leido = Default::default();
    let destino = leido.clone();
    std::thread::spawn(move || {
        let mut trozo = [0u8; 8192];
        loop {
            match tubo.read(&mut trozo) {
                Ok(0) | Err(_) => break,
                Ok(n) => bloquear(&destino).0.extend_from_slice(&trozo[..n]),
            }
        }
        bloquear(&destino).1 = true;
    });
    leido
}

/// Lo leído de `tubo`, esperando como mucho hasta `limite` a que llegue a su fin.
fn tomar(tubo: &Leido, limite: Instant) -> String {
    while !bloquear(tubo).1 && Instant::now() < limite {
        std::thread::sleep(PASO_ESPERA);
    }
    String::from_utf8_lossy(&bloquear(tubo).0).into_owned()
}

/// Lanza procesos de verdad, con la entrada estándar que se le dé y la salida capturada, desde la carpeta
/// personal; [`matar_hijos`] los para.
///
/// Pendiente de T13: en Windows, `claude` instalado con npm es `claude.cmd`, que
/// `Command::new("claude")` no encuentra.
pub struct EjecutorSistema;

impl EjecutorSistema {
    fn lanzar(
        programa: &str,
        args: &[&str],
        entrada: &str,
        plazo: Option<Duration>,
    ) -> Result<Option<Salida>, ErrorEjecutar> {
        let error = |e: std::io::Error| {
            if e.kind() == ErrorKind::NotFound {
                ErrorEjecutar::NoEncontrado(programa.to_string())
            } else {
                ErrorEjecutar::Io(e.to_string())
            }
        };
        if CERRADO.load(Ordering::SeqCst) {
            return Err(ErrorEjecutar::Io("la ventana se cerró".into()));
        }
        let mut orden = Command::new(programa);
        orden
            .args(args)
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped());
        let casa = std::env::var_os(if cfg!(windows) { "USERPROFILE" } else { "HOME" });
        orden.current_dir(carpeta_de_trabajo(casa));
        // Un `git` que pidiera credenciales desde un grupo en segundo plano se pararía hasta agotar el plazo.
        orden.env("GIT_TERMINAL_PROMPT", "0");
        // Su propio grupo, para pararlo con lo que lance.
        #[cfg(unix)]
        std::os::unix::process::CommandExt::process_group(&mut orden, 0);
        let mut hijo = orden.spawn().map_err(error)?;
        // Se escribe desde otro hilo y se cierra la entrada: con entradas grandes, escribir y leer a la vez
        // evita que el hijo se bloquee con la salida llena.
        let mut stdin = hijo.stdin.take().expect("stdin con pipe");
        let datos = entrada.to_string();
        std::thread::spawn(move || {
            // Un hijo que cierra la entrada antes de tiempo (`BrokenPipe`) no es un error nuestro.
            let _ = stdin.write_all(datos.as_bytes());
        });
        let stdout = leer_aparte(hijo.stdout.take().expect("stdout con pipe"));
        let stderr = leer_aparte(hijo.stderr.take().expect("stderr con pipe"));

        let id = SIGUIENTE.fetch_add(1, Ordering::SeqCst);
        let hijo = Arc::new(Mutex::new(hijo));
        {
            // Con el candado puesto: `matar_hijos` marca `CERRADO` antes de cogerlo, así que o ve este hijo o
            // aquí se ve `CERRADO`.
            let mut lista = bloquear(vivos());
            if CERRADO.load(Ordering::SeqCst) {
                let mut h = bloquear(&hijo);
                parar(&mut h);
                let _ = h.wait();
                return Err(ErrorEjecutar::Io("la ventana se cerró".into()));
            }
            lista.insert(id, hijo.clone());
        }
        let limite = plazo.map(|p| Instant::now() + p);
        let estado = loop {
            let mut h = bloquear(&hijo);
            match h.try_wait() {
                Ok(Some(estado)) => break Ok(Some(estado)),
                Ok(None) if limite.is_some_and(|l| Instant::now() >= l) => {
                    parar(&mut h);
                    let _ = h.wait();
                    break Ok(None);
                }
                Ok(None) => {}
                Err(e) => break Err(error(e)),
            }
            drop(h);
            std::thread::sleep(PASO_ESPERA);
        };
        bloquear(vivos()).remove(&id);
        let Some(estado) = estado? else {
            return Ok(None);
        };
        let limite = Instant::now() + ESPERA_TUBOS;
        Ok(Some(Salida {
            codigo: estado.code(),
            stdout: tomar(&stdout, limite),
            stderr: tomar(&stderr, limite),
        }))
    }
}

impl Ejecutor for EjecutorSistema {
    fn ejecutar_con_entrada(
        &self,
        programa: &str,
        args: &[&str],
        entrada: &str,
    ) -> Result<Salida, ErrorEjecutar> {
        Ok(Self::lanzar(programa, args, entrada, None)?.expect("sin plazo no se para"))
    }

    fn ejecutar_con_plazo(
        &self,
        programa: &str,
        args: &[&str],
        plazo: Duration,
    ) -> Result<Option<Salida>, ErrorEjecutar> {
        Self::lanzar(programa, args, "", Some(plazo))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sin_carpeta_personal_las_ordenes_van_a_la_temporal() {
        let temporal = std::env::temp_dir();
        assert_eq!(carpeta_de_trabajo(None), temporal);
        assert_eq!(
            carpeta_de_trabajo(Some("/gvterm/no/existe".into())),
            temporal
        );
        let casa = tempfile::tempdir().unwrap();
        assert_eq!(
            carpeta_de_trabajo(Some(casa.path().as_os_str().to_owned())),
            casa.path()
        );
    }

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
