//! La interfaz del Instalador de Galivelop Terminal en Freya, sobre el núcleo (`gvterm-nucleo`): la cabecera, la
//! banda del Mod y los Temas de terminal sobre papel cuadriculado (T25).

use freya::prelude::*;

pub mod boton;
mod cabecera;
pub mod desplazable;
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
        lienzo()
            .child(cabecera::Cabecera { idioma })
            .child(desplazable::Desplazable {
                hijos: vec![
                    mod_banda::BandaMod { idioma }.into_element(),
                    temas_bloque::BloqueTemas { idioma }.into_element(),
                ],
            })
            .into()
    }
}

/// El ancho mínimo de la ventana (H13): lo pide la cabecera. Medido con la letra de la marca, el título acaba a
/// 254 px y el grupo de idiomas ocupa 120 px con el margen derecho; con `ESP_24` entre ambos salen 398, que se
/// redondea a 400. Por debajo, el título toca «ES» y la versión publicada se parte.
pub const ANCHO_MINIMO: f64 = 400.0;
/// El alto mínimo: el cuerpo se desplaza, así que basta con la cabecera (64 px) y una franja útil del cuerpo.
pub const ALTO_MINIMO: f64 = 360.0;

/// La ventana principal, con su tamaño de diseño, sobre el sistema de verdad.
pub fn ventana() -> WindowConfig {
    WindowConfig::new(app_con(Entorno::del_sistema()))
        .with_title(textos::PRODUCTO)
        .with_size(tema::ANCHO_VENTANA, tema::ALTO_VENTANA)
        .with_min_size(ANCHO_MINIMO, ALTO_MINIMO)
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
}
