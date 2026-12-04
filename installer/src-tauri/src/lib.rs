//! Instalador de Galivelop Terminal: la ventana de Tauri sobre el núcleo (`gvterm-nucleo`).

mod comandos;
mod errores;

use comandos::{InfoEmulador, ModoTema, ResultadoEmulador};
use errores::ErrorComando;
use gvterm_nucleo::ejecutor::EjecutorSistema;
use gvterm_nucleo::plugin::EstadoMod;
use gvterm_nucleo::rutas::{Rutas, Sistema};

/// Lanza la función bloqueante fuera del hilo de la interfaz.
async fn en_segundo_plano<T: Send + 'static>(
    f: impl FnOnce() -> Result<T, ErrorComando> + Send + 'static,
) -> Result<T, ErrorComando> {
    tauri::async_runtime::spawn_blocking(f)
        .await
        .map_err(|e| ErrorComando::new("tarea_interrumpida", e.to_string()))?
}

#[tauri::command]
async fn estado_mod() -> Result<EstadoMod, ErrorComando> {
    en_segundo_plano(|| comandos::estado_mod(&EjecutorSistema)).await
}

#[tauri::command]
async fn instalar_mod() -> Result<(), ErrorComando> {
    en_segundo_plano(|| comandos::instalar_mod(&EjecutorSistema)).await
}

#[tauri::command]
async fn actualizar_mod() -> Result<(), ErrorComando> {
    en_segundo_plano(|| comandos::actualizar_mod(&EjecutorSistema)).await
}

#[tauri::command]
async fn emuladores() -> Result<Vec<InfoEmulador>, ErrorComando> {
    en_segundo_plano(|| comandos::emuladores(&Rutas::del_sistema()?, Sistema::actual())).await
}

#[tauri::command]
async fn aplicar_tema(
    ids: Vec<String>,
    modo: ModoTema,
) -> Result<Vec<ResultadoEmulador>, ErrorComando> {
    en_segundo_plano(move || {
        Ok(comandos::aplicar_tema(
            &ids,
            modo,
            &EjecutorSistema,
            &Rutas::del_sistema()?,
            Sistema::actual(),
        ))
    })
    .await
}

#[tauri::command]
async fn quitar_tema(ids: Vec<String>) -> Result<Vec<ResultadoEmulador>, ErrorComando> {
    en_segundo_plano(move || {
        Ok(comandos::quitar_tema(
            &ids,
            &EjecutorSistema,
            &Rutas::del_sistema()?,
            Sistema::actual(),
        ))
    })
    .await
}

/// Arranca la aplicación.
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            estado_mod,
            instalar_mod,
            actualizar_mod,
            emuladores,
            aplicar_tema,
            quitar_tema
        ])
        .run(tauri::generate_context!())
        .expect("no se pudo arrancar el Instalador de Galivelop Terminal");
}
