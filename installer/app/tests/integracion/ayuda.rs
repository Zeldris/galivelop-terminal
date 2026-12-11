//! La vista Ayuda (T44): se abre y se cierra desde la cabecera, está entera en los dos idiomas y su enlace abre el
//! manual del Mod sin lanzar un navegador.

use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use freya::prelude::*;
use freya_testing::prelude::*;
use gvterm::textos::Idioma;
use gvterm::{Entorno, enlace, tema};
use gvterm_nucleo::acciones::ErrorComando;
use gvterm_nucleo::ejecutor::{Ejecutor, ErrorEjecutar, Salida};
use gvterm_nucleo::rutas::Sistema;

const ANCHO: f32 = tema::ANCHO_VENTANA as f32;
/// Alta de sobra: toda la Ayuda cabe y cada texto se puede pulsar y medir.
const ALTO: f32 = 4000.;

/// Un `claude` sin nada puesto que apunta lo que se le pide.
#[derive(Default)]
struct Falso {
    ordenes: Arc<Mutex<Vec<String>>>,
}

impl Ejecutor for Falso {
    fn ejecutar_con_entrada(
        &self,
        programa: &str,
        args: &[&str],
        _entrada: &str,
    ) -> Result<Salida, ErrorEjecutar> {
        let orden = format!("{programa} {}", args.join(" "));
        self.ordenes.lock().unwrap().push(orden.clone());
        let stdout = match orden.as_str() {
            "claude plugin list --available --json" => r#"{"available":[]}"#,
            _ => "[]",
        };
        Ok(Salida {
            codigo: Some(0),
            stdout: stdout.into(),
            stderr: String::new(),
        })
    }
}

struct Pantalla {
    prueba: TestingRunner,
    ordenes: Arc<Mutex<Vec<String>>>,
    abiertos: Arc<Mutex<Vec<String>>>,
}

fn abrir(idioma: Idioma, ancho: f32) -> Pantalla {
    let falso = Falso::default();
    let ordenes = falso.ordenes.clone();
    let abiertos: Arc<Mutex<Vec<String>>> = Arc::default();
    let apuntar = abiertos.clone();
    let app = gvterm::app_con(Entorno {
        ejecutor: Arc::new(falso),
        rutas: Err(ErrorComando::new("sin_carpeta_personal", "")),
        sistema: Sistema::Linux,
        idioma,
        sigue_tema: false,
        abrir_enlace: Arc::new(move |url: &str| apuntar.lock().unwrap().push(url.into())),
    });
    let (mut prueba, ()) = TestingRunner::new(app, (ancho, ALTO).into(), |_| {}, 1.0);
    prueba.sync_and_update();
    let mut pantalla = Pantalla {
        prueba,
        ordenes,
        abiertos,
    };
    let sin_instalar = format!("◌ {}", idioma.textos().bloque_mod.sin_instalar);
    pantalla.esperar(&sin_instalar);
    pantalla
}

impl Pantalla {
    fn textos(&self) -> Vec<String> {
        self.prueba
            .find_many(|_, elemento| Label::try_downcast(elemento).map(|l| l.text.to_string()))
    }

    fn sale(&self, texto: &str) -> bool {
        self.textos().iter().any(|t| t == texto)
    }

    /// La caja de cada texto igual a `texto`.
    fn cajas(&self, texto: &str) -> Vec<[f32; 4]> {
        self.prueba.find_many(|nodo, elemento| {
            Label::try_downcast(elemento)
                .filter(|l| l.text == texto)
                .map(|_| {
                    let a = nodo.layout().area;
                    [a.min_x(), a.min_y(), a.max_x(), a.max_y()]
                })
        })
    }

    fn asentar(&mut self) {
        self.prueba
            .poll(Duration::from_millis(5), Duration::from_millis(100));
        self.prueba.sync_and_update();
    }

    fn esperar(&mut self, texto: &str) {
        let desde = Instant::now();
        while !self.sale(texto) {
            assert!(
                desde.elapsed() < Duration::from_secs(10),
                "no sale «{texto}»: {:?}",
                self.textos()
            );
            self.prueba.poll_n(Duration::from_millis(5), 1);
        }
        self.asentar();
    }

    fn pulsar(&mut self, texto: &str) {
        self.esperar(texto);
        let [x0, y0, x1, y1] = self.cajas(texto)[0];
        self.prueba
            .click_cursor((f64::from(x0 + x1) / 2., f64::from(y0 + y1) / 2.));
        self.asentar();
    }
}

