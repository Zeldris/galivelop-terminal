//! La interfaz del Instalador de Galivelop Terminal en Freya, sobre el núcleo (`gvterm-nucleo`). Por ahora, la
//! ventana vacía sobre papel cuadriculado (T25).

use freya::prelude::*;

pub mod tema;

const TITULO: &str = "Galivelop Terminal";

/// Componente raíz de la ventana.
pub fn app() -> Element {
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
        .into()
}

/// La ventana principal, con su tamaño de diseño.
pub fn ventana() -> WindowConfig {
    WindowConfig::new(app)
        .with_title(TITULO)
        .with_size(tema::ANCHO_VENTANA, tema::ALTO_VENTANA)
}

/// El arranque: la ventana principal, con la tipografía del cuerpo por defecto (las carga [`app`]).
pub fn lanzamiento() -> LaunchConfig {
    LaunchConfig::new()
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
