//! Binario `galivelop-terminal`: abre la ventana de la biblioteca.
// Sin consola extra en Windows en release.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use freya::prelude::launch;
use gvterm::sin_gpu::{self, Guardia};
use gvterm::textos::Idioma;

fn main() {
    // Antes de `launch`: Freya busca la GPU dentro y, si nada abre la ventana, entra en pánico.
    let guardia = Guardia::nueva();
    let texto = sin_gpu::mensaje(Idioma::del_sistema());
    guardia.instalar(move || sin_gpu::avisar_y_salir(&texto));
    launch(gvterm::lanzamiento(&guardia));
    // La ventana se cerró: una orden `claude` colgada no se queda viva, huérfana (H12).
    gvterm_nucleo::ejecutor::matar_hijos();
}
