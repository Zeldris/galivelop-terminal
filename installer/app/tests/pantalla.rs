//! La pantalla del Instalador con un `Ejecutor` falso (T25): la cabecera y la banda del Mod.

use std::path::PathBuf;
use std::sync::{Arc, Mutex, MutexGuard};
use std::time::{Duration, Instant};

use freya::prelude::*;
use freya_testing::prelude::*;
use gvterm::textos::Idioma;
use gvterm::{Entorno, tema};
use gvterm_nucleo::ejecutor::{Ejecutor, ErrorEjecutar, Salida};
use gvterm_nucleo::rutas::{Rutas, Sistema};

/// Un `claude` de mentira: contesta según lo que tenga instalado y publicado.
#[derive(Default)]
struct Falso {
    instalada: Mutex<Option<&'static str>>,
    publicada: Option<&'static str>,
    sin_claude: Mutex<bool>,
    /// Las órdenes que cambian el Mod fallan.
    falla: bool,
    /// Con ella tomada, las órdenes que lleven este texto no acaban.
    compuerta: Mutex<()>,
    retiene: &'static str,
    ordenes: Mutex<Vec<String>>,
}

impl Falso {
    fn con(instalada: Option<&'static str>) -> Falso {
        Falso {
            instalada: Mutex::new(instalada),
            publicada: Some("0.2.0"),
            retiene: "nada",
            ..Falso::default()
        }
    }

    fn retener(&self) -> MutexGuard<'_, ()> {
        self.compuerta.lock().unwrap_or_else(|e| e.into_inner())
    }

    fn veces(&self, orden: &str) -> usize {
        let ordenes = self.ordenes.lock().unwrap();
        ordenes.iter().filter(|o| o.starts_with(orden)).count()
    }
}

struct Compartido(Arc<Falso>);

