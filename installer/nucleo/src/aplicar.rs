//! Aplicar y quitar el Tema de terminal en cada Emulador, con copia de seguridad.
//!
//! El orden es siempre el mismo: primero se lee y se valida la configuración existente y se calcula todo lo que se
//! va a escribir (sin tocar el disco); luego se guarda la copia de cada archivo; por último se escribe.

use crate::copias::Copia;
use crate::emuladores::{Detectado, Emulador};
use crate::rutas::Rutas;
use crate::temas::{self, Modo};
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
        otro @ (Emulador::GnomeTerminal | Emulador::WindowsTerminal) => {
            Err(ErrorTema::NoSoportado(otro))
        }
    }
}

fn escribir(c: &Cambio) -> Result<(), ErrorTema> {
    if let Some(padre) = c.ruta.parent() {
        fs::create_dir_all(padre).map_err(io(padre))?;
    }
    fs::write(&c.ruta, &c.contenido).map_err(io(&c.ruta))
}

/// Copia el Tema al Emulador y lo deja activo. Aplicarlo otra vez, con el mismo modo o con el otro, no duplica nada.
pub fn aplicar(det: &Detectado, modo: Modo, rutas: &Rutas) -> Result<(), ErrorTema> {
    let cambios = preparar(det, modo)?;
    let mut copia = Copia::abrir(det, rutas)?;
    for c in &cambios {
        copia.guardar(&c.ruta)?;
    }
    cambios.iter().try_for_each(escribir)
}

/// Devuelve los archivos del Emulador a como estaban antes de la primera aplicación. `false` si no había copia.
pub fn quitar(det: &Detectado, rutas: &Rutas) -> Result<bool, ErrorTema> {
    Copia::abrir(det, rutas)?.restaurar()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::emuladores::Instalacion;
    use std::collections::BTreeMap;
    use tempfile::TempDir;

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

            aplicar(&det, Modo::Oscuro, &e.rutas).unwrap();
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
            aplicar(&det, Modo::Oscuro, &e.rutas).unwrap();
            assert_eq!(foto(&e.raiz), tras_una);

            // El otro modo: una sola activa, sin duplicados, y la otra configuración sigue.
            aplicar(&det, Modo::Claro, &e.rutas).unwrap();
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
            aplicar(&det, Modo::Oscuro, &e.rutas).unwrap();
            assert_eq!(texto(&conf), t1);

            assert!(quitar(&det, &e.rutas).unwrap());
            assert_eq!(foto(&e.raiz), antes, "con_previa={con_previa}");
            assert!(
                !e.rutas
                    .datos
                    .join("copias")
                    .join(crate::copias::clave(&det))
                    .exists()
            );
            // Ya no hay copia.
            assert!(!quitar(&det, &e.rutas).unwrap());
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
    fn alacritty_crea_general_e_import_si_faltan() {
        let e = entorno();
        let det = detectado(&e, Emulador::Alacritty);
        let conf = det.config.join("alacritty/alacritty.toml");
        escribir_previo(&conf, "[general]\nlive_config_reload = true\n");
        aplicar(&det, Modo::Claro, &e.rutas).unwrap();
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
        let err = aplicar(&det, Modo::Oscuro, &e.rutas).unwrap_err();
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
        let err = aplicar(&det, Modo::Oscuro, &e.rutas).unwrap_err();
        assert!(matches!(err, ErrorTema::ConfigIlegible { .. }), "{err:?}");
        assert!(!e.rutas.datos.exists());
    }

    #[test]
    fn ghostty_prefiere_config_ghostty_si_existe() {
        let e = entorno();
        let det = detectado(&e, Emulador::Ghostty);
        let nuevo = det.config.join("ghostty/config.ghostty");
        escribir_previo(&nuevo, "font-size = 9\n");
        aplicar(&det, Modo::Claro, &e.rutas).unwrap();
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
        aplicar(&det, Modo::Oscuro, &e.rutas).unwrap();
        let t = texto(&det.config.join("ghostty/config"));
        assert_eq!(t, "theme = Mio\ntheme = Galivelop Dark\n");
    }

    #[test]
    fn la_copia_original_se_conserva_tras_otra_aplicacion() {
        let e = entorno();
        let det = detectado(&e, Emulador::Kitty);
        let conf = det.config.join("kitty/kitty.conf");
        escribir_previo(&conf, "original\n");
        aplicar(&det, Modo::Oscuro, &e.rutas).unwrap();
        aplicar(&det, Modo::Claro, &e.rutas).unwrap();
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
    fn gnome_terminal_y_windows_terminal_no_estan_soportados() {
        let e = entorno();
        for em in [Emulador::GnomeTerminal, Emulador::WindowsTerminal] {
            let det = detectado(&e, em);
            let err = aplicar(&det, Modo::Oscuro, &e.rutas).unwrap_err();
            assert_eq!(err, ErrorTema::NoSoportado(em));
            assert!(err.to_string().contains(em.nombre()));
        }
        assert!(!e.rutas.datos.exists());
    }

    #[test]
    fn quitar_sin_copia_devuelve_false() {
        let e = entorno();
        let det = detectado(&e, Emulador::Kitty);
        assert!(!quitar(&det, &e.rutas).unwrap());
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
        let err = aplicar(&det, Modo::Oscuro, &e.rutas).unwrap_err();
        assert!(matches!(err, ErrorTema::ConfigIlegible { .. }), "{err:?}");
        assert!(!det.config.join("kitty").exists());
    }
}