/// Todo lo que tiene que decir la vista.
fn secciones(idioma: Idioma) -> Vec<String> {
    idioma
        .textos()
        .ayuda
        .campos()
        .into_iter()
        .filter(|(campo, _)| !["abrir", "volver"].contains(campo))
        .map(|(campo, texto)| {
            if campo.ends_with("_titulo") || campo.ends_with("_boton") {
                texto.to_uppercase()
            } else {
                texto.to_string()
            }
        })
        .collect()
}

#[test]
fn desde_la_cabecera_se_abre_la_ayuda_y_se_vuelve() {
    for (idioma, abrir_texto, volver) in [
        (Idioma::Es, "AYUDA", "VOLVER"),
        (Idioma::En, "HELP", "BACK"),
    ] {
        let t = idioma.textos();
        let mut p = abrir(idioma, ANCHO);
        let temas = t.temas.titulo.to_uppercase();
        assert!(p.sale(&temas));
        let leidas = p.ordenes.lock().unwrap().len();

        p.pulsar(abrir_texto);
        for texto in secciones(idioma) {
            assert!(p.sale(&texto), "falta «{texto}»: {:?}", p.textos());
        }
        assert!(!p.sale(&temas), "la pantalla principal sigue a la vista");

        p.pulsar(volver);
        assert!(p.sale(&temas));
        assert!(!p.sale(t.ayuda.que_es));
        assert!(p.sale(abrir_texto));
        // Volver no relee: lo sabido sigue ahí.
        assert!(p.sale(&format!("◌ {}", t.bloque_mod.sin_instalar)));
        assert_eq!(p.ordenes.lock().unwrap().len(), leidas);
    }
}

#[test]
fn la_ayuda_sigue_el_idioma_de_la_cabecera() {
    let mut p = abrir(Idioma::Es, ANCHO);
    p.pulsar("AYUDA");
    assert!(p.sale(Idioma::Es.textos().ayuda.que_es));
    p.pulsar("EN");
    assert!(p.sale(Idioma::En.textos().ayuda.que_es));
    assert!(!p.sale(Idioma::Es.textos().ayuda.que_es));
    assert!(p.sale("BACK"));
}

#[test]
fn el_enlace_abre_el_manual_del_mod_de_cada_idioma() {
    for (idioma, ayuda, boton, url) in [
        (
            Idioma::Es,
            "AYUDA",
            "ABRIR EL MANUAL",
            "https://github.com/Zeldris/galivelop-terminal#el-mod",
        ),
        (
            Idioma::En,
            "HELP",
            "OPEN THE MANUAL",
            "https://github.com/Zeldris/galivelop-terminal#the-mod",
        ),
    ] {
        let mut p = abrir(idioma, ANCHO);
        p.pulsar(ayuda);
        assert!(p.abiertos.lock().unwrap().is_empty());
        p.pulsar(boton);
        assert_eq!(*p.abiertos.lock().unwrap(), [url]);
    }
}

#[test]
fn en_la_ventana_minima_la_ayuda_no_se_sale_por_los_lados() {
    let ancho = gvterm::ANCHO_MINIMO as f32;
    for (idioma, ayuda) in [(Idioma::Es, "AYUDA"), (Idioma::En, "HELP")] {
        let mut p = abrir(idioma, ancho);
        p.pulsar(ayuda);
        for texto in secciones(idioma) {
            let cajas = p.cajas(&texto);
            assert!(!cajas.is_empty(), "falta {texto}");
            for caja in cajas {
                assert!(caja[0] >= 0. && caja[2] <= ancho, "{texto}: {caja:?}");
            }
        }
    }
}

#[test]
fn en_la_ventana_de_diseno_la_ayuda_va_en_la_fila_del_titulo() {
    let p = abrir(Idioma::Es, ANCHO);
    let titulo = p.cajas("GALIVELOP TERMINAL")[0];
    let ayuda = p.cajas("AYUDA")[0];
    assert!(
        ayuda[1] < titulo[3] && ayuda[0] > ANCHO / 2.,
        "{titulo:?} y {ayuda:?}"
    );
}

#[test]
fn cada_sistema_abre_el_enlace_con_su_programa() {
    let url = "https://example.invalid/#a";
    for (sistema, programa, argumentos) in [
        ("linux", "xdg-open", vec![url]),
        ("macos", "open", vec![url]),
        (
            "windows",
            "rundll32",
            vec!["url.dll,FileProtocolHandler", url],
        ),
    ] {
        let esperados: Vec<String> = argumentos.iter().map(|a| a.to_string()).collect();
        assert_eq!(enlace::orden(sistema, url), (programa, esperados));
    }
}
