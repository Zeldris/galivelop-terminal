//! Las órdenes `claude` del Mod: sin `git` (H1) y colgadas (H12).

use std::cell::RefCell;
use std::collections::VecDeque;
use std::path::{Path, PathBuf};
use std::time::Duration;
#[cfg(unix)]
use std::time::Instant;

use gvterm_nucleo::acciones;
#[cfg(unix)]
use gvterm_nucleo::ejecutor::EjecutorSistema;
use gvterm_nucleo::ejecutor::{Ejecutor, ErrorEjecutar, Salida};

/// Responde por orden; `None` es una orden `claude` que no acaba a tiempo, o un `git` que no está.
struct Falso(RefCell<VecDeque<Option<Salida>>>);

impl Falso {
    fn new(respuestas: Vec<Option<Salida>>) -> Self {
        Falso(RefCell::new(respuestas.into()))
    }
    fn siguiente(&self) -> Option<Salida> {
        self.0.borrow_mut().pop_front().expect("orden no esperada")
    }
}

impl Ejecutor for Falso {
    fn ejecutar_con_entrada(
        &self,
        programa: &str,
        _: &[&str],
        _: &str,
    ) -> Result<Salida, ErrorEjecutar> {
        if programa == "git" {
            return self.siguiente().ok_or(ErrorEjecutar::NoEncontrado {
                programa: "git".into(),
                path: None,
            });
        }
        // Sin plazo, una orden colgada lo estaría para siempre.
        Ok(self.siguiente().expect("una orden claude sin plazo"))
    }

    fn ejecutar_con_plazo(
        &self,
        _: &str,
        _: &[&str],
        _: Duration,
    ) -> Result<Option<Salida>, ErrorEjecutar> {
        Ok(self.siguiente())
    }
}

fn salida(codigo: i32, stdout: &str, stderr: &str) -> Option<Salida> {
    Some(Salida {
        codigo: Some(codigo),
        stdout: stdout.into(),
        stderr: stderr.into(),
    })
}

const MARKETPLACE_ANADIDO: &str = r#"[{"name":"gvterm","source":"github","repo":"Zeldris/galivelop-terminal","installLocation":"/casa/mkt"}]"#;

#[test]
fn sin_git_da_un_resumen_y_el_detalle_recortado() {
    // Como lo vio H1: la línea entera de `git -c …`, repetida para el intento por SSH.
    let intento = format!(
        "Command failed: git -c {}clone https://github.com/x.git\n/bin/sh: 1: git: not found\n",
        "core.x=y ".repeat(40)
    );
    let ej = Falso::new(vec![
        salida(0, MARKETPLACE_ANADIDO, ""),
        salida(1, "", &format!("{intento}{intento}")),
        // `git --version` no arranca.
        None,
    ]);
    let e = acciones::instalar_mod(&ej).resultado.unwrap_err();
    assert_eq!(e.tipo, "sin_git", "{}", e.mensaje);
    assert!(e.mensaje.contains("no encuentra git"), "{}", e.mensaje);
    assert!(e.mensaje.chars().count() < 320, "{}", e.mensaje);
    assert!(e.mensaje.ends_with('…'), "{}", e.mensaje);
}

#[test]
fn sin_git_tambien_si_el_aviso_va_a_la_salida_estandar() {
    let ej = Falso::new(vec![
        salida(0, MARKETPLACE_ANADIDO, ""),
        salida(1, "Error: spawn git ENOENT", "aviso: algo más"),
        None,
    ]);
    let e = acciones::instalar_mod(&ej).resultado.unwrap_err();
    assert_eq!(e.tipo, "sin_git", "{}", e.mensaje);
}

#[test]
fn con_git_instalado_un_enoent_es_otra_orden_fallida() {
    // Node da `spawn git ENOENT` también si falta la carpeta del clon.
    let ej = Falso::new(vec![
        salida(0, MARKETPLACE_ANADIDO, ""),
        salida(1, "", "Error: spawn git ENOENT"),
        salida(0, "git version 2.44.0", ""),
    ]);
    let e = acciones::instalar_mod(&ej).resultado.unwrap_err();
    assert_eq!(e.tipo, "orden_fallida", "{}", e.mensaje);
    assert!(e.mensaje.contains("spawn git ENOENT"), "{}", e.mensaje);
}

#[cfg(unix)]
#[test]
fn un_nieto_con_la_salida_abierta_no_hace_perder_lo_leido() {
    let antes = Instant::now();
    let s = EjecutorSistema
        .ejecutar("sh", &["-c", "echo hola; sleep 5 &"])
        .unwrap();
    assert_eq!(s.stdout.trim(), "hola");
    assert_eq!(s.codigo, Some(0));
    assert!(
        antes.elapsed() < Duration::from_secs(4),
        "{:?}",
        antes.elapsed()
    );
}

#[cfg(unix)]
#[test]
fn git_no_pide_credenciales_por_la_terminal() {
    let s = EjecutorSistema
        .ejecutar("sh", &["-c", "echo $GIT_TERMINAL_PROMPT"])
        .unwrap();
    assert_eq!(s.stdout.trim(), "0");
}

