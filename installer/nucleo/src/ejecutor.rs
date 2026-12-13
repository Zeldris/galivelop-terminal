//! Lanzar programas externos, detrás de un trait para poder probar sin ellos.

use std::collections::HashMap;
use std::ffi::OsString;
use std::fmt;
use std::io::{ErrorKind, Read, Write};
use std::path::{Path, PathBuf};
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
    /// El programa no existe o no está en el `PATH`; `path` es aquel en que se buscó, si se sabe.
    NoEncontrado {
        programa: String,
        path: Option<String>,
    },
    Io(String),
}

impl fmt::Display for ErrorEjecutar {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            ErrorEjecutar::NoEncontrado { programa, path } => {
                write!(f, "no se encontró el programa {programa}")?;
                if let Some(path) = path {
                    write!(f, " (busqué en PATH: {path})")?;
                }
                Ok(())
            }
            ErrorEjecutar::Io(d) => write!(f, "no se pudo lanzar el programa: {d}"),
        }
    }
}

impl std::error::Error for ErrorEjecutar {}

/// Si `c` es una carpeta que se puede leer: la ilegible (`chmod 000` en ella misma) cuenta como `is_dir`, pero su
/// instalación no se puede actualizar y «Actualizar» saldría para siempre. Solo vale para carpetas de proyecto:
/// el paso se prueba con su `settings.local.json`.
fn carpeta_legible(c: &Path) -> bool {
    if !c.is_dir() {
        return false;
    }
    if std::fs::read_dir(c).is_ok() {
        return true;
    }
    // Una carpeta `--x` no se lista, pero deja llegar a `settings.local.json`: solo la que niega también el paso
    // (`chmod 000`) es ilegible.
    !matches!(
        std::fs::symlink_metadata(c.join("settings.local.json")),
        Err(e) if e.kind() == ErrorKind::PermissionDenied
    )
}

pub trait Ejecutor {
    /// Cómo se comprueba que la carpeta de un proyecto está al leer el estado del Mod; los tests lo cambian por una que
    /// no contesta.
    fn comprobador_de_carpetas(&self) -> fn(&Path) -> bool {
        carpeta_legible
    }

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

