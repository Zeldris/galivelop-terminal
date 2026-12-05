//! La interfaz del Instalador de Galivelop Terminal en Freya, sobre el núcleo (`gvterm-nucleo`). Por ahora, la
//! ventana vacía (T25).

use freya::prelude::*;

pub mod tema;

const TITULO: &str = "Galivelop Terminal";

/// Componente raíz de la ventana.
pub fn app() -> Element {
    rect().expanded().into()
}

/// La ventana principal, con su tamaño de diseño.
pub fn ventana() -> WindowConfig {
    WindowConfig::new(app)
        .with_title(TITULO)
        .with_size(tema::ANCHO_VENTANA, tema::ALTO_VENTANA)
}

/// El arranque: la ventana principal con las tipografías del binario cargadas y la del cuerpo por defecto.
pub fn lanzamiento() -> LaunchConfig {
    tema::FUENTES
        .iter()
        .fold(LaunchConfig::new(), |config, &(familia, datos)| {
            config.with_font(familia, datos)
        })
        .with_default_font(tema::FUENTE_CUERPO)
        .with_window(ventana())
}

#[cfg(test)]
mod tests {
    use freya_testing::prelude::*;

    #[test]
    fn la_ventana_vacia_se_monta() {
        let mut runner = launch_test(super::app);
        runner.sync_and_update();
    }
}
