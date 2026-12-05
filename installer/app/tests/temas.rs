//! Los Temas de terminal en pantalla (T25), con un `Ejecutor` falso y unas `Rutas` dentro de una carpeta temporal.

use std::fs;
use std::path::Path;
use std::sync::{Arc, Mutex, MutexGuard};
use std::time::{Duration, Instant};

use freya::prelude::*;
use freya_testing::prelude::*;
use gvterm::ordenes::use_ocupado;
use gvterm::textos::Idioma;
use gvterm::{Entorno, tema};
use gvterm_nucleo::ejecutor::{Ejecutor, ErrorEjecutar, Salida};
use gvterm_nucleo::rutas::{Rutas, Sistema};
use tempfile::TempDir;

/// Contesta con éxito y vacío a todo; con la compuerta tomada, las órdenes de `dconf` no acaban.
#[derive(Default)]
struct Falso {
    compuerta: Mutex<()>,
    ordenes: Mutex<Vec<String>>,
}

impl Falso {
    fn retener(&self) -> MutexGuard<'_, ()> {
        self.compuerta.lock().unwrap_or_else(|e| e.into_inner())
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
        let orden = format!("{programa} {}", args.join(" "));
        self.0.ordenes.lock().unwrap().push(orden);
        if programa == "dconf" {
            drop(self.0.retener());
        }
        Ok(Salida {
            codigo: Some(0),
            stdout: if args.contains(&"list") { "[]" } else { "" }.into(),
            stderr: String::new(),
        })
    }
}

/// Un equipo de mentira con esos ejecutables en su `PATH`: todo cuelga de la carpeta temporal.
fn equipo(ejecutables: &[&str]) -> (TempDir, Rutas) {
    let t = tempfile::tempdir().unwrap();
    let raiz = t.path();
    let bin = raiz.join("bin");
    fs::create_dir_all(&bin).unwrap();
    for nombre in ejecutables {
        ejecutable(&bin.join(nombre));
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
    (t, rutas)
}

fn ejecutable(ruta: &Path) {
    fs::write(ruta, "").unwrap();
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        fs::set_permissions(ruta, fs::Permissions::from_mode(0o755)).unwrap();
    }
}

fn abrir(falso: &Arc<Falso>, rutas: &Rutas) -> TestingRunner {
    let app = gvterm::app_con(Entorno {
        ejecutor: Arc::new(Compartido(falso.clone())),
        rutas: Ok(rutas.clone()),
        sistema: Sistema::Linux,
        idioma: Idioma::Es,
    });
    // Alta: así todo el bloque queda a la vista y se puede pulsar.
    let tam = (tema::ANCHO_VENTANA as f32, 1600.);
    let (mut prueba, ()) = TestingRunner::new(app, tam.into(), |_| {}, 1.0);
    prueba.sync_and_update();
    esperar(&mut prueba, "TEMAS DE TERMINAL");
    esperar(&mut prueba, "Konsole");
    asentar(&mut prueba);
    prueba
}

fn textos(prueba: &TestingRunner) -> Vec<String> {
    prueba.find_many(|_, elemento| Label::try_downcast(elemento).map(|l| l.text.to_string()))
}

fn se_ve(prueba: &TestingRunner, texto: &str) -> bool {
    textos(prueba).iter().any(|t| t == texto)
}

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

/// El control llamado `nombre`: si está desactivado, si está marcado y su centro.
fn control(prueba: &TestingRunner, nombre: &str) -> (bool, bool, (f64, f64)) {
    let hallados = prueba.find_many(|nodo, elemento| {
        let a11y = &elemento.accessibility().builder;
        (a11y.label() == Some(nombre) && a11y.role() != AccessibilityRole::AlertDialog).then(|| {
            let centro = nodo.layout().area.center();
            (
                a11y.is_disabled(),
                a11y.toggled() == Some(true.into()),
                (f64::from(centro.x), f64::from(centro.y)),
            )
        })
    });
    assert_eq!(hallados.len(), 1, "control {nombre}: {}", hallados.len());
    hallados[0]
}

