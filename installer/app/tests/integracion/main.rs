//! Los tests de integración del Instalador con el arnés normal, en un solo binario (T34, Q-151): cada binario de test
//! enlaza Freya y Skia enteros, así que uno por archivo multiplicaba el tamaño de `target` y el tiempo de enlazado.
//!
//! Quedan aparte `ventana.rs`, que va sin arnés (`harness = false`) porque abre una ventana de verdad en el hilo
//! principal, y `sin_gpu.rs`, que cambia el `panic` hook del proceso: compartido con estos, lo pisaría mientras corren.

mod ayuda;
mod dibujo;
mod disposicion;
mod fuentes;
mod marca;
mod pantalla;
#[cfg(target_os = "linux")]
mod tema_linux;
mod temas;
mod textos;

/// El nombre con el que el arnés conoce un test de estos módulos, para relanzarlo solo en un proceso hijo con
/// `--exact`: su ruta sin el nombre del crate (`textos::el_idioma_del_sistema_sale_del_entorno`). `modulo` es el
/// `module_path!()` del test.
fn nombre_del_test(modulo: &str, test: &str) -> String {
    match modulo.split_once("::") {
        Some((_, ruta)) => format!("{ruta}::{test}"),
        None => test.to_owned(),
    }
}
