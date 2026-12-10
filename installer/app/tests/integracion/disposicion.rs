//! La disposición de la pantalla (T25; docs/marca.md, «Composición del Instalador», Q-70 y Q-74) sobre los
//! rectángulos que calcula Freya, en los dos idiomas: en la ventana de diseño y sin errores, los 6 emuladores caben
//! sin desplazar; a cualquier ancho nada se sale por los lados ni se pisa; en estrecho, las fichas van en una columna.

use std::fs;
use std::sync::Arc;
use std::time::{Duration, Instant};

use freya::prelude::*;
use freya_testing::TestingNode;
use freya_testing::prelude::*;
use gvterm::textos::{Idioma, PRODUCTO};
use gvterm::{Entorno, tema};
use gvterm_nucleo::ejecutor::{Ejecutor, ErrorEjecutar, Salida};
use gvterm_nucleo::rutas::{Rutas, Sistema};
use tempfile::TempDir;

const ANCHO: f32 = tema::ANCHO_VENTANA as f32;
const ALTO: f32 = tema::ALTO_VENTANA as f32;
const ESTRECHO: f32 = 420.;
/// Lo que se perdona al redondear.
const HOLGURA: f32 = 0.5;

const IDIOMAS: [Idioma; 2] = [Idioma::Es, Idioma::En];
/// El Mod sin instalar, con una versión nueva y al día.
const MODS: [Option<&str>; 3] = [None, Some("0.9.0"), Some("0.10.0")];
const FICHAS: [&str; 6] = [
    "Konsole",
    "Konsole (flatpak)",
    "Kitty",
    "Alacritty",
    "Ghostty",
    "GNOME Terminal",
];

/// Un `claude` con ese Mod instalado y la 0.10.0 publicada; lo demás sale bien y sin salida.
struct Falso {
    instalada: Option<&'static str>,
}

