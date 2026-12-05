//! La interfaz del Instalador de Galivelop Terminal en Freya, sobre el núcleo (`gvterm-nucleo`). Por ahora, la
//! ventana vacía (T25).

use freya::prelude::*;

const TITULO: &str = "Galivelop Terminal";
const ANCHO: f64 = 960.0;
const ALTO: f64 = 720.0;

/// Componente raíz de la ventana.
pub fn app() -> Element {
    rect().expanded().into()
}

/// La ventana principal, con su tamaño de diseño.
pub fn ventana() -> WindowConfig {
    WindowConfig::new(app)
        .with_title(TITULO)
        .with_size(ANCHO, ALTO)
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
