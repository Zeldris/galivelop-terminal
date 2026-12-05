//! Binario `galivelop-terminal`: abre la ventana de la biblioteca.
// Sin consola extra en Windows en release.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use freya::prelude::{LaunchConfig, launch};

fn main() {
    launch(LaunchConfig::new().with_window(gvterm::ventana()));
}
