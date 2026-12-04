//! Instalador de Galivelop Terminal: la ventana de Tauri sobre el núcleo (`gvterm-nucleo`, que se enlaza en el paso 3).

/// Arranca la aplicación.
pub fn run() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("no se pudo arrancar el Instalador de Galivelop Terminal");
}