    /// Como [`Ejecutor::ejecutar_con_plazo`], desde `carpeta` en vez de la carpeta personal. Por defecto la ignora:
    /// los dobles no lanzan procesos.
    fn ejecutar_en(
        &self,
        carpeta: &Path,
        programa: &str,
        args: &[&str],
        plazo: Duration,
    ) -> Result<Option<Salida>, ErrorEjecutar> {
        let _ = carpeta;
        self.ejecutar_con_plazo(programa, args, plazo)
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
/// montaje porque arrancan en la carpeta personal o en la de un proyecto.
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

/// El `PATH` de las órdenes: el heredado con `<casa>/.local/bin` al final si falta. Es donde el instalador oficial de
/// Claude Code deja `claude`, y el escritorio (un AppImage abierto con doble clic en KDE o GNOME) no lo pone en el
/// `PATH`: solo lo hace el perfil de la shell. Sin esto, el Instalador abierto desde el escritorio no encuentra
/// `claude` aunque en la terminal sí esté. Sin `PATH` heredado, `None`: no se toca.
fn path_de_ordenes(heredado: Option<OsString>, casa: Option<&Path>) -> Option<OsString> {
    // Sin `PATH` heredado no se pone ninguno: el sistema usa el suyo por defecto, donde están `git`, `sh`…
    let mut rutas: Vec<PathBuf> = std::env::split_paths(heredado.as_deref()?).collect();
    if let Some(local) = casa.map(|c| c.join(".local").join("bin"))
        && !rutas.contains(&local)
    {
        rutas.push(local);
    }
    std::env::join_paths(rutas).ok().or(heredado)
}

/// La orden lista para lanzar: entradas y salidas en tubos, `path` (el de [`path_de_ordenes`], ya calculado), la
/// carpeta de [`carpeta_de_trabajo`], sin pedir credenciales a `git` y en su propio grupo.
fn preparar(
    programa: &str,
    args: &[&str],
    casa: Option<OsString>,
    path: Option<OsString>,
) -> Command {
    let mut orden = Command::new(programa);
    orden
        .args(args)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    // Con `PATH` cambiado en la orden, `Command` busca el programa en ese `PATH`, no en el del Instalador.
    if let Some(path) = path {
        orden.env("PATH", path);
    }
    orden.current_dir(carpeta_de_trabajo(casa));
    // Un `git` que pidiera credenciales desde un grupo en segundo plano se pararía hasta agotar el plazo.
    orden.env("GIT_TERMINAL_PROMPT", "0");
    // Su propio grupo, para pararlo con lo que lance.
    #[cfg(unix)]
    std::os::unix::process::CommandExt::process_group(&mut orden, 0);
    orden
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
/// personal (o la que se dé a [`Ejecutor::ejecutar_en`]); [`matar_hijos`] los para.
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
        carpeta: Option<&Path>,
    ) -> Result<Option<Salida>, ErrorEjecutar> {
        if CERRADO.load(Ordering::SeqCst) {
            return Err(ErrorEjecutar::Io("la ventana se cerró".into()));
        }
        let casa = std::env::var_os(if cfg!(windows) { "USERPROFILE" } else { "HOME" });
        // El mismo `PATH` que usa la orden, para decir dónde se buscó si no se encuentra.
        let path_orden = path_de_ordenes(std::env::var_os("PATH"), casa.as_deref().map(Path::new));
        let path_buscado = path_orden
            .as_ref()
            .map(|p| p.to_string_lossy().into_owned());
        let error = |e: std::io::Error| {
            if e.kind() == ErrorKind::NotFound {
                ErrorEjecutar::NoEncontrado {
                    programa: programa.to_string(),
                    path: path_buscado.clone(),
                }
            } else {
                ErrorEjecutar::Io(e.to_string())
            }
        };
        let mut orden = preparar(programa, args, casa, path_orden);
        if let Some(carpeta) = carpeta {
            orden.current_dir(carpeta);
        }
        let mut hijo = orden.spawn().map_err(error)?;
        // Se escribe desde otro hilo y se cierra la entrada: con entradas grandes, escribir y leer a la vez
        // evita que el hijo se bloquee con la salida llena.
        let mut stdin = hijo.stdin.take().expect("stdin con pipe");
        let datos = entrada.to_string();
        let escritor = std::thread::spawn(move || match stdin.write_all(datos.as_bytes()) {
            // Un hijo que cierra la entrada antes de tiempo (`BrokenPipe`) no es un error nuestro.
            Err(e) if e.kind() != ErrorKind::BrokenPipe => Err(e),
            _ => Ok(()),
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
        // Con el hijo ya fuera, el escritor acaba en cuanto se rompe el tubo: se espera un poco por su resultado.
        // Solo un nieto que mantenga abierta la entrada lo deja bloqueado, y entonces no se espera más.
        while !escritor.is_finished() && Instant::now() < limite {
            std::thread::sleep(PASO_ESPERA);
        }
        if escritor.is_finished() {
            let fallo = match escritor.join() {
                Ok(Ok(())) => None,
                Ok(Err(e)) => Some(format!("entrada estándar: {e}")),
                Err(_) => Some("falló el hilo de la entrada".to_string()),
            };
            // Una orden que acabó bien ya hizo su trabajo: su salida no se tira por un fallo al escribirle.
            if let Some(fallo) = fallo
                && !estado.success()
            {
                return Err(ErrorEjecutar::Io(fallo));
            }
        }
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
        Ok(Self::lanzar(programa, args, entrada, None, None)?.expect("sin plazo no se para"))
    }

    fn ejecutar_con_plazo(
        &self,
        programa: &str,
        args: &[&str],
        plazo: Duration,
    ) -> Result<Option<Salida>, ErrorEjecutar> {
        Self::lanzar(programa, args, "", Some(plazo), None)
    }

    fn ejecutar_en(
        &self,
        carpeta: &Path,
        programa: &str,
        args: &[&str],
        plazo: Duration,
    ) -> Result<Option<Salida>, ErrorEjecutar> {
        Self::lanzar(programa, args, "", Some(plazo), Some(carpeta))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[cfg(unix)]
    #[test]
    fn una_carpeta_ilegible_no_cuenta_como_carpeta() {
        use std::os::unix::fs::PermissionsExt;
        struct Sin;
        impl Ejecutor for Sin {
            fn ejecutar_con_entrada(
                &self,
                _: &str,
                _: &[&str],
                _: &str,
            ) -> Result<Salida, ErrorEjecutar> {
                unreachable!()
            }
        }
        let dir = tempfile::tempdir().unwrap();
        let comprobar = Sin.comprobador_de_carpetas();
        assert!(comprobar(dir.path()), "una carpeta legible cuenta");
        let modo = |m| std::fs::set_permissions(dir.path(), std::fs::Permissions::from_mode(m));
        modo(0o000).unwrap();
        if std::fs::read_dir(dir.path()).is_ok() {
            // root salta los permisos: la carpeta sigue legible y no hay nada que comprobar
            modo(0o700).unwrap();
            eprintln!("se salta: el usuario puede leer una carpeta con chmod 000 (¿root?)");
            return;
        }
        let ilegible = comprobar(dir.path());
        modo(0o700).unwrap();
        assert!(
            !ilegible,
            "una carpeta con chmod 000 no se puede actualizar"
        );
    }

    #[cfg(unix)]
    #[test]
    fn una_carpeta_sin_lectura_pero_con_paso_cuenta_como_carpeta() {
        use std::os::unix::fs::PermissionsExt;
        let dir = tempfile::tempdir().unwrap();
        std::fs::write(dir.path().join("settings.local.json"), "{}").unwrap();
        let modo = |m| std::fs::set_permissions(dir.path(), std::fs::Permissions::from_mode(m));
        modo(0o100).unwrap();
        let legible = carpeta_legible(dir.path());
        modo(0o700).unwrap();
        assert!(legible, "una carpeta --x deja leer su settings.local.json");
    }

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
    fn el_path_de_las_ordenes_lleva_la_carpeta_local_de_la_casa() {
        let casa = Path::new("/casa/gv");
        let local = casa.join(".local").join("bin");
        let unir = |r: &[&Path]| std::env::join_paths(r).unwrap();
        // Desde el escritorio: el `PATH` no la tiene y se añade al final, sin quitar nada.
        assert_eq!(
            path_de_ordenes(Some(unir(&[Path::new("/usr/bin")])), Some(casa)),
            Some(unir(&[Path::new("/usr/bin"), &local]))
        );
        // Desde una terminal que ya la tiene: igual que estaba, sin repetirla.
        let con_local = unir(&[&local, Path::new("/usr/bin")]);
        assert_eq!(
            path_de_ordenes(Some(con_local.clone()), Some(casa)),
            Some(con_local)
        );
        // Sin `PATH` heredado, no se toca (el sistema usa el suyo); sin casa, el heredado tal cual.
        assert_eq!(path_de_ordenes(None, Some(casa)), None);
        assert_eq!(
            path_de_ordenes(Some(unir(&[Path::new("/usr/bin")])), None),
            Some(unir(&[Path::new("/usr/bin")]))
        );
    }

    #[cfg(unix)]
    #[test]
    fn encuentra_un_programa_que_solo_esta_en_la_carpeta_local() {
        // Un enlace a `sh` y no un script escrito aquí: otro test que lance un proceso mientras el script sigue
        // abierto para escribir haría fallar su ejecución con «Text file busy». No a `echo`: en Ubuntu puede ser un
        // binario multiuso (uutils) que elige qué hacer por el nombre con que se le llama.
        let casa = tempfile::tempdir().unwrap();
        let bin = casa.path().join(".local").join("bin");
        std::fs::create_dir_all(&bin).unwrap();
        std::os::unix::fs::symlink("/bin/sh", bin.join("gvterm-solo-local")).unwrap();
        let salida = preparar(
            "gvterm-solo-local",
            &["-c", "echo local"],
            Some(casa.path().as_os_str().to_owned()),
            path_de_ordenes(Some("/gvterm/sin/nada".into()), Some(casa.path())),
        )
        .output()
        .unwrap();
        assert_eq!(String::from_utf8_lossy(&salida.stdout), "local\n");
    }

    #[test]
    fn programa_inexistente_da_no_encontrado() {
        let r = EjecutorSistema.ejecutar("gvterm-programa-que-no-existe", &[]);
        match r {
            Err(ErrorEjecutar::NoEncontrado { programa, path }) => {
                assert_eq!(programa, "gvterm-programa-que-no-existe");
                // El `PATH` buscado es el de las órdenes: el heredado, con `~/.local/bin`.
                let casa = std::env::var_os(if cfg!(windows) { "USERPROFILE" } else { "HOME" });
                let esperado =
                    path_de_ordenes(std::env::var_os("PATH"), casa.as_deref().map(Path::new))
                        .map(|p| p.to_string_lossy().into_owned());
                assert_eq!(path, esperado);
            }
            otro => panic!("resultado inesperado: {otro:?}"),
        }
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