impl Ejecutor for Compartido {
    fn ejecutar_con_entrada(
        &self,
        programa: &str,
        args: &[&str],
        _entrada: &str,
    ) -> Result<Salida, ErrorEjecutar> {
        let falso = &*self.0;
        let orden = format!("{programa} {}", args.join(" "));
        falso.ordenes.lock().unwrap().push(orden.clone());
        if orden.contains(falso.retiene) {
            drop(falso.retener());
        }
        if *falso.sin_claude.lock().unwrap() {
            return Err(ErrorEjecutar::NoEncontrado(programa.into()));
        }
        let cambia =
            orden.starts_with("claude plugin install") || orden.starts_with("claude plugin update");
        if cambia && falso.falla {
            return Ok(Salida {
                codigo: Some(1),
                stdout: String::new(),
                stderr: "disco lleno".into(),
            });
        }
        if cambia {
            *falso.instalada.lock().unwrap() = falso.publicada;
        }
        let stdout = match orden.as_str() {
            "claude plugin list --json" => match *falso.instalada.lock().unwrap() {
                Some(v) => format!(r#"[{{"id":"gvterm@gvterm","version":"{v}"}}]"#),
                None => "[]".into(),
            },
            "claude plugin marketplace list --json" => {
                r#"[{"name":"gvterm","installLocation":"/casa/mkt"}]"#.into()
            }
            "claude plugin list --available --json" => {
                let v = falso.publicada.unwrap_or_default();
                format!(
                    r#"{{"available":[{{"pluginId":"gvterm@gvterm","source":"./mod","version":"{v}"}}]}}"#
                )
            }
            _ => String::new(),
        };
        Ok(Salida {
            codigo: Some(0),
            stdout,
            stderr: String::new(),
        })
    }
}

fn entorno(falso: &Arc<Falso>, idioma: Idioma) -> Entorno {
    let nada = PathBuf::from("/no/existe");
    Entorno {
        ejecutor: Arc::new(Compartido(falso.clone())),
        rutas: Ok(Rutas {
            home: nada.clone(),
            config: nada.clone(),
            datos_usuario: nada.clone(),
            datos: nada.clone(),
            path: Vec::new(),
            local_app_data: None,
            flatpak_sistema: nada,
        }),
        sistema: Sistema::Linux,
        idioma,
    }
}

fn abrir(falso: &Arc<Falso>, idioma: Idioma) -> TestingRunner {
    let app = gvterm::app_con(entorno(falso, idioma));
    let tam = (tema::ANCHO_VENTANA as f32, tema::ALTO_VENTANA as f32);
    let (mut prueba, ()) = TestingRunner::new(app, tam.into(), |_| {}, 1.0);
    prueba.sync_and_update();
    prueba
}

/// Dónde está el centro de cada texto igual a `texto`.
fn donde(prueba: &TestingRunner, texto: &str) -> Vec<(f64, f64)> {
    prueba.find_many(|nodo, elemento| {
        Label::try_downcast(elemento)
            .filter(|l| l.text == texto)
            .map(|_| {
                let centro = nodo.layout().area.center();
                (f64::from(centro.x), f64::from(centro.y))
            })
    })
}

fn se_ve(prueba: &TestingRunner, texto: &str) -> bool {
    !donde(prueba, texto).is_empty()
}

fn textos(prueba: &TestingRunner) -> Vec<String> {
    prueba.find_many(|_, elemento| Label::try_downcast(elemento).map(|l| l.text.to_string()))
}

/// Mueve la interfaz hasta que se vea `texto`, diez segundos como mucho.
fn esperar(prueba: &mut TestingRunner, texto: &str) {
    let desde = Instant::now();
    while !se_ve(prueba, texto) {
        assert!(
            desde.elapsed() < Duration::from_secs(10),
            "no sale «{texto}»: {:?}",
            textos(prueba)
        );
        prueba.poll_n(Duration::from_millis(5), 1);
    }
    prueba.sync_and_update();
}

fn asentar(prueba: &mut TestingRunner) {
    prueba.poll(Duration::from_millis(5), Duration::from_millis(100));
    prueba.sync_and_update();
}

fn pulsar(prueba: &mut TestingRunner, texto: &str) {
    esperar(prueba, texto);
    let en = donde(prueba, texto)[0];
    prueba.click_cursor(en);
    asentar(prueba);
}

/// Si el botón llamado `nombre` está desactivado.
fn desactivado(prueba: &TestingRunner, nombre: &str) -> bool {
    let hallados = prueba.find_many(|_, elemento| {
        let nodo = &elemento.accessibility().builder;
        (nodo.label() == Some(nombre)).then(|| nodo.is_disabled())
    });
    assert_eq!(hallados.len(), 1, "botón {nombre}: {hallados:?}");
    hallados[0]
}

#[test]
fn sin_instalar_ofrece_instalar() {
    let mut prueba = abrir(&Arc::new(Falso::con(None)), Idioma::Es);
    esperar(&mut prueba, "◌ sin instalar");
    for texto in [
        "GALIVELOP TERMINAL",
        "sin dato",
        "0.2.0",
        "INSTALADA",
        "PUBLICADA",
    ] {
        assert_eq!(donde(&prueba, texto).len(), 1, "{texto}");
    }
    assert!(!desactivado(&prueba, "INSTALAR"));
    assert!(!se_ve(&prueba, "ACTUALIZAR"));
}

#[test]
fn con_actualizacion_ofrece_actualizar() {
    let falso = Arc::new(Falso::con(Some("0.1.0")));
    let mut prueba = abrir(&falso, Idioma::Es);
    esperar(&mut prueba, "◌ Hay una versión nueva.");
    assert!(se_ve(&prueba, "0.1.0") && se_ve(&prueba, "0.2.0"));
    assert!(!se_ve(&prueba, "INSTALAR"));
    pulsar(&mut prueba, "ACTUALIZAR");
    esperar(&mut prueba, "✓ al día");
    assert!(se_ve(&prueba, "✓ Hecho"));
    assert_eq!(falso.veces("claude plugin update"), 1);
    assert_eq!(falso.veces("claude plugin install"), 0);
}

#[test]
fn al_dia_no_ofrece_nada() {
    let mut prueba = abrir(&Arc::new(Falso::con(Some("0.2.0"))), Idioma::Es);
    esperar(&mut prueba, "✓ al día");
    assert_eq!(donde(&prueba, "0.2.0").len(), 2);
    assert!(!se_ve(&prueba, "INSTALAR") && !se_ve(&prueba, "ACTUALIZAR"));
}

#[test]
fn mientras_llega_el_estado_se_ve_comprobando() {
    let falso = Arc::new(Falso {
        retiene: "list",
        ..Falso::con(None)
    });
    let retenida = falso.retener();
    let mut prueba = abrir(&falso, Idioma::Es);
    esperar(&mut prueba, "● Comprobando el estado…");
    assert!(!se_ve(&prueba, "INSTALAR"));
    drop(retenida);
    esperar(&mut prueba, "INSTALAR");
    asentar(&mut prueba);
    assert!(!se_ve(&prueba, "● Comprobando el estado…"));
}

#[test]
fn mientras_corre_una_orden_el_boton_no_hace_nada() {
    let falso = Arc::new(Falso {
        retiene: "plugin install",
        ..Falso::con(None)
    });
    let retenida = falso.retener();
    let mut prueba = abrir(&falso, Idioma::Es);
    pulsar(&mut prueba, "INSTALAR");
    esperar(&mut prueba, "● Instalando el Mod…");
    assert!(desactivado(&prueba, "INSTALAR"));
    pulsar(&mut prueba, "INSTALAR");
    assert!(!se_ve(&prueba, "✓ Hecho"));
    drop(retenida);
    esperar(&mut prueba, "✓ al día");
    asentar(&mut prueba);
    assert!(se_ve(&prueba, "✓ Hecho"));
    assert!(!se_ve(&prueba, "● Instalando el Mod…"));
    assert_eq!(falso.veces("claude plugin install"), 1);
}

#[test]
fn una_orden_que_falla_dice_por_que() {
    let falso = Arc::new(Falso {
        falla: true,
        ..Falso::con(None)
    });
    let mut prueba = abrir(&falso, Idioma::Es);
    pulsar(&mut prueba, "INSTALAR");
    esperar(&mut prueba, "✗ No se pudo");
    assert!(se_ve(&prueba, "La orden falló."));
    let salen = textos(&prueba);
    assert!(
        salen
            .iter()
            .any(|t| t.starts_with("Detalle: ") && t.contains("disco lleno")),
        "{salen:?}"
    );
    assert!(!se_ve(&prueba, "✓ Hecho"));
    asentar(&mut prueba);
    assert!(!desactivado(&prueba, "INSTALAR"));
}

#[test]
fn sin_claude_dice_que_hacer_y_deja_reintentar() {
    let falso = Arc::new(Falso {
        retiene: "list",
        ..Falso::con(None)
    });
    *falso.sin_claude.lock().unwrap() = true;
    let mut prueba = abrir(&falso, Idioma::Es);
    esperar(&mut prueba, "✗ No se pudo leer el estado del Mod.");
    assert!(se_ve(
        &prueba,
        "No encuentro claude. Instala Claude Code, abre una terminal nueva y pulsa Reintentar."
    ));
    assert!(textos(&prueba).iter().any(|t| t.starts_with("Detalle: ")));
    asentar(&mut prueba);
    assert!(!desactivado(&prueba, "REINTENTAR"));

    let retenida = falso.retener();
    *falso.sin_claude.lock().unwrap() = false;
    pulsar(&mut prueba, "REINTENTAR");
    esperar(&mut prueba, "● Comprobando el estado…");
    assert!(desactivado(&prueba, "REINTENTAR"));
    drop(retenida);
    esperar(&mut prueba, "◌ sin instalar");
    assert!(!se_ve(&prueba, "REINTENTAR"));
}

#[test]
fn el_idioma_se_cambia_en_la_cabecera() {
    let falso = Arc::new(Falso::con(None));
    let mut prueba = abrir(&falso, Idioma::En);
    esperar(&mut prueba, "◌ not installed");
    assert!(se_ve(&prueba, "INSTALL") && se_ve(&prueba, "KEEP UP TO DATE"));
    pulsar(&mut prueba, "ES");
    for texto in ["◌ sin instalar", "INSTALAR", "PON AL DÍA", "TU CLAUDE CODE"] {
        assert!(se_ve(&prueba, texto), "{texto}");
    }
    assert!(!se_ve(&prueba, "INSTALL"));
    pulsar(&mut prueba, "EN");
    assert!(se_ve(&prueba, "INSTALL") && !se_ve(&prueba, "INSTALAR"));
    // Cambiar de idioma no vuelve a leer el estado.
    assert_eq!(falso.veces("claude plugin list --json"), 1);
}

const MUESTRA: &str = "GALIVELOP Terminal 0123456789 iiii";

/// La pantalla carga las tipografías del binario: con ella montada, cada familia mide distinto que una que no existe.
/// Que cada archivo sea de su familia, sin fuentes del sistema, lo mira `fuentes.rs`.
#[test]
fn la_pantalla_carga_las_tres_familias() {
    let app = gvterm::app_con(entorno(&Arc::new(Falso::con(None)), Idioma::Es));
    let con_muestras = move || -> Element {
        [
            tema::FUENTE_TITULO,
            tema::FUENTE_CUERPO,
            tema::FUENTE_DATOS,
            "GVTerm no existe",
        ]
        .into_iter()
        .fold(rect(), |caja, familia| {
            caja.child(
                label()
                    .text(MUESTRA)
                    .font_family(familia)
                    .font_size(tema::TAM_CIFRA),
            )
        })
        .child(app())
        .into()
    };
    let (mut prueba, ()) = TestingRunner::new(con_muestras, (960., 720.).into(), |_| {}, 1.0);
    prueba.sync_and_update();
    let anchos = prueba.find_many(|nodo, elemento| {
        Label::try_downcast(elemento)
            .filter(|l| l.text == MUESTRA)
            .map(|_| nodo.layout().area.width())
    });
    let [titulo, cuerpo, datos, sin_cargar] = anchos[..] else {
        panic!("se esperaban cuatro muestras: {anchos:?}");
    };
    for (familia, ancho) in [("título", titulo), ("cuerpo", cuerpo), ("datos", datos)] {
        assert!(
            (ancho - sin_cargar).abs() > 1.0,
            "la tipografía de {familia} no está cargada: mide {ancho}, como sin ella"
        );
    }
}