#[test]
fn otra_orden_fallida_tambien_recorta_su_detalle() {
    let larga = "fatal: repository not found\n".repeat(30);
    let ej = Falso::new(vec![
        salida(
            0,
            r#"[{"name":"gvterm","source":"github","repo":"Zeldris/galivelop-terminal","installLocation":"/x"}]"#,
            "",
        ),
        salida(0, "[]", ""),
        salida(1, "", &larga),
    ]);
    let e = acciones::actualizar_mod(&ej).resultado.unwrap_err();
    assert_eq!(e.tipo, "orden_fallida");
    assert!(e.mensaje.contains("repository not found"), "{}", e.mensaje);
    assert!(e.mensaje.chars().count() < 320, "{}", e.mensaje);
}

#[test]
fn una_orden_claude_colgada_da_plazo_agotado() {
    let ej = Falso::new(vec![
        salida(
            0,
            r#"[{"name":"gvterm","source":"github","repo":"Zeldris/galivelop-terminal","installLocation":"/x"}]"#,
            "",
        ),
        salida(0, "[]", ""),
        None,
    ]);
    let e = acciones::actualizar_mod(&ej).resultado.unwrap_err();
    assert_eq!(e.tipo, "plazo_agotado");
    assert_eq!(
        e.mensaje,
        "`claude plugin update gvterm@gvterm` no acabó en 300 s y se paró"
    );
    // La lectura del estado también tiene plazo.
    let e = acciones::estado_mod(&Falso::new(vec![None])).unwrap_err();
    assert_eq!(e.tipo, "plazo_agotado");
    assert!(e.mensaje.contains("no acabó en 60 s"), "{}", e.mensaje);
}

#[cfg(unix)]
#[test]
fn una_orden_que_pasa_del_plazo_se_para_con_lo_que_lanzo() {
    let antes = Instant::now();
    // El nieto (`sleep` en segundo plano) tiene los tubos abiertos: se para con el grupo.
    let r = EjecutorSistema.ejecutar_con_plazo(
        "sh",
        &["-c", "sleep 30 & sleep 30"],
        Duration::from_millis(300),
    );
    assert_eq!(r, Ok(None));
    assert!(
        antes.elapsed() < Duration::from_secs(5),
        "{:?}",
        antes.elapsed()
    );
    // Dentro del plazo, la salida llega entera.
    let s = EjecutorSistema
        .ejecutar_con_plazo("sh", &["-c", "echo hola"], Duration::from_secs(30))
        .unwrap()
        .unwrap();
    assert_eq!(s.stdout.trim(), "hola");
}

#[cfg(unix)]
#[test]
fn las_ordenes_arrancan_en_la_carpeta_personal() {
    let s = EjecutorSistema.ejecutar("sh", &["-c", "pwd -P"]).unwrap();
    let casa = std::fs::canonicalize(std::env::var_os("HOME").unwrap()).unwrap();
    assert_eq!(std::path::Path::new(s.stdout.trim()), casa);
}

/// El estado del Mod con un clon del marketplace cuyo `plugin.json` tiene `contenido` (`None`: no está).
fn estado_con_plugin_json(
    contenido: Option<&str>,
) -> Result<gvterm_nucleo::plugin::EstadoMod, acciones::ErrorComando> {
    let clon = tempfile::tempdir().unwrap();
    if let Some(contenido) = contenido {
        let carpeta = clon.path().join("mod").join(".claude-plugin");
        std::fs::create_dir_all(&carpeta).unwrap();
        std::fs::write(carpeta.join("plugin.json"), contenido).unwrap();
    }
    let marketplace = format!(
        r#"[{{"name":"gvterm","source":"github","repo":"Zeldris/galivelop-terminal","installLocation":{}}}]"#,
        serde_json::to_string(clon.path().to_str().unwrap()).unwrap()
    );
    let disponibles = r#"{"available":[{"pluginId":"gvterm@gvterm","source":"./mod"}]}"#;
    acciones::estado_mod(&Falso::new(vec![
        salida(0, "[]", ""),
        salida(0, &marketplace, ""),
        salida(0, &marketplace, ""),
        salida(0, "", ""),
        salida(0, disponibles, ""),
        salida(0, &marketplace, ""),
    ]))
}

#[test]
fn un_plugin_json_ilegible_o_roto_es_un_error_con_su_ruta() {
    for (contenido, tipo) in [(None, "io"), (Some("{ roto"), "json_invalido")] {
        let e = estado_con_plugin_json(contenido).unwrap_err();
        assert_eq!(e.tipo, tipo, "{}", e.mensaje);
        assert!(e.mensaje.contains("plugin.json"), "{}", e.mensaje);
    }
}

