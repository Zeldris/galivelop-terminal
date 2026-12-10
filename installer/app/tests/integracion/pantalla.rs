//! La pantalla del Instalador con un `Ejecutor` falso (T25): la cabecera y la banda del Mod.

use std::path::{Path, PathBuf};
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
    /// `claude plugin list` trae también `gvterm@inline`: el Mod copiado a mano.
    inline: bool,
    publicada: Option<&'static str>,
    /// El marketplace `gvterm` es de esta carpeta; añadir el de GitHub lo cambia.
    carpeta: Mutex<Option<&'static str>>,
    sin_claude: Mutex<bool>,
    /// `claude plugin list` trae también una instalación de proyecto en esta carpeta, que no existe.
    omitida: Option<&'static str>,
    /// `claude plugin list` trae también una instalación de proyecto en esta carpeta; si empieza por `/colgada`, no
    /// contesta al leer el estado.
    proyecto: Option<&'static str>,
    /// `proyecto` solo sale después de una orden que cambia el Mod.
    proyecto_tras_cambiar: bool,
    /// Las órdenes que cambian el Mod fallan.
    falla: bool,
    /// Las lecturas fallan.
    no_lee: Mutex<bool>,
    /// Líneas de más en el motivo de un fallo.
    lineas: usize,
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
    fn comprobador_de_carpetas(&self) -> fn(&Path) -> bool {
        |c| {
            if c.starts_with("/colgada") {
                std::thread::sleep(Duration::from_secs(60));
            }
            c.is_dir()
        }
    }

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
            return Err(ErrorEjecutar::NoEncontrado {
                programa: programa.into(),
                path: None,
            });
        }
        let cambia =
            orden.starts_with("claude plugin install") || orden.starts_with("claude plugin update");
        let lectura_rota = orden.contains("list") && *falso.no_lee.lock().unwrap();
        if lectura_rota || (cambia && falso.falla) {
            let detalle = format!("{}disco lleno", "una línea más\n".repeat(falso.lineas));
            // El detalle de una orden fallida sale recortado (H1): uno largo solo llega por un error de lanzarla.
            if falso.lineas > 0 {
                return Err(ErrorEjecutar::Io(detalle));
            }
            return Ok(Salida {
                codigo: Some(1),
                stdout: String::new(),
                stderr: detalle,
            });
        }
        if cambia {
            *falso.instalada.lock().unwrap() = falso.publicada;
        }
        if orden.starts_with("claude plugin marketplace add") {
            *falso.carpeta.lock().unwrap() = None;
        }
        let carpeta = *falso.carpeta.lock().unwrap();
        let stdout = match orden.as_str() {
            "claude plugin list --json" => {
                let mut entradas = Vec::new();
                if falso.inline {
                    entradas.push(r#"{"id":"gvterm@inline","version":"0.0.0"}"#.to_string());
                }
                if let Some(v) = *falso.instalada.lock().unwrap() {
                    entradas.push(format!(r#"{{"id":"gvterm@gvterm","version":"{v}"}}"#));
                }
                if let Some(carpeta) = falso.omitida {
                    entradas.push(format!(
                        r#"{{"id":"gvterm@gvterm","version":"0.1.0","scope":"project","projectPath":"{carpeta}"}}"#
                    ));
                }
                let cambiado = falso.veces("claude plugin install") > 0;
                if let Some(carpeta) = falso.proyecto
                    && (!falso.proyecto_tras_cambiar || cambiado)
                {
                    entradas.push(format!(
                        r#"{{"id":"gvterm@gvterm","version":"0.1.0","scope":"local","projectPath":"{carpeta}"}}"#
                    ));
                }
                format!("[{}]", entradas.join(","))
            }
            "claude plugin marketplace list --json" if carpeta.is_some() => {
                let ruta = carpeta.unwrap_or_default();
                format!(
                    r#"[{{"name":"gvterm","source":"directory","path":"{ruta}","installLocation":"{ruta}"}}]"#
                )
            }
            "claude plugin marketplace list --json" => {
                r#"[{"name":"gvterm","source":"github","repo":"Zeldris/galivelop-terminal","installLocation":"/casa/mkt"}]"#.into()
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
        sigue_tema: false,
        abrir_enlace: Arc::new(|_: &str| {}),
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
fn puesto_a_mano_no_ofrece_instalar() {
    let falso = Arc::new(Falso {
        inline: true,
        ..Falso::con(None)
    });
    let mut prueba = abrir(&falso, Idioma::Es);
    let aviso = "Puesto a mano en ~/.claude/mods/gvterm: no hace falta instalarlo.";
    let desde = Instant::now();
    while !textos(&prueba).iter().any(|t| t.contains(aviso)) {
        assert!(
            desde.elapsed() < Duration::from_secs(10),
            "{:?}",
            textos(&prueba)
        );
        prueba.poll_n(Duration::from_millis(5), 1);
    }
    prueba.sync_and_update();
    assert!(se_ve(&prueba, "a mano"), "{:?}", textos(&prueba));
    assert!(!se_ve(&prueba, "INSTALAR") && !se_ve(&prueba, "ACTUALIZAR"));
    assert_eq!(falso.veces("claude plugin install"), 0);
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
fn con_marketplace_de_carpeta_avisa_antes_de_sustituirlo() {
    for (instalada, idioma, boton, aviso, hecho) in [
        (
            Some("0.1.0"),
            Idioma::Es,
            "ACTUALIZAR",
            "El Mod viene de /casa/mod. Si pulsas Actualizar, pasa a venir de GitHub.",
            "✓ al día",
        ),
        (
            None,
            Idioma::En,
            "INSTALL",
            "The Mod comes from /casa/mod. If you press Install, it will come from GitHub instead.",
            "✓ up to date",
        ),
    ] {
        let falso = Arc::new(Falso {
            carpeta: Mutex::new(Some("/casa/mod")),
            ..Falso::con(instalada)
        });
        let mut prueba = abrir(&falso, idioma);
        esperar(&mut prueba, aviso);
        // Solo lee hasta que se pulsa.
        assert_eq!(falso.veces("claude plugin marketplace remove"), 0);
        pulsar(&mut prueba, boton);
        esperar(&mut prueba, hecho);
        assert!(!se_ve(&prueba, aviso), "{:?}", textos(&prueba));
        assert_eq!(falso.veces("claude plugin marketplace remove"), 1);
    }
}

#[test]
fn las_carpetas_omitidas_se_ensenan_acabe_bien_o_mal() {
    for (falla, idioma, boton, hecho, aviso) in [
        (
            false,
            Idioma::Es,
            "ACTUALIZAR",
            "✓ al día",
            "El Mod no se ha repuesto ni actualizado en estas carpetas porque no existen (borradas o sin montar):",
        ),
        (
            true,
            Idioma::En,
            "UPDATE",
            "✗ Failed",
            "The Mod was not put back or updated in these folders because they do not exist (deleted or not mounted):",
        ),
    ] {
        let falso = Arc::new(Falso {
            omitida: Some("/no/existe/proyecto"),
            falla,
            ..Falso::con(Some("0.1.0"))
        });
        let mut prueba = abrir(&falso, idioma);
        esperar(&mut prueba, boton);
        assert!(!se_ve(&prueba, aviso), "{:?}", textos(&prueba));
        pulsar(&mut prueba, boton);
        esperar(&mut prueba, aviso);
        esperar(&mut prueba, hecho);
        assert!(
            se_ve(&prueba, "/no/existe/proyecto"),
            "{:?}",
            textos(&prueba)
        );
    }
}

/// Un proyecto de verdad, con el Mod, cuyo `settings.local.json` es una tubería sin escritor: se ve que está, pero
/// instalar o actualizar no acaba de leerlo.
#[cfg(unix)]
#[test]
fn la_carpeta_que_no_contesta_se_dice_en_el_idioma_de_la_pantalla() {
    for (falla, idioma, boton, frase) in [
        (
            false,
            Idioma::En,
            "UPDATE",
            "the folder did not answer in 5 s; the Mod was not put back or updated in it",
        ),
        // Con otro fallo, la frase va dentro de la lista de fallos.
        (
            true,
            Idioma::En,
            "UPDATE",
            "the folder did not answer in 5 s; the Mod was not put back or updated in it",
        ),
        (
            false,
            Idioma::Es,
            "ACTUALIZAR",
            "la carpeta no contestó en 5 s; el Mod no se ha repuesto ni actualizado en ella",
        ),
    ] {
        let dir = tempfile::tempdir().unwrap();
        std::fs::create_dir(dir.path().join(".claude")).unwrap();
        let hecha = std::process::Command::new("mkfifo")
            .arg(dir.path().join(".claude").join("settings.local.json"))
            .status()
            .unwrap();
        assert!(hecha.success());
        let falso = Arc::new(Falso {
            proyecto: Some(dir.path().display().to_string().leak()),
            falla,
            ..Falso::con(Some("0.1.0"))
        });
        let mut prueba = abrir(&falso, idioma);
        pulsar(&mut prueba, boton);
        let hecho = if idioma == Idioma::Es {
            "✗ No se pudo"
        } else {
            "✗ Failed"
        };
        esperar(&mut prueba, hecho);
        let salen = textos(&prueba);
        let detalle = salen
            .iter()
            .find(|t| t.contains(&dir.path().display().to_string()))
            .unwrap_or_else(|| panic!("sin la carpeta: {salen:?}"));
        assert!(detalle.contains(frase), "{detalle}");
        assert_eq!(detalle.contains("disco lleno"), falla, "{detalle}");
    }
}

#[test]
fn con_otra_instalacion_se_avisa_de_la_carpeta_que_no_contesta() {
    for (idioma, hecho, aviso) in [
        (
            Idioma::Es,
            "✓ al día",
            "Estas carpetas no contestaron a tiempo y su versión no cuenta aquí:",
        ),
        (
            Idioma::En,
            "✓ up to date",
            "These folders did not answer in time, so their version is not counted here:",
        ),
    ] {
        let falso = Arc::new(Falso {
            proyecto: Some("/colgada/proyecto"),
            ..Falso::con(Some("0.2.0"))
        });
        let mut prueba = abrir(&falso, idioma);
        esperar(&mut prueba, hecho);
        assert!(se_ve(&prueba, aviso), "{:?}", textos(&prueba));
        assert!(se_ve(&prueba, "/colgada/proyecto"), "{:?}", textos(&prueba));
    }
}

#[test]
fn sin_saber_si_esta_instalado_no_ofrece_instalar_y_deja_reintentar() {
    // Antes se leyó «sin instalar»: ese botón no puede quedarse.
    let falso = Arc::new(Falso {
        proyecto: Some("/colgada/proyecto"),
        proyecto_tras_cambiar: true,
        falla: true,
        ..Falso::con(None)
    });
    let mut prueba = abrir(&falso, Idioma::Es);
    pulsar(&mut prueba, "INSTALAR");
    esperar(&mut prueba, "✗ No se pudo leer el estado del Mod.");
    asentar(&mut prueba);
    assert!(se_ve(&prueba, "No se sabe si el Mod está instalado."));
    assert!(
        se_ve(
            &prueba,
            "Detalle: estas carpetas no contestaron en 5 s:\n/colgada/proyecto"
        ),
        "{:?}",
        textos(&prueba)
    );
    assert!(!se_ve(&prueba, "INSTALAR") && !se_ve(&prueba, "◌ sin instalar"));
    assert!(!desactivado(&prueba, "REINTENTAR"));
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

/// El rectángulo del único texto igual a `texto`: izquierda, arriba, derecha y abajo.
fn area(prueba: &TestingRunner, texto: &str) -> [f32; 4] {
    let halladas = prueba.find_many(|nodo, elemento| {
        Label::try_downcast(elemento)
            .filter(|l| l.text == texto)
            .map(|_| {
                let a = nodo.layout().area;
                [a.min_x(), a.min_y(), a.max_x(), a.max_y()]
            })
    });
    assert_eq!(halladas.len(), 1, "{texto}: {halladas:?}");
    halladas[0]
}

fn abrir_a(falso: &Arc<Falso>, idioma: Idioma, ancho: f32) -> TestingRunner {
    let app = gvterm::app_con(entorno(falso, idioma));
    let tam = (ancho, tema::ALTO_VENTANA as f32);
    let (mut prueba, ()) = TestingRunner::new(app, tam.into(), |_| {}, 1.0);
    prueba.sync_and_update();
    prueba
}

#[test]
fn en_una_ventana_estrecha_la_accion_baja_bajo_las_cifras() {
    for (idioma, chip, boton) in [
        (Idioma::Es, "◌ Hay una versión nueva.", "ACTUALIZAR"),
        (Idioma::En, "◌ A new version is available.", "UPDATE"),
    ] {
        let mut prueba = abrir_a(&Arc::new(Falso::con(Some("0.1.0"))), idioma, 420.);
        esperar(&mut prueba, chip);
        asentar(&mut prueba);
        let cifra = area(&prueba, "0.2.0");
        let estado = area(&prueba, chip);
        let accion = area(&prueba, boton);
        assert!(estado[1] >= cifra[3], "{chip} {estado:?} sobre {cifra:?}");
        assert!(
            estado[3] - estado[1] < 2. * tema::TAM_DATOS * 1.4,
            "{chip} partido: {estado:?}"
        );
        for a in [cifra, estado, accion] {
            assert!(a[0] >= 0. && a[2] <= 420., "desborda: {a:?}");
        }
    }
}

#[test]
fn en_la_ventana_minima_la_cabecera_no_se_pisa() {
    let ancho = gvterm::ANCHO_MINIMO as f32;
    let mut prueba = abrir_a(&Arc::new(Falso::con(Some("0.1.0"))), Idioma::Es, ancho);
    esperar(&mut prueba, "0.2.0");
    asentar(&mut prueba);
    let titulo = area(&prueba, "GALIVELOP TERMINAL");
    let ayuda = area(&prueba, "AYUDA");
    let es = area(&prueba, "ES");
    let en = area(&prueba, "EN");
    // Los botones bajan a una segunda fila, sin pisar el título ni entre ellos.
    for boton in [ayuda, es, en] {
        assert!(boton[1] >= titulo[3], "{titulo:?} junto a {boton:?}");
        assert!(boton[0] >= 0. && boton[2] <= ancho, "desborda: {boton:?}");
    }
    assert!(ayuda[2] <= es[0], "{ayuda:?} sobre {es:?}");
    let version = area(&prueba, "0.2.0");
    assert!(
        version[3] - version[1] < 2. * tema::TAM_CIFRA * 1.4,
        "versión partida: {version:?}"
    );
}

#[test]
fn en_la_ventana_de_diseno_la_accion_va_a_la_derecha_de_las_cifras() {
    let mut prueba = abrir(&Arc::new(Falso::con(Some("0.1.0"))), Idioma::Es);
    esperar(&mut prueba, "ACTUALIZAR");
    asentar(&mut prueba);
    let cifra = area(&prueba, "0.2.0");
    let accion = area(&prueba, "ACTUALIZAR");
    assert!(
        accion[1] < cifra[3] + tema::ESP_32,
        "{accion:?} bajo {cifra:?}"
    );
    assert!(accion[0] > tema::ANCHO_VENTANA as f32 / 2., "{accion:?}");
}

#[test]
fn un_detalle_largo_se_alcanza_con_la_rueda_y_las_teclas() {
    let falso = Arc::new(Falso {
        lineas: 80,
        ..Falso::con(None)
    });
    *falso.no_lee.lock().unwrap() = true;
    let mut prueba = abrir(&falso, Idioma::Es);
    esperar(&mut prueba, "REINTENTAR");
    asentar(&mut prueba);
    let alto = tema::ALTO_VENTANA as f32;
    let cabecera = area(&prueba, "GALIVELOP TERMINAL");
    let arriba = area(&prueba, "REINTENTAR");
    assert!(arriba[1] > alto, "el caso no desborda: {arriba:?}");

    let girar = |prueba: &mut TestingRunner, cuanto: f64| {
        prueba.scroll((400., 400.), (0., cuanto));
        asentar(prueba);
    };
    let pulsar_tecla = |prueba: &mut TestingRunner, tecla: NamedKey| {
        prueba.press_key(Key::Named(tecla));
        asentar(prueba);
    };
    pulsar_tecla(&mut prueba, NamedKey::PageDown);
    assert!(area(&prueba, "REINTENTAR")[1] < arriba[1], "AvPág");
    pulsar_tecla(&mut prueba, NamedKey::Home);
    assert_eq!(area(&prueba, "REINTENTAR"), arriba, "Inicio");
    pulsar_tecla(&mut prueba, NamedKey::ArrowDown);
    assert_eq!(area(&prueba, "REINTENTAR")[1], arriba[1] - tema::PASO_TECLA);
    pulsar_tecla(&mut prueba, NamedKey::ArrowUp);
    assert_eq!(area(&prueba, "REINTENTAR"), arriba, "arriba");

    girar(&mut prueba, -100_000.);
    let abajo = area(&prueba, "REINTENTAR");
    assert!(abajo[1] > cabecera[3] && abajo[3] < alto, "{abajo:?}");
    // No pasa del final, y la cabecera no se mueve.
    pulsar_tecla(&mut prueba, NamedKey::End);
    assert_eq!(area(&prueba, "REINTENTAR"), abajo);
    assert_eq!(area(&prueba, "GALIVELOP TERMINAL"), cabecera);
    girar(&mut prueba, 100_000.);
    assert_eq!(area(&prueba, "REINTENTAR"), arriba, "no pasa del principio");

    girar(&mut prueba, -100_000.);
    *falso.no_lee.lock().unwrap() = false;
    pulsar(&mut prueba, "REINTENTAR");
    esperar(&mut prueba, "◌ sin instalar");
    asentar(&mut prueba);
    // Sin el error, el contenido vuelve a caber y a su sitio.
    assert!(area(&prueba, "PON AL DÍA")[1] > cabecera[3]);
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