fn desactivado(prueba: &TestingRunner, nombre: &str) -> bool {
    control(prueba, nombre).0
}

fn marcado(prueba: &TestingRunner, nombre: &str) -> bool {
    control(prueba, nombre).1
}

fn pulsar(prueba: &mut TestingRunner, nombre: &str) {
    let en = control(prueba, nombre).2;
    prueba.click_cursor(en);
    asentar(prueba);
}

fn tema_de_kitty(rutas: &Rutas) -> bool {
    rutas.config.join("kitty").exists()
}

#[test]
fn un_emulador_no_encontrado_no_se_puede_marcar() {
    let (_t, rutas) = equipo(&["kitty", "konsole"]);
    let mut prueba = abrir(&Arc::new(Falso::default()), &rutas);
    assert!(!desactivado(&prueba, "Kitty"));
    assert!(desactivado(&prueba, "Alacritty"));
    assert!(se_ve(&prueba, "◌ no encontrado") && se_ve(&prueba, "encontrado"));
    assert!(desactivado(&prueba, "APLICAR") && desactivado(&prueba, "QUITAR"));
    assert!(se_ve(&prueba, "Marca al menos un emulador."));
    pulsar(&mut prueba, "Alacritty");
    assert!(!marcado(&prueba, "Alacritty"));
    assert!(desactivado(&prueba, "APLICAR"));
    pulsar(&mut prueba, "Kitty");
    assert!(marcado(&prueba, "Kitty"));
    assert!(!desactivado(&prueba, "APLICAR") && !desactivado(&prueba, "QUITAR"));
    for nota in [
        "En Konsole, el Tema no fija el color de la selección.",
        "El Tema se ve en las ventanas nuevas del emulador.",
    ] {
        assert!(se_ve(&prueba, nota), "{nota}");
    }
    assert!(!textos(&prueba).iter().any(|t| t.contains("colorScheme")));
}

#[test]
fn quitar_pide_confirmacion_y_cancelar_no_corre_nada() {
    let (_t, rutas) = equipo(&["kitty", "konsole"]);
    let falso = Arc::new(Falso::default());
    let mut prueba = abrir(&falso, &rutas);
    pulsar(&mut prueba, "Kitty");
    pulsar(&mut prueba, "APLICAR");
    esperar(&mut prueba, "✓ Kitty: hecho");
    esperar(&mut prueba, "✓ aplicado");
    asentar(&mut prueba);
    let aviso = |prueba: &TestingRunner| {
        textos(prueba)
            .iter()
            .any(|t| t.starts_with("Quitar el Tema devuelve") && t.ends_with("en: Kitty."))
    };
    let intacto = |prueba: &TestingRunner| {
        assert!(se_ve(prueba, "✓ aplicado") && tema_de_kitty(&rutas));
        assert!(!textos(prueba).iter().any(|t| t.starts_with("● ")));
    };

    pulsar(&mut prueba, "QUITAR");
    assert!(aviso(&prueba), "{:?}", textos(&prueba));
    intacto(&prueba);
    for nombre in ["Kitty", "claro", "APLICAR", "QUITAR"] {
        assert!(desactivado(&prueba, nombre), "{nombre}");
    }
    pulsar(&mut prueba, "CANCELAR");
    assert!(!aviso(&prueba));
    intacto(&prueba);
    assert!(!desactivado(&prueba, "APLICAR"));

    // Cancelar tiene el foco al abrirse el aviso: Intro cancela.
    pulsar(&mut prueba, "QUITAR");
    prueba.press_key(Key::Named(NamedKey::Enter));
    asentar(&mut prueba);
    assert!(!aviso(&prueba), "Intro no cancela");
    intacto(&prueba);
    // Y el foco ha vuelto a Quitar: Intro lo abre otra vez, y Escape lo cierra.
    prueba.press_key(Key::Named(NamedKey::Enter));
    asentar(&mut prueba);
    assert!(aviso(&prueba), "el foco no vuelve a Quitar");
    prueba.press_key(Key::Named(NamedKey::Escape));
    asentar(&mut prueba);
    assert!(!aviso(&prueba), "Escape no cancela");
    intacto(&prueba);

    pulsar(&mut prueba, "QUITAR");
    pulsar(&mut prueba, "CONFIRMAR");
    esperar(&mut prueba, "encontrado");
    esperar(&mut prueba, "✓ Kitty: hecho");
    asentar(&mut prueba);
    assert!(!se_ve(&prueba, "✓ aplicado"));
}