#[test]
fn un_plugin_json_sin_version_es_no_publicada() {
    assert_eq!(
        estado_con_plugin_json(Some(r#"{"name":"gvterm"}"#)),
        Ok(gvterm_nucleo::plugin::EstadoMod::SinInstalar { publicada: None })
    );
}

/// Responde a `claude` con la lista dada y apunta cada orden con su carpeta; `falla` es el comienzo de la orden que
/// falla y su carpeta. Quitado el marketplace, ya no lo lista.
struct Apunta {
    lista: String,
    /// El marketplace es ya el de GitHub; si no, uno de carpeta, que se sustituye.
    de_github: bool,
    falla: Vec<(&'static str, Option<PathBuf>)>,
    /// Carpeta en la que no arranca ninguna orden.
    no_arranca: Option<PathBuf>,
    ordenes: RefCell<Vec<(Option<PathBuf>, String)>>,
}

impl Apunta {
    fn new(lista: &serde_json::Value) -> Self {
        Apunta {
            lista: lista.to_string(),
            de_github: false,
            falla: Vec::new(),
            no_arranca: None,
            ordenes: RefCell::default(),
        }
    }

    fn responder(&self, carpeta: Option<&Path>, args: &[&str]) -> Option<Salida> {
        let orden = args.join(" ");
        let carpeta = carpeta.map(Path::to_path_buf);
        let quitado = self
            .ordenes
            .borrow()
            .iter()
            .any(|(_, o)| o == "plugin marketplace remove gvterm");
        self.ordenes
            .borrow_mut()
            .push((carpeta.clone(), orden.clone()));
        if self
            .falla
            .iter()
            .any(|(comienzo, donde)| orden.starts_with(comienzo) && *donde == carpeta)
        {
            return salida(1, "", "fallo de prueba");
        }
        match orden.as_str() {
            "plugin marketplace list --json" if quitado => salida(0, "[]", ""),
            "plugin marketplace list --json" if self.de_github => {
                salida(0, MARKETPLACE_ANADIDO, "")
            }
            "plugin marketplace list --json" => salida(
                0,
                r#"[{"name":"gvterm","source":"directory","path":"/casa/viejo"}]"#,
                "",
            ),
            "plugin list --json" => salida(0, &self.lista, ""),
            _ => salida(0, "", ""),
        }
    }

    /// Las órdenes que instalan, desactivan o actualizan.
    fn repuestas(&self) -> Vec<(Option<PathBuf>, String)> {
        self.ordenes
            .borrow()
            .iter()
            .filter(|(_, o)| {
                ["plugin install", "plugin disable", "plugin update "]
                    .iter()
                    .any(|c| o.starts_with(c))
            })
            .cloned()
            .collect()
    }
}

impl Ejecutor for Apunta {
    fn ejecutar_con_entrada(
        &self,
        _: &str,
        args: &[&str],
        _: &str,
    ) -> Result<Salida, ErrorEjecutar> {
        Ok(self.responder(None, args).unwrap())
    }

    fn ejecutar_con_plazo(
        &self,
        _: &str,
        args: &[&str],
        _: Duration,
    ) -> Result<Option<Salida>, ErrorEjecutar> {
        Ok(self.responder(None, args))
    }

    fn ejecutar_en(
        &self,
        carpeta: &Path,
        _: &str,
        args: &[&str],
        _: Duration,
    ) -> Result<Option<Salida>, ErrorEjecutar> {
        let salida = self.responder(Some(carpeta), args);
        if self.no_arranca.as_deref() == Some(carpeta) {
            return Err(ErrorEjecutar::Io("no es una carpeta".into()));
        }
        Ok(salida)
    }
}

/// Un proyecto con sus ajustes: `(archivo, activo)`.
fn proyecto(ajustes: &[(&str, bool)]) -> tempfile::TempDir {
    let dir = tempfile::tempdir().unwrap();
    std::fs::create_dir_all(dir.path().join(".claude")).unwrap();
    for (archivo, activo) in ajustes {
        std::fs::write(
            dir.path().join(".claude").join(archivo),
            format!(r#"{{"enabledPlugins":{{"gvterm@gvterm":{activo}}}}}"#),
        )
        .unwrap();
    }
    dir
}

/// Como lo da `plugin list --json`: `enabled` es el de la carpeta desde la que se lista, no el de la entrada.
fn entrada(ambito: &str, carpeta: Option<&Path>) -> serde_json::Value {
    let mut e = serde_json::json!({"id": "gvterm@gvterm", "scope": ambito, "enabled": false});
    if let Some(carpeta) = carpeta {
        e["projectPath"] = carpeta.to_str().unwrap().into();
    }
    e
}

fn en(carpeta: Option<&Path>, orden: &str) -> (Option<PathBuf>, String) {
    (carpeta.map(Path::to_path_buf), orden.to_string())
}

#[test]
fn sustituir_el_marketplace_repone_cada_instalacion_en_su_ambito() {
    let uno = proyecto(&[("settings.json", true), ("settings.local.json", false)]);
    let dos = proyecto(&[("settings.local.json", true)]);
    let (a, b) = (uno.path(), dos.path());
    let ej = Apunta::new(&serde_json::json!([
        entrada("user", None),
        entrada("project", Some(a)),
        entrada("local", Some(a)),
        entrada("local", Some(&b.join("ya-no-esta"))),
        entrada("local", Some(b)),
        entrada("managed", None),
    ]));
    acciones::actualizar_mod(&ej).resultado.unwrap();
    assert_eq!(
        ej.repuestas(),
        [
            en(None, "plugin install gvterm@gvterm"),
            en(None, "plugin disable gvterm@gvterm --scope user"),
            en(Some(a), "plugin install gvterm@gvterm --scope project"),
            en(Some(a), "plugin install gvterm@gvterm --scope local"),
            en(Some(a), "plugin disable gvterm@gvterm --scope local"),
            en(Some(b), "plugin install gvterm@gvterm --scope local"),
        ]
    );
}

#[test]
fn instalar_pone_el_de_usuario_si_solo_estaba_en_un_proyecto() {
    let uno = proyecto(&[("settings.json", false)]);
    let a = uno.path();
    let ej = Apunta::new(&serde_json::json!([entrada("project", Some(a))]));
    acciones::instalar_mod(&ej).resultado.unwrap();
    assert_eq!(
        ej.repuestas(),
        [
            en(Some(a), "plugin install gvterm@gvterm --scope project"),
            en(Some(a), "plugin disable gvterm@gvterm --scope project"),
            en(None, "plugin install gvterm@gvterm"),
        ]
    );
}

#[test]
fn si_falla_una_reinstalacion_se_reponen_las_demas_y_se_da_su_error() {
    let uno = proyecto(&[]);
    let a = uno.path();
    let mut ej = Apunta::new(&serde_json::json!([
        entrada("project", Some(a)),
        entrada("user", None),
    ]));
    ej.falla = vec![("plugin install", Some(a.to_path_buf()))];
    let e = acciones::actualizar_mod(&ej).resultado.unwrap_err();
    assert!(e.mensaje.contains("fallo de prueba"), "{}", e.mensaje);
    assert!(e.mensaje.contains("--scope project"), "{}", e.mensaje);
    let donde = format!("(en {})", a.display());
    assert!(e.mensaje.contains(&donde), "{}", e.mensaje);
    assert_eq!(
        ej.repuestas()[1..],
        [
            en(None, "plugin install gvterm@gvterm"),
            en(None, "plugin disable gvterm@gvterm --scope user"),
        ]
    );
}

#[test]
fn una_carpeta_que_no_se_puede_reponer_no_impide_instalar_el_de_usuario() {
    let uno = proyecto(&[]);
    let archivo = uno.path().join("es-un-archivo");
    std::fs::write(&archivo, "").unwrap();
    let lista = serde_json::json!([entrada("local", Some(&archivo))]);
    let donde = format!("--scope local (en {})", archivo.display());
    // Con el de `user` bien y con el de `user` fallando también.
    for falla_usuario in [false, true] {
        let mut ej = Apunta::new(&lista);
        ej.no_arranca = Some(archivo.clone());
        if falla_usuario {
            ej.falla = vec![("plugin install", None)];
        }
        let cambio = acciones::instalar_mod(&ej);
        assert_eq!(
            ej.repuestas(),
            [
                en(Some(&archivo), "plugin install gvterm@gvterm --scope local"),
                en(None, "plugin install gvterm@gvterm"),
            ]
        );
        assert_eq!(cambio.omitidas, Vec::<PathBuf>::new());
        let e = cambio.resultado.unwrap_err();
        // El de `user`, si falla, va delante y da el tipo; si no, el de la carpeta.
        let mut lineas = e.mensaje.lines();
        if falla_usuario {
            assert_eq!(e.tipo, "orden_fallida", "{}", e.mensaje);
            let usuario = lineas.next().unwrap();
            assert!(
                usuario.contains("`claude plugin install gvterm@gvterm`"),
                "{}",
                e.mensaje
            );
            assert!(usuario.contains("fallo de prueba"), "{}", e.mensaje);
        } else {
            assert_eq!(e.tipo, "io", "{}", e.mensaje);
        }
        let primera = lineas.next().unwrap();
        assert!(primera.contains(&donde), "{}", e.mensaje);
        assert!(primera.contains("no es una carpeta"), "{}", e.mensaje);
        assert_eq!(
            e.mensaje.contains("fallo de prueba"),
            falla_usuario,
            "{}",
            e.mensaje
        );
    }
}

#[test]
fn si_falla_el_add_se_reponen_todas_las_instalaciones() {
    let uno = proyecto(&[]);
    let a = uno.path();
    let mut ej = Apunta::new(&serde_json::json!([
        entrada("user", None),
        entrada("local", Some(a)),
    ]));
    ej.falla = vec![("plugin marketplace add Zeldris", None)];
    let e = acciones::actualizar_mod(&ej).resultado.unwrap_err();
    assert!(e.mensaje.contains("fallo de prueba"), "{}", e.mensaje);
    assert_eq!(
        ej.repuestas(),
        [
            en(None, "plugin install gvterm@gvterm"),
            en(None, "plugin disable gvterm@gvterm --scope user"),
            en(Some(a), "plugin install gvterm@gvterm --scope local"),
        ]
    );
}

#[test]
fn ejecutar_en_arranca_en_la_carpeta_dada() {
    let dir = tempfile::tempdir().unwrap();
    let s = gvterm_nucleo::ejecutor::EjecutorSistema
        .ejecutar_en(dir.path(), "git", &["init", "-q"], Duration::from_secs(60))
        .unwrap()
        .unwrap();
    assert!(s.exito(), "{}", s.stderr);
    assert!(dir.path().join(".git").is_dir());
}

#[test]
fn el_local_desactivado_se_lee_en_la_raiz_de_git() {
    // Instalado `local` desde una subcarpeta y desde la de un worktree: `claude` guarda los dos en la raíz principal.
    let repo = proyecto(&[("settings.local.json", false)]);
    let gitdir = repo.path().join(".git").join("worktrees").join("wt");
    std::fs::create_dir_all(&gitdir).unwrap();
    let sub = repo.path().join("sub");
    std::fs::create_dir_all(&sub).unwrap();
    let arbol = tempfile::tempdir().unwrap();
    std::fs::write(
        arbol.path().join(".git"),
        format!("gitdir: {}\n", gitdir.display()),
    )
    .unwrap();
    let ej = Apunta::new(&serde_json::json!([
        entrada("local", Some(&sub)),
        entrada("local", Some(arbol.path())),
        entrada("project", Some(&sub)),
    ]));
    acciones::actualizar_mod(&ej).resultado.unwrap();
    let w = arbol.path();
    assert_eq!(
        ej.repuestas(),
        [
            en(Some(&sub), "plugin install gvterm@gvterm --scope local"),
            en(Some(&sub), "plugin disable gvterm@gvterm --scope local"),
            en(Some(w), "plugin install gvterm@gvterm --scope local"),
            en(Some(w), "plugin disable gvterm@gvterm --scope local"),
            en(Some(&sub), "plugin install gvterm@gvterm --scope project"),
        ]
    );
}

#[test]
fn actualizar_actualiza_cada_instalacion_en_su_ambito() {
    let uno = proyecto(&[]);
    let a = uno.path();
    let mut ej = Apunta::new(&serde_json::json!([
        entrada("local", Some(a)),
        entrada("user", None),
        entrada("project", Some(&a.join("ya-no-esta"))),
    ]));
    ej.de_github = true;
    ej.falla = vec![("plugin update", Some(a.to_path_buf()))];
    let e = acciones::actualizar_mod(&ej).resultado.unwrap_err();
    let donde = format!("--scope local (en {})", a.display());
    assert!(e.mensaje.contains(&donde), "{}", e.mensaje);
    assert_eq!(
        ej.repuestas(),
        [
            en(Some(a), "plugin update gvterm@gvterm --scope local"),
            en(None, "plugin update gvterm@gvterm --scope user"),
        ]
    );
}

#[test]
fn las_carpetas_que_no_existen_se_devuelven_acabe_bien_o_mal() {
    let uno = proyecto(&[]);
    let a = uno.path();
    let (borrada, otra) = (a.join("ya-no-esta"), a.join("sin-montar"));
    let lista = serde_json::json!([
        entrada("user", None),
        entrada("project", Some(&borrada)),
        entrada("local", Some(&borrada)),
        entrada("local", Some(&otra)),
        entrada("managed", None),
    ]);
    let omitidas = vec![borrada.clone(), otra.clone()];
    // Sustituyendo el marketplace de carpeta y actualizando el de GitHub; con éxito y con fallo.
    for (de_github, orden) in [(false, "plugin install"), (true, "plugin update ")] {
        for falla in [false, true] {
            let mut ej = Apunta::new(&lista);
            ej.de_github = de_github;
            if falla {
                ej.falla = vec![(orden, None)];
            }
            let cambio = acciones::actualizar_mod(&ej);
            assert_eq!(cambio.omitidas, omitidas, "{de_github} {falla}");
            assert_eq!(cambio.resultado.is_err(), falla, "{de_github} {falla}");
        }
    }
    let cambio = acciones::instalar_mod(&Apunta::new(&lista));
    assert_eq!(cambio.omitidas, omitidas);
    cambio.resultado.unwrap();
}

#[test]
fn con_varias_ordenes_fallidas_se_ensenan_todas() {
    let uno = proyecto(&[]);
    let a = uno.path();
    let lista = serde_json::json!([entrada("local", Some(a)), entrada("user", None)]);
    let donde = format!("--scope local (en {})", a.display());
    // Al actualizar y al reponer.
    for (de_github, orden) in [(true, "plugin update "), (false, "plugin install")] {
        let mut ej = Apunta::new(&lista);
        ej.de_github = de_github;
        ej.falla = vec![(orden, Some(a.to_path_buf())), (orden, None)];
        let e = acciones::actualizar_mod(&ej).resultado.unwrap_err();
        assert_eq!(e.tipo, "orden_fallida", "{}", e.mensaje);
        assert_eq!(
            e.mensaje.matches("fallo de prueba").count(),
            2,
            "{}",
            e.mensaje
        );
        assert!(e.mensaje.contains(&donde), "{}", e.mensaje);
    }
    // Si falla el `add` y luego la reposición, salen los dos con el del `add` delante.
    let mut ej = Apunta::new(&lista);
    ej.falla = vec![
        ("plugin marketplace add Zeldris", None),
        ("plugin install", None),
    ];
    let e = acciones::actualizar_mod(&ej).resultado.unwrap_err();
    assert!(
        e.mensaje
            .starts_with("la orden `claude plugin marketplace add"),
        "{}",
        e.mensaje
    );
    assert!(
        e.mensaje.contains("`claude plugin install gvterm@gvterm`"),
        "{}",
        e.mensaje
    );
}

#[test]
fn el_tipo_de_varios_fallos_es_el_del_primero() {
    let ej = Falso::new(vec![
        salida(0, MARKETPLACE_ANADIDO, ""),
        salida(
            0,
            r#"[{"id":"gvterm@gvterm","scope":"user"},{"id":"gvterm@gvterm","scope":"user"}]"#,
            "",
        ),
        None,
        salida(1, "", "otro fallo"),
    ]);
    // `actualizar` mira el marketplace una vez antes de listar.
    let e = acciones::actualizar_mod(&ej).resultado.unwrap_err();
    assert_eq!(e.tipo, "plazo_agotado", "{}", e.mensaje);
    assert!(e.mensaje.contains("otro fallo"), "{}", e.mensaje);
}

#[test]
fn con_muchos_fallos_el_mensaje_tiene_tope_y_dice_cuantos_faltan() {
    let uno = proyecto(&[]);
    let carpetas: Vec<PathBuf> = (0..20).map(|n| uno.path().join(format!("p{n}"))).collect();
    for c in &carpetas {
        std::fs::create_dir(c).unwrap();
    }
    let lista: Vec<_> = carpetas.iter().map(|c| entrada("local", Some(c))).collect();
    let mut ej = Apunta::new(&lista.into());
    ej.de_github = true;
    ej.falla = carpetas
        .iter()
        .map(|c| ("plugin update", Some(c.clone())))
        .collect();
    let e = acciones::actualizar_mod(&ej).resultado.unwrap_err();
    assert_eq!(
        e.mensaje.matches("fallo de prueba").count(),
        3,
        "{}",
        e.mensaje
    );
    assert!(e.mensaje.contains("\n(+17):\n"), "{}", e.mensaje);
    // Las 20 se intentan, aunque solo se escriban tres.
    assert_eq!(ej.repuestas().len(), 20);
    // Tres mensajes, la cuenta y una línea por cada carpeta sin mensaje.
    assert_eq!(e.mensaje.lines().count(), 3 + 1 + 17, "{}", e.mensaje);
    for c in &carpetas {
        let c = c.display().to_string();
        let nombrada = |l: &str| l == c || l.contains(&format!("(en {c})"));
        assert!(e.mensaje.lines().any(nombrada), "{c}: {}", e.mensaje);
    }
}

#[test]
fn si_no_se_puede_listar_el_marketplace_al_reponer_se_dice_y_se_repone() {
    let ej = Falso::new(vec![
        salida(
            0,
            r#"[{"name":"gvterm","source":"directory","path":"/casa/viejo"}]"#,
            "",
        ),
        salida(0, r#"[{"id":"gvterm@gvterm","scope":"user"}]"#, ""),
        salida(0, "", ""),
        salida(1, "", "sin red"),
        salida(1, "", "lista rota"),
        salida(0, "", ""),
        salida(0, "", ""),
    ]);
    let e = acciones::actualizar_mod(&ej).resultado.unwrap_err();
    assert!(e.mensaje.contains("sin red"), "{}", e.mensaje);
    assert!(
        e.mensaje
            .contains("`claude plugin marketplace list --json`"),
        "{}",
        e.mensaje
    );
    assert!(e.mensaje.contains("lista rota"), "{}", e.mensaje);
    assert!(ej.0.borrow().is_empty(), "no se repuso");
}

#[test]
fn una_ruta_que_esta_pero_no_es_carpeta_no_se_da_por_borrada() {
    let uno = proyecto(&[]);
    let archivo = uno.path().join("es-un-archivo");
    std::fs::write(&archivo, "").unwrap();
    let mut ej = Apunta::new(&serde_json::json!([entrada("local", Some(&archivo))]));
    ej.de_github = true;
    ej.no_arranca = Some(archivo.clone());
    let cambio = acciones::actualizar_mod(&ej);
    assert_eq!(cambio.omitidas, Vec::<PathBuf>::new());
    let e = cambio.resultado.unwrap_err();
    let donde = format!("--scope local (en {})", archivo.display());
    assert!(e.mensaje.contains(&donde), "{}", e.mensaje);
    assert!(e.mensaje.contains("no es una carpeta"), "{}", e.mensaje);
    // Con el ejecutor de verdad es un error de entrada y salida, no «no se encontró el programa».
    let real = gvterm_nucleo::ejecutor::EjecutorSistema.ejecutar_en(
        &archivo,
        "git",
        &["--version"],
        Duration::from_secs(60),
    );
    assert!(matches!(real, Err(ErrorEjecutar::Io(_))), "{real:?}");
}

#[cfg(unix)]
#[test]
fn una_carpeta_sin_permiso_no_se_da_por_borrada() {
    use std::os::unix::fs::PermissionsExt;
    let uno = proyecto(&[]);
    let cerrada = uno.path().join("cerrada");
    let dentro = cerrada.join("proyecto");
    std::fs::create_dir_all(&dentro).unwrap();
    let modo = |m| std::fs::set_permissions(&cerrada, std::fs::Permissions::from_mode(m)).unwrap();
    let mut ej = Apunta::new(&serde_json::json!([entrada("local", Some(&dentro))]));
    ej.de_github = true;
    modo(0o000);
    let cambio = acciones::actualizar_mod(&ej);
    // Antes de comprobar: si no, la carpeta temporal no se puede borrar.
    modo(0o700);
    assert_eq!(cambio.omitidas, Vec::<PathBuf>::new());
    assert_eq!(
        ej.repuestas(),
        [en(
            Some(&dentro),
            "plugin update gvterm@gvterm --scope local"
        )]
    );
}

/// Una carpeta que no contesta: su `settings.local.json` es una tubería sin escritor y leerlo no acaba nunca.
#[cfg(unix)]
fn proyecto_colgado() -> tempfile::TempDir {
    let dir = proyecto(&[]);
    std::fs::create_dir_all(dir.path().join(".claude")).unwrap();
    let tuberia = dir.path().join(".claude").join("settings.local.json");
    let hecha = std::process::Command::new("mkfifo")
        .arg(&tuberia)
        .status()
        .unwrap();
    assert!(hecha.success());
    dir
}

#[cfg(unix)]
#[test]
fn una_carpeta_que_no_contesta_no_detiene_actualizar_ni_instalar() {
    let (colgada, sana) = (proyecto_colgado(), proyecto(&[]));
    let (c, s) = (colgada.path(), sana.path());
    let todas = serde_json::json!([
        entrada("local", Some(c)),
        entrada("user", None),
        entrada("local", Some(s)),
    ]);
    let sola = serde_json::json!([entrada("local", Some(c))]);
    let actualizar = |lista: &serde_json::Value| {
        let mut ej = Apunta::new(lista);
        ej.de_github = true;
        ej
    };
    let casos = [
        (
            actualizar(&todas),
            false,
            vec![
                en(None, "plugin update gvterm@gvterm --scope user"),
                en(Some(s), "plugin update gvterm@gvterm --scope local"),
            ],
        ),
        // Sin otra instalación no se lanza un `update` sin ámbito.
        (actualizar(&sola), false, vec![]),
        // Con el marketplace ajeno no se sustituye: quitarlo quitaría el Mod de la carpeta, sin poder reponerlo.
        (Apunta::new(&sola), true, vec![]),
    ];
    for (ej, instalar, ordenes) in casos {
        // En otro hilo: sin plazo, el fallo sería no acabar.
        let (envia, recibe) = std::sync::mpsc::channel();
        std::thread::spawn(move || {
            let cambio = if instalar {
                acciones::instalar_mod(&ej)
            } else {
                acciones::actualizar_mod(&ej)
            };
            let _ = envia.send((cambio, ej.repuestas()));
        });
        let (cambio, repuestas) = recibe
            .recv_timeout(Duration::from_secs(30))
            .expect("se quedó colgado en la carpeta que no contesta");
        assert_eq!(repuestas, ordenes);
        assert_eq!(cambio.omitidas, Vec::<PathBuf>::new());
        let e = cambio.resultado.unwrap_err();
        assert_eq!(e.tipo, "io", "{}", e.mensaje);
        assert_eq!(
            e.mensaje,
            format!(
                "error de entrada y salida: {}: la carpeta no contestó en 5 s; el Mod no se ha repuesto ni actualizado en ella",
                c.display()
            )
        );
    }
}

/// Quitar un marketplace ajeno desinstala el Mod de la carpeta que no contesta, y ahí no se puede reponer.
#[cfg(unix)]
#[test]
fn un_marketplace_ajeno_no_se_quita_con_una_carpeta_que_no_contesta() {
    let colgada = proyecto_colgado();
    let lista = serde_json::json!([
        entrada("local", Some(colgada.path())),
        entrada("user", None)
    ]);
    for instalar in [false, true] {
        let ej = Apunta::new(&lista);
        let cambio = if instalar {
            acciones::instalar_mod(&ej)
        } else {
            acciones::actualizar_mod(&ej)
        };
        let e = cambio.resultado.unwrap_err();
        assert!(
            e.mensaje.contains("la carpeta no contestó"),
            "{}",
            e.mensaje
        );
        let ordenes: Vec<String> = ej.ordenes.borrow().iter().map(|(_, o)| o.clone()).collect();
        assert!(
            !ordenes
                .iter()
                .any(|o| o.starts_with("plugin marketplace remove")),
            "{ordenes:?}"
        );
        assert_eq!(ej.repuestas(), vec![]);
    }
}

#[cfg(unix)]
#[test]
fn una_carpeta_que_no_contesta_no_da_el_tipo_si_hay_otro_fallo() {
    let colgada = proyecto_colgado();
    let lista = serde_json::json!([
        entrada("local", Some(colgada.path())),
        entrada("user", None)
    ])
    .to_string();
    let casos = [
        // El `update` de usuario no acaba a tiempo.
        (vec![None], "plazo_agotado"),
        // No encuentra `git`, y `git --version` no arranca.
        (vec![salida(1, "", "git: not found"), None], "sin_git"),
    ];
    for (del_update, tipo) in casos {
        let mut respuestas = vec![salida(0, MARKETPLACE_ANADIDO, ""), salida(0, &lista, "")];
        respuestas.extend(del_update);
        let e = acciones::actualizar_mod(&Falso::new(respuestas))
            .resultado
            .unwrap_err();
        assert_eq!(e.tipo, tipo, "{}", e.mensaje);
        assert!(
            e.mensaje.contains("la carpeta no contestó"),
            "{}",
            e.mensaje
        );
    }
}

/// Un `claude` con el marketplace de GitHub y esta `lista`. Toda carpeta cuya ruta empieza por `/colgada` no contesta, y
/// `update` dice que falta `claude`, habiéndolo buscado en `path`.
struct Lecturas {
    lista: String,
    path: String,
}

impl Lecturas {
    fn new(lista: serde_json::Value) -> Self {
        Lecturas {
            lista: lista.to_string(),
            path: String::new(),
        }
    }
}

impl Ejecutor for Lecturas {
    fn comprobador_de_carpetas(&self) -> fn(&Path) -> bool {
        |c| {
            if c.starts_with("/colgada") {
                std::thread::sleep(Duration::from_secs(30));
            }
            c.is_dir()
        }
    }

    fn ejecutar_con_entrada(
        &self,
        _: &str,
        args: &[&str],
        _: &str,
    ) -> Result<Salida, ErrorEjecutar> {
        let stdout = match args.join(" ").as_str() {
            "plugin list --json" => self.lista.as_str(),
            "plugin marketplace list --json" => MARKETPLACE_ANADIDO,
            "plugin marketplace update gvterm" => "",
            "plugin list --available --json" => {
                r#"{"available":[{"pluginId":"gvterm@gvterm","version":"0.2.0"}]}"#
            }
            _ => {
                return Err(ErrorEjecutar::NoEncontrado {
                    programa: "claude".into(),
                    path: Some(self.path.clone()),
                });
            }
        };
        Ok(salida(0, stdout, "").unwrap())
    }
}

#[test]
fn sin_otra_instalacion_la_carpeta_que_no_contesta_no_es_sin_instalar() {
    let ej = Lecturas::new(serde_json::json!([entrada(
        "local",
        Some(Path::new("/colgada/proyecto"))
    )]));
    let e = acciones::leer_mod(&ej).unwrap_err();
    assert_eq!(e.tipo, "estado_desconocido", "{}", e.mensaje);
    // La frase de una lectura no habla de reponer ni de actualizar.
    assert_eq!(
        e.mensaje,
        "estas carpetas no contestaron en 5 s:\n/colgada/proyecto"
    );
    let e = gvterm_nucleo::plugin::version_instalada(&ej).unwrap_err();
    assert!(e.to_string().ends_with(":\n/colgada/proyecto"), "{e}");
}

#[test]
fn con_otra_instalacion_la_carpeta_que_no_contesta_se_dice() {
    let colgada = Path::new("/colgada/proyecto");
    for (otra, esperado) in [
        (
            serde_json::json!({"id": "gvterm@gvterm", "version": "0.2.0"}),
            "AlDia",
        ),
        (serde_json::json!({"id": "gvterm@inline"}), "PuestoAMano"),
    ] {
        let ej = Lecturas::new(serde_json::json!([entrada("local", Some(colgada)), otra]));
        let lectura = acciones::leer_mod(&ej).unwrap();
        let estado = format!("{:?}", lectura.estado);
        assert!(estado.starts_with(esperado), "{estado}");
        assert_eq!(lectura.sin_respuesta, [colgada.to_path_buf()]);
    }
}

#[test]
fn la_carpeta_que_no_existe_sigue_sin_contar() {
    let ej = Lecturas::new(serde_json::json!([entrada(
        "local",
        Some(Path::new("/no/existe/proyecto"))
    )]));
    let lectura = acciones::leer_mod(&ej).unwrap();
    assert!(format!("{:?}", lectura.estado).starts_with("SinInstalar"));
    assert_eq!(lectura.sin_respuesta, Vec::<PathBuf>::new());
}

#[test]
fn una_carpeta_solo_se_da_por_nombrada_como_ruta_completa() {
    let casa = proyecto(&[]);
    let casa = casa.path();
    let c = casa.display().to_string();
    let lista = serde_json::json!([entrada("local", Some(casa))]);
    for path in [
        format!("{c}/.local/bin:/usr/bin"),
        format!("/usr/bin:{c}/bin"),
        format!("{c}:/usr/bin"),
        format!("/usr/bin:{c}:/bin"),
        format!("{c}-otra"),
        format!("/mnt{c}"),
        // `;` separa las entradas del `PATH` en Windows; y una sola entrada acaba en el `)` del mensaje.
        format!("{c};/otra"),
        format!("PATH: {c})"),
    ] {
        let mut ej = Lecturas::new(lista.clone());
        ej.path = path;
        let e = acciones::actualizar_mod(&ej).resultado.unwrap_err();
        assert!(e.mensaje.ends_with(&format!(" ({c})")), "{}", e.mensaje);
    }
}
