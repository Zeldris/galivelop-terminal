//! Instalador de Galivelop Terminal: la ventana de Tauri sobre el núcleo (`gvterm-nucleo`).

mod dto;

use dto::{ErrorComando, EstadoMod, InfoEmulador, ModoTema, ResultadoEmulador};
use gvterm_nucleo::acciones;
use gvterm_nucleo::ejecutor::EjecutorSistema;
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
    en_segundo_plano(|| Ok(acciones::estado_mod(&EjecutorSistema)?.into())).await
}

#[tauri::command]
async fn instalar_mod() -> Result<(), ErrorComando> {
    en_segundo_plano(|| Ok(acciones::instalar_mod(&EjecutorSistema)?)).await
}

#[tauri::command]
async fn actualizar_mod() -> Result<(), ErrorComando> {
    en_segundo_plano(|| Ok(acciones::actualizar_mod(&EjecutorSistema)?)).await
}

#[tauri::command]
async fn emuladores() -> Result<Vec<InfoEmulador>, ErrorComando> {
    en_segundo_plano(|| {
        let lista = acciones::emuladores(&Rutas::del_sistema()?, Sistema::actual())?;
        Ok(lista.into_iter().map(InfoEmulador::from).collect())
    })
    .await
}

#[tauri::command]
async fn aplicar_tema(
    ids: Vec<String>,
    modo: ModoTema,
) -> Result<Vec<ResultadoEmulador>, ErrorComando> {
    en_segundo_plano(move || {
        let resultados = acciones::aplicar_tema(
            &ids,
            modo.into(),
            &EjecutorSistema,
            &Rutas::del_sistema()?,
            Sistema::actual(),
        );
        Ok(resultados
            .into_iter()
            .map(ResultadoEmulador::from)
            .collect())
    })
    .await
}

#[tauri::command]
async fn quitar_tema(ids: Vec<String>) -> Result<Vec<ResultadoEmulador>, ErrorComando> {
    en_segundo_plano(move || {
        let resultados = acciones::quitar_tema(
            &ids,
            &EjecutorSistema,
            &Rutas::del_sistema()?,
            Sistema::actual(),
        );
        Ok(resultados
            .into_iter()
            .map(ResultadoEmulador::from)
            .collect())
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
