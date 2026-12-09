//! Las órdenes `claude` del Mod: sin `git` (H1) y colgadas (H12).

use std::cell::RefCell;
use std::collections::VecDeque;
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
    let e = acciones::instalar_mod(&ej).unwrap_err();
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
    let e = acciones::instalar_mod(&ej).unwrap_err();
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
    let e = acciones::instalar_mod(&ej).unwrap_err();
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
        salida(1, "", &larga),
    ]);
    let e = acciones::actualizar_mod(&ej).unwrap_err();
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
        None,
    ]);
    let e = acciones::actualizar_mod(&ej).unwrap_err();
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
