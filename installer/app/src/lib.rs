//! La interfaz del Instalador de Galivelop Terminal en Freya, sobre el núcleo (`gvterm-nucleo`): la cabecera, la
//! banda del Mod y los Temas de terminal sobre papel cuadriculado (T25).

use freya::prelude::*;

pub mod ayuda;
pub mod boton;
mod cabecera;
pub mod desplazable;
pub mod enlace;
pub mod marca_opcion;
mod mod_banda;
pub mod ordenes;
pub mod piezas;
pub mod sin_gpu;
pub mod tema;
#[cfg(target_os = "linux")]
pub mod tema_linux;
mod temas_bloque;
pub mod textos;

pub use ordenes::Entorno;

/// El fondo de la ventana: carga las tipografías y pinta el papel de la paleta del sistema.
fn lienzo() -> Rect {
    // Aquí y no en el arranque: así el test monta lo mismo que carga las tipografías.
    use_hook(|| {
        for (familia, datos) in tema::FUENTES {
            Platform::get().load_font(familia, datos);
        }
    });
    let paleta = tema::paleta_del_sistema();
    rect()
        .expanded()
        .background(tema::papel(paleta))
        .color(paleta.tinta)
        .font_family(tema::FUENTE_CUERPO)
        .font_size(tema::TAM_CUERPO)
}

/// La ventana sin pantalla: solo el papel, para probar el fondo y las tipografías sin órdenes.
pub fn app() -> Element {
    lienzo().into()
}

/// Componente raíz de la ventana: la pantalla, sobre el `entorno` que se le dé.
pub fn app_con(entorno: Entorno) -> impl Fn() -> Element + 'static {
    move || {
        use_provide_context(|| entorno.clone());
        let inicial = entorno.idioma;
        #[cfg(target_os = "linux")]
        if entorno.sigue_tema {
            tema_linux::seguir();
        }
        // El idioma parte del sistema (Q-62) y se cambia en la cabecera; no se guarda.
        let idioma = use_state(move || inicial);
        // La Ayuda desmonta la pantalla principal: lo que esta sabe y sus órdenes en curso viven aquí.
        let ayuda = use_state(|| false);
        let banda = mod_banda::use_memoria(&entorno);
        let temas = temas_bloque::use_memoria(&entorno);
        let vista = if *ayuda.read() {
            ayuda::Ayuda { idioma }.into_element()
        } else {
            desplazable::Desplazable {
                hijos: vec![
                    mod_banda::BandaMod {
                        idioma,
                        memoria: banda,
                    }
                    .into_element(),
                    temas_bloque::BloqueTemas {
                        idioma,
                        memoria: temas,
                    }
                    .into_element(),
                ],
            }
            .into_element()
        };
        lienzo()
            .child(cabecera::Cabecera { idioma, ayuda })
            .child(vista)
            .into()
    }
}

/// El ancho mínimo de la ventana (H13). A este ancho los botones de la cabecera no caben junto al título y bajan a una
/// segunda fila; por debajo, la versión publicada se parte.
pub const ANCHO_MINIMO: f64 = 400.0;
/// El alto mínimo: el cuerpo se desplaza, así que basta con la cabecera (una o dos filas) y una franja útil del cuerpo.
pub const ALTO_MINIMO: f64 = 360.0;

/// El nombre del `.desktop` de la entrada de menú (el del binario): KDE Wayland saca de él el icono de la ventana.
const APP_ID: &str = "galivelop-terminal";

/// La ventana principal, con su tamaño de diseño y el icono de la aplicación, sobre el sistema de verdad.
pub fn ventana() -> WindowConfig {
    WindowConfig::new(app_con(Entorno::del_sistema()))
        .with_title(textos::PRODUCTO)
        .with_size(tema::ANCHO_VENTANA, tema::ALTO_VENTANA)
        .with_min_size(ANCHO_MINIMO, ALTO_MINIMO)
        .with_app_id(APP_ID)
        // El de X11; Wayland no deja ponerlo.
        .with_icon(LaunchConfig::window_icon(include_bytes!(
            "../iconos/icon.png"
        )))
}

/// El arranque: la ventana principal, con la tipografía del cuerpo por defecto (las carga el componente raíz), y la
/// `guardia` pendiente de su primera pantalla pintada.
pub fn lanzamiento(guardia: &sin_gpu::Guardia) -> LaunchConfig {
    let config = LaunchConfig::new()
        .with_default_font(tema::FUENTE_CUERPO)
        .with_window(ventana());
    sin_gpu::vigilar(config, guardia)
}

#[cfg(test)]
mod tests {
    use freya_testing::prelude::*;

    #[test]
    fn el_papel_se_monta() {
        let mut runner = launch_test(super::app);
        runner.sync_and_update();
    }

    #[test]
    fn la_ventana_lleva_el_icono_y_el_nombre_de_su_entrada_de_menu() {
        // `WindowConfig` no deja leer sus campos: solo su `Debug`.
        let ventana = format!("{:?}", super::ventana());
        assert!(
            ventana.contains(r#"app_id: Some("galivelop-terminal")"#),
            "{ventana}"
        );
        assert!(ventana.contains("icon: Some("), "sin icono de ventana");
    }
}