impl Ejecutor for Falso {
    fn ejecutar_con_entrada(
        &self,
        programa: &str,
        args: &[&str],
        _entrada: &str,
    ) -> Result<Salida, ErrorEjecutar> {
        let stdout = match format!("{programa} {}", args.join(" ")).as_str() {
            "claude plugin list --json" => match self.instalada {
                Some(v) => format!(r#"[{{"id":"gvterm@gvterm","version":"{v}"}}]"#),
                None => "[]".into(),
            },
            "claude plugin marketplace list --json" => {
                r#"[{"name":"gvterm","source":"github","repo":"Zeldris/galivelop-terminal","installLocation":"/casa/mkt"}]"#.into()
            }
            "claude plugin list --available --json" => {
                r#"{"available":[{"pluginId":"gvterm@gvterm","source":"./mod","version":"0.10.0"}]}"#
                    .into()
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

/// Un Linux de mentira con las 6 fichas de [`FICHAS`].
fn equipo() -> (TempDir, Rutas) {
    let t = tempfile::tempdir().unwrap();
    let raiz = t.path();
    let bin = raiz.join("bin");
    fs::create_dir_all(&bin).unwrap();
    for nombre in ["konsole", "kitty", "alacritty", "ghostty", "gnome-terminal"] {
        let ruta = bin.join(nombre);
        fs::write(&ruta, "").unwrap();
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            fs::set_permissions(&ruta, fs::Permissions::from_mode(0o755)).unwrap();
        }
    }
    let rutas = Rutas {
        home: raiz.join("home"),
        config: raiz.join("config"),
        datos_usuario: raiz.join("datos"),
        datos: raiz.join("gvterm"),
        path: vec![bin],
        local_app_data: None,
        flatpak_sistema: raiz.join("flatpak"),
    };
    fs::create_dir_all(rutas.flatpak_sistema.join("app").join("org.kde.konsole")).unwrap();
    (t, rutas)
}

fn textos(prueba: &TestingRunner) -> Vec<String> {
    prueba.find_many(|_, elemento| Label::try_downcast(elemento).map(|l| l.text.to_string()))
}

fn asentar(prueba: &mut TestingRunner) {
    prueba.poll(Duration::from_millis(5), Duration::from_millis(100));
    prueba.sync_and_update();
}

fn esperar(prueba: &mut TestingRunner, que: &str, ya: impl Fn(&[String]) -> bool) {
    let desde = Instant::now();
    while !ya(&textos(prueba)) {
        assert!(
            desde.elapsed() < Duration::from_secs(10),
            "no sale {que}: {:?}",
            textos(prueba)
        );
        prueba.poll_n(Duration::from_millis(5), 1);
        prueba.sync_and_update();
    }
    asentar(prueba);
}

/// La pantalla en una ventana de `ancho`×`alto`, con el Mod y los Temas ya leídos.
fn abrir(
    rutas: &Rutas,
    idioma: Idioma,
    instalada: Option<&'static str>,
    ancho: f32,
    alto: f32,
) -> TestingRunner {
    let app = gvterm::app_con(Entorno {
        ejecutor: Arc::new(Falso { instalada }),
        rutas: Ok(rutas.clone()),
        sistema: Sistema::Linux,
        idioma,
        sigue_tema: false,
        abrir_enlace: Arc::new(|_: &str| {}),
    });
    let (mut prueba, ()) = TestingRunner::new(app, (ancho, alto).into(), |_| {}, 1.0);
    prueba.sync_and_update();
    let ultimo = idioma.textos().notas.ventanas_nuevas;
    esperar(&mut prueba, "la pantalla leída", |salen| {
        salen.iter().any(|t| t == ultimo)
            && salen.iter().any(|t| t == "0.10.0")
            && !salen.iter().any(|t| t.starts_with("● "))
    });
    prueba
}

fn pulsar(prueba: &mut TestingRunner, nombre: &str) {
    let hallados = prueba.find_many(|nodo, elemento| {
        (elemento.accessibility().builder.label() == Some(nombre)).then(|| {
            let centro = nodo.layout().area.center();
            (f64::from(centro.x), f64::from(centro.y))
        })
    });
    assert_eq!(hallados.len(), 1, "control {nombre}: {}", hallados.len());
    prueba.click_cursor(hallados[0]);
    asentar(prueba);
}

/// Un nodo con su rectángulo (izquierda, arriba, derecha, abajo) y lo que cuelga de él.
#[derive(Debug)]
struct Nodo {
    area: [f32; 4],
    texto: Option<String>,
    casilla: Option<String>,
    hijos: Vec<Nodo>,
}

impl Nodo {
    fn de(nodo: &TestingNode) -> Nodo {
        let a = nodo.layout().area;
        let elemento = nodo.element();
        let a11y = &elemento.accessibility().builder;
        Nodo {
            area: [a.min_x(), a.min_y(), a.max_x(), a.max_y()],
            texto: Label::try_downcast(&*elemento).map(|l| l.text.to_string()),
            casilla: (a11y.role() == AccessibilityRole::CheckBox)
                .then(|| a11y.label().unwrap_or_default().to_string()),
            hijos: nodo.children().iter().map(Nodo::de).collect(),
        }
    }

    fn contiene(&self, texto: &str) -> bool {
        self.texto.as_deref() == Some(texto) || self.hijos.iter().any(|h| h.contiene(texto))
    }

    fn todos<'a>(&'a self, en: &mut Vec<&'a Nodo>) {
        en.push(self);
        for hijo in &self.hijos {
            hijo.todos(en);
        }
    }

    /// El nombre de lo primero que se lee dentro, para señalarlo en un fallo.
    fn senas(&self) -> String {
        let mut dentro = Vec::new();
        self.todos(&mut dentro);
        let texto = dentro.iter().find_map(|n| n.texto.clone());
        format!("«{}» {:?}", texto.unwrap_or_default(), self.area)
    }
}

fn arbol(prueba: &TestingRunner) -> Nodo {
    let raiz = prueba.find(|nodo, _| Some(nodo)).unwrap();
    Nodo::de(&raiz)
}

/// El contenido que se desplaza y la vista que lo recorta: el nodo más hondo que tiene a la vez el titular de la banda
/// y el último aviso, y su padre.
fn contenido(raiz: &Nodo, idioma: Idioma) -> (&Nodo, &Nodo) {
    let t = idioma.textos();
    let (primero, ultimo) = (t.bloque_mod.titular.to_uppercase(), t.notas.ventanas_nuevas);
    let (mut vista, mut nodo) = (raiz, raiz);
    while let Some(hijo) = nodo
        .hijos
        .iter()
        .find(|h| h.contiene(&primero) && h.contiene(ultimo))
    {
        (vista, nodo) = (nodo, hijo);
    }
    (vista, nodo)
}

/// Nada se sale de la ventana ni de su caja por los lados, y dos hermanos no se pisan.
fn sin_desborde_ni_solape(raiz: &Nodo, ancho: f32, caso: &str) {
    let mut todos = Vec::new();
    raiz.todos(&mut todos);
    assert!(
        todos.len() > 50,
        "{caso}: la pantalla no está: {}",
        todos.len()
    );
    for nodo in todos {
        let [x0, _, x1, _] = nodo.area;
        assert!(
            x0 >= -HOLGURA && x1 <= ancho + HOLGURA,
            "{caso}: desborde horizontal de la ventana: {}",
            nodo.senas()
        );
        for (en, hijo) in nodo.hijos.iter().enumerate() {
            let a = hijo.area;
            assert!(
                a[0] >= x0 - HOLGURA && a[2] <= x1 + HOLGURA,
                "{caso}: {} se sale de su caja {}",
                hijo.senas(),
                nodo.senas()
            );
            for otro in &nodo.hijos[en + 1..] {
                let b = otro.area;
                let pisa = a[0].max(b[0]) + HOLGURA < a[2].min(b[2])
                    && a[1].max(b[1]) + HOLGURA < a[3].min(b[3]);
                assert!(!pisa, "{caso}: solape: {} y {}", hijo.senas(), otro.senas());
            }
        }
    }
}

/// Las 6 fichas, en el orden de [`FICHAS`]: la caja de cada una es la que contiene su casilla.
fn fichas(raiz: &Nodo, caso: &str) -> Vec<[f32; 4]> {
    let mut todos = Vec::new();
    raiz.todos(&mut todos);
    let halladas: Vec<(&str, [f32; 4])> = todos
        .iter()
        .flat_map(|n| {
            n.hijos
                .iter()
                .filter_map(|h| h.casilla.as_deref().map(|nombre| (nombre, n.area)))
        })
        .collect();
    let nombres: Vec<&str> = halladas.iter().map(|(n, _)| *n).collect();
    assert_eq!(nombres, FICHAS, "{caso}");
    halladas.into_iter().map(|(_, area)| area).collect()
}

/// El ancho y el alto, en píxeles enteros, del nombre del producto y de los textos de los botones y las opciones: si
/// alguno no cabe, se recorta o se parte y deja de medir como en la ventana ancha.
fn medidas_fijas(raiz: &Nodo, idioma: Idioma) -> Vec<(String, f32, f32)> {
    let t = idioma.textos();
    let mayusculas = [
        PRODUCTO,
        Idioma::Es.sigla(),
        Idioma::En.sigla(),
        t.bloque_mod.actualizar,
        t.temas.aplicar,
        t.temas.quitar,
    ]
    .map(str::to_uppercase);
    let opciones = [t.temas.oscuro, t.temas.claro].map(str::to_string);
    let mut todos = Vec::new();
    raiz.todos(&mut todos);
    mayusculas
        .into_iter()
        .chain(opciones)
        .map(|texto| {
            let nodo = todos
                .iter()
                .find(|n| n.texto.as_deref() == Some(&texto))
                .unwrap_or_else(|| panic!("sin el texto {texto}"));
            let [x0, y0, x1, y1] = nodo.area;
            (texto, (x1 - x0).round(), (y1 - y0).round())
        })
        .collect()
}

#[test]
fn en_la_ventana_de_diseno_los_seis_emuladores_caben_sin_desplazar() {
    for idioma in IDIOMAS {
        for instalada in MODS {
            let (_t, rutas) = equipo();
            let mut prueba = abrir(&rutas, idioma, instalada, ANCHO, ALTO);
            let caso = format!("{idioma:?}, Mod {instalada:?}, {ANCHO}×{ALTO}");
            // Sin nada marcado (con su aviso) y con todo marcado.
            for marcar in [false, true] {
                if marcar {
                    for nombre in FICHAS {
                        pulsar(&mut prueba, nombre);
                    }
                }
                let raiz = arbol(&prueba);
                let (vista, dentro) = contenido(&raiz, idioma);
                let alto = dentro.area[3] - dentro.area[1];
                let cabe = vista.area[3] - vista.area[1];
                println!(
                    "{caso}, marcado {marcar}: contenido {alto} de {cabe}; acaba en y={}",
                    dentro.area[1] + alto
                );
                assert_eq!(vista.area[3], ALTO, "{caso}: la vista no llega al borde");
                assert!(
                    alto <= cabe + HOLGURA && dentro.area[3] <= ALTO + HOLGURA,
                    "{caso}: pide scroll vertical: el contenido mide {alto} y caben {cabe}"
                );
                sin_desborde_ni_solape(&raiz, ANCHO, &caso);
            }
            let caben = fichas(&arbol(&prueba), &caso);
            // En rejilla: tres columnas y dos filas, del mismo ancho.
            for (en, a) in caben.iter().enumerate() {
                assert_eq!(a[0], caben[en % 3][0], "{caso}: {caben:?}");
                assert_eq!(a[1], caben[en - en % 3][1], "{caso}: {caben:?}");
            }
            assert!(caben[0][2] < caben[1][0] && caben[1][2] < caben[2][0]);
            assert!(caben[3][1] > caben[0][3], "{caso}: {caben:?}");
        }
    }
}

#[test]
fn en_una_ventana_estrecha_las_fichas_van_en_una_columna() {
    for idioma in IDIOMAS {
        let (_t, rutas) = equipo();
        let ancha = arbol(&abrir(&rutas, idioma, Some("0.9.0"), ANCHO, ALTO));
        let raiz = arbol(&abrir(&rutas, idioma, Some("0.9.0"), ESTRECHO, ALTO));
        let caso = format!("{idioma:?}, {ESTRECHO}×{ALTO}");
        let en_columna = fichas(&raiz, &caso);
        for par in en_columna.windows(2) {
            assert_eq!(par[0][0], par[1][0], "{caso}: {en_columna:?}");
            assert_eq!(par[0][2], par[1][2], "{caso}: {en_columna:?}");
            assert!(par[1][1] >= par[0][3], "{caso}: {en_columna:?}");
        }
        let ficha = en_columna[0][2] - en_columna[0][0];
        assert_eq!(ficha, ESTRECHO - 2. * tema::ESP_24, "{caso}");
        sin_desborde_ni_solape(&raiz, ESTRECHO, &caso);
        assert_eq!(
            medidas_fijas(&raiz, idioma),
            medidas_fijas(&ancha, idioma),
            "{caso}: un texto fijo no cabe"
        );
        let (vista, dentro) = contenido(&raiz, idioma);
        println!(
            "{caso}: contenido {} de {}",
            dentro.area[3] - dentro.area[1],
            vista.area[3] - vista.area[1]
        );
    }
}

/// Con errores la pantalla puede pedir scroll (Q-74), pero tampoco se sale por los lados ni se pisa: una copia
/// ilegible en su ficha, el aviso de Quitar y los resultados con un fallo.
#[test]
fn con_errores_y_avisos_nada_se_sale_ni_se_pisa() {
    for idioma in IDIOMAS {
        for ancho in [ANCHO, ESTRECHO] {
            let (_t, rutas) = equipo();
            let copia = rutas.datos.join("copias").join("kitty");
            fs::create_dir_all(&copia).unwrap();
            fs::write(copia.join("manifiesto.json"), "{").unwrap();
            // Alta, para pulsar lo que en la ventana quedaría debajo.
            let mut prueba = abrir(&rutas, idioma, Some("0.9.0"), ancho, 3000.);
            let t = idioma.textos();
            let caso = format!("{idioma:?}, {ancho}, con errores");
            sin_desborde_ni_solape(&arbol(&prueba), ancho, &caso);
            for nombre in FICHAS {
                pulsar(&mut prueba, nombre);
            }
            pulsar(&mut prueba, &t.temas.quitar.to_uppercase());
            assert!(
                textos(&prueba)
                    .iter()
                    .any(|s| s.starts_with(t.temas.aviso_quitar)),
                "{caso}: sin aviso de Quitar"
            );
            sin_desborde_ni_solape(&arbol(&prueba), ancho, &caso);
            pulsar(&mut prueba, &t.temas.cancelar.to_uppercase());
            pulsar(&mut prueba, &t.temas.aplicar.to_uppercase());
            esperar(&mut prueba, "los resultados", |salen| {
                salen.iter().any(|s| s.starts_with("✗ Kitty: "))
                    && !salen.iter().any(|s| s.starts_with("● "))
            });
            sin_desborde_ni_solape(&arbol(&prueba), ancho, &caso);
        }
    }
}