#[test]
fn mientras_corre_una_orden_todo_esta_desactivado() {
    let (_t, rutas) = equipo(&["kitty", "konsole", "gnome-terminal"]);
    let falso = Arc::new(Falso::default());
    let mut prueba = abrir(&falso, &rutas);
    pulsar(&mut prueba, "GNOME Terminal");
    let retenida = falso.retener();
    pulsar(&mut prueba, "APLICAR");
    esperar(&mut prueba, "● Aplicando el Tema…");
    for nombre in [
        "Kitty",
        "GNOME Terminal",
        "oscuro",
        "claro",
        "APLICAR",
        "QUITAR",
    ] {
        assert!(desactivado(&prueba, nombre), "{nombre}");
    }
    pulsar(&mut prueba, "Kitty");
    assert!(!marcado(&prueba, "Kitty"));
    drop(retenida);
    let desde = Instant::now();
    while textos(&prueba).iter().any(|t| t.starts_with("● ")) {
        assert!(desde.elapsed() < Duration::from_secs(10), "no acaba");
        prueba.poll_n(Duration::from_millis(5), 1);
        prueba.sync_and_update();
    }
    asentar(&mut prueba);
    assert!(!desactivado(&prueba, "Kitty") && !desactivado(&prueba, "APLICAR"));
}

#[test]
fn cada_resultado_sale_con_su_icono() {
    let (_t, rutas) = equipo(&["kitty", "konsole", "alacritty"]);
    // Una configuración que no se puede leer: es una carpeta.
    fs::create_dir_all(rutas.config.join("alacritty").join("alacritty.toml")).unwrap();
    let mut prueba = abrir(&Arc::new(Falso::default()), &rutas);
    pulsar(&mut prueba, "Kitty");
    pulsar(&mut prueba, "Alacritty");
    pulsar(&mut prueba, "claro");
    assert!(marcado(&prueba, "claro") && !marcado(&prueba, "oscuro"));
    pulsar(&mut prueba, "APLICAR");
    esperar(&mut prueba, "✓ Kitty: hecho");
    asentar(&mut prueba);
    let salen = textos(&prueba);
    assert!(
        salen.iter().any(|t| t.starts_with("✗ Alacritty: ")),
        "{salen:?}"
    );
    assert!(!se_ve(&prueba, "✓ Alacritty: hecho"));
    // Cambiar de modo vacía los resultados.
    pulsar(&mut prueba, "oscuro");
    assert!(!se_ve(&prueba, "✓ Kitty: hecho"));
}

#[test]
fn el_resultado_de_la_orden_no_espera_a_la_relectura() {
    static RELECTURA: Mutex<()> = Mutex::new(());
    fn app() -> Element {
        let ocupado = use_ocupado::<u8>();
        let mut visto = use_state(Vec::<&'static str>::new);
        use_hook(|| {
            ocupado.lanzar_y_releer(
                1,
                || "orden",
                move |r| visto.write().push(r),
                || {
                    drop(RELECTURA.lock().unwrap_or_else(|e| e.into_inner()));
                    "relectura"
                },
                move |r| visto.write().push(r),
            )
        });
        let estado = if ocupado.en_curso().is_some() {
            "en curso"
        } else {
            "libre"
        };
        label()
            .text(format!("{} {estado}", visto.read().join(" ")))
            .into()
    }
    let retenida = RELECTURA.lock().unwrap();
    let mut prueba = launch_test(app);
    esperar(&mut prueba, "orden en curso");
    drop(retenida);
    esperar(&mut prueba, "orden relectura libre");
}
