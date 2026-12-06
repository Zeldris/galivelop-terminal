//! Cerrar la ventana para las órdenes en marcha (H12). Va aparte: `matar_hijos` no deja lanzar nada más en el
//! proceso.

#![cfg(unix)]

use std::time::{Duration, Instant};

use gvterm_nucleo::ejecutor::{Ejecutor, EjecutorSistema, ErrorEjecutar, matar_hijos};

#[test]
fn cerrar_para_las_ordenes_en_marcha_y_no_deja_lanzar_mas() {
    let antes = Instant::now();
    let colgada =
        std::thread::spawn(|| EjecutorSistema.ejecutar("sh", &["-c", "sleep 30 & sleep 30"]));
    // Hasta que la orden está en marcha.
    std::thread::sleep(Duration::from_millis(500));
    matar_hijos();
    let salida = colgada.join().unwrap().unwrap();
    assert!(
        antes.elapsed() < Duration::from_secs(10),
        "la orden siguió viva: {:?}",
        antes.elapsed()
    );
    // Murió por la señal, sin código.
    assert_eq!(salida.codigo, None);
    assert_eq!(
        EjecutorSistema.ejecutar("true", &[]),
        Err(ErrorEjecutar::Io("la ventana se cerró".into()))
    );
}
