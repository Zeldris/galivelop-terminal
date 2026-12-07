//! La retícula, el chaflán y el tema del sistema (T25): la geometría de `tema.rs` y lo que de verdad se pinta.

use freya::engine::prelude::{AlphaType, ColorType, ImageInfo, SkImage, raster_n32_premul};
use freya::prelude::*;
use freya_testing::prelude::*;
use gvterm::tema::{self, CLARO, OSCURO};

/// El color del píxel en `(x, y)` de la ventana de prueba.
fn pixel(prueba: &mut TestingRunner, (x, y): (i32, i32)) -> Color {
    let imagen = SkImage::from_encoded(prueba.render()).expect("una imagen");
    let mut superficie = raster_n32_premul((1, 1)).expect("una superficie");
    superficie.canvas().draw_image(&imagen, (-x, -y), None);
    let formato = ImageInfo::new((1, 1), ColorType::RGBA8888, AlphaType::Unpremul, None);
    let mut rgba = [0u8; 4];
    assert!(
        superficie
            .canvas()
            .read_pixels(&formato, &mut rgba, 4, (0, 0))
    );
    Color::from_rgb(rgba[0], rgba[1], rgba[2])
}

#[test]
fn las_lineas_de_la_reticula_van_cada_24_px() {
    let lineas = |largo| tema::lineas_reticula(largo).collect::<Vec<_>>();
    for sin_sitio in [0.0, -5.0, f32::NAN] {
        assert!(lineas(sin_sitio).is_empty(), "{sin_sitio}");
    }
    assert_eq!(lineas(1.0), [0.0]);
    // La línea de x = 24 ya no cabe en 24 px.
    assert_eq!(lineas(24.0), [0.0]);
    assert_eq!(lineas(24.5), [0.0, 24.0]);
    assert_eq!(lineas(50.0), [0.0, 24.0, 48.0]);
    assert_eq!(lineas(72.0), [0.0, 24.0, 48.0]);
}

#[test]
fn el_chaflan_corta_solo_arriba_a_la_derecha() {
    assert_eq!(
        tema::contorno_chaflan(100.0, 50.0, tema::CHAFLAN_PANEL, 0.0),
        [
            (0.0, 0.0),
            (86.0, 0.0),
            (100.0, 14.0),
            (100.0, 50.0),
            (0.0, 50.0)
        ]
    );
}

#[test]
fn el_corte_no_pasa_del_lado_mas_corto() {
    // Más bajo que el corte, más estrecho y las dos cosas.
    assert_eq!(
        tema::contorno_chaflan(100.0, 6.0, 14.0, 0.0),
        [
            (0.0, 0.0),
            (94.0, 0.0),
            (100.0, 6.0),
            (100.0, 6.0),
            (0.0, 6.0)
        ]
    );
    assert_eq!(
        tema::contorno_chaflan(8.0, 50.0, 14.0, 0.0),
        [(0.0, 0.0), (0.0, 0.0), (8.0, 8.0), (8.0, 50.0), (0.0, 50.0)]
    );
    assert_eq!(
        tema::contorno_chaflan(8.0, 6.0, 28.0, 0.0),
        [(0.0, 0.0), (2.0, 0.0), (8.0, 6.0), (8.0, 6.0), (0.0, 6.0)]
    );
}

#[test]
fn sin_tamano_no_hay_contorno() {
    for (ancho, alto) in [(0.0, 0.0), (-3.0, -3.0)] {
        for dentro in [0.0, 1.0] {
            assert_eq!(
                tema::contorno_chaflan(ancho, alto, 14.0, dentro),
                [(0.0, 0.0); 5]
            );
        }
    }
    // Un borde más grueso que medio lado deja el interior sin área, no del revés.
    assert_eq!(tema::contorno_chaflan(1.0, 1.0, 14.0, 5.0), [(0.5, 0.5); 5]);
}

#[test]
fn el_interior_del_borde_queda_a_su_grosor_tambien_en_la_diagonal() {
    let [_, a, b, ..] = tema::contorno_chaflan(100.0, 50.0, 14.0, 0.0);
    let interior = tema::contorno_chaflan(100.0, 50.0, 14.0, 1.0);
    assert_eq!(interior[0], (1.0, 1.0));
    assert_eq!(interior[3], (99.0, 49.0));
    // La diagonal exterior es x - y = a.0 - a.1; la distancia de un punto a ella, la diferencia entre √2.
    assert_eq!(a.0 - a.1, b.0 - b.1);
    for (x, y) in [interior[1], interior[2]] {
        let distancia = ((a.0 - a.1) - (x - y)) / std::f32::consts::SQRT_2;
        assert!((distancia - 1.0).abs() < 1e-4, "{distancia}");
    }
}

/// Una ventana de 500×500 de papel claro y otra de oscuro, con un tamaño que no es múltiplo de 24.
#[test]
fn el_papel_se_pinta_con_sus_lineas() {
    fn claro() -> impl IntoElement {
        rect()
            .width(Size::px(50.0))
            .height(Size::px(30.0))
            .background(tema::papel(CLARO))
    }
    fn oscuro() -> impl IntoElement {
        rect().expanded().background(tema::papel(OSCURO))
    }
    let mut prueba = launch_test(claro);
    prueba.sync_and_update();
    for linea in [(0, 5), (5, 0), (24, 5), (48, 29), (5, 24), (49, 24)] {
        assert_eq!(pixel(&mut prueba, linea), CLARO.reticula, "{linea:?}");
    }
    for hueco in [(5, 5), (23, 23), (25, 25), (49, 29), (47, 5)] {
        assert_eq!(pixel(&mut prueba, hueco), CLARO.fondo, "{hueco:?}");
    }
    let mut prueba = launch_test(oscuro);
    prueba.sync_and_update();
    assert_eq!(pixel(&mut prueba, (480, 7)), OSCURO.reticula);
    assert_eq!(pixel(&mut prueba, (7, 480)), OSCURO.reticula);
    assert_eq!(pixel(&mut prueba, (499, 499)), OSCURO.fondo);
}

/// Un elemento de 100×60 con chaflán sobre un fondo distinto, desplazado para comprobar que se dibuja en su sitio.
fn sobre_panel(fondo: Fill) -> Rect {
    rect()
        .expanded()
        .background(CLARO.panel)
        .padding(10.0)
        .child(
            rect()
                .width(Size::px(100.0))
                .height(Size::px(60.0))
                .background(fondo),
        )
}

#[test]
fn el_chaflan_se_pinta_con_su_borde() {
    fn app() -> impl IntoElement {
        sobre_panel(tema::chaflan(
            tema::CHAFLAN_PANEL,
            CLARO.tinta,
            Some(CLARO.acento_vivo),
        ))
    }
    let mut prueba = launch_test(app);
    prueba.sync_and_update();
    let mut en = |x, y| pixel(&mut prueba, (10 + x, 10 + y));
    // La esquina cortada deja ver lo de detrás; las otras tres siguen rectas, con borde.
    assert_eq!(en(99, 0), CLARO.panel);
    assert_eq!(en(95, 2), CLARO.panel);
    for borde in [
        (0, 0),
        (0, 59),
        (99, 59),
        (50, 0),
        (0, 30),
        (99, 30),
        (50, 59),
    ] {
        assert_eq!(en(borde.0, borde.1), CLARO.acento_vivo, "{borde:?}");
    }
    for relleno in [(1, 1), (50, 30), (98, 58), (84, 2), (97, 16)] {
        assert_eq!(en(relleno.0, relleno.1), CLARO.tinta, "{relleno:?}");
    }
    // En la franja del borde diagonal, el píxel es casi todo borde (el resto, relleno suavizado): sin ese borde sería
    // relleno.
    let diagonal = en(91, 6);
    let borde = CLARO.acento_vivo;
    for (visto, esperado) in [
        (diagonal.r(), borde.r()),
        (diagonal.g(), borde.g()),
        (diagonal.b(), borde.b()),
    ] {
        assert!(
            visto.abs_diff(esperado) <= 45,
            "no es el borde diagonal: {diagonal:?}"
        );
    }
}

#[test]
fn cada_chaflan_de_la_marca_se_pinta_sin_borde() {
    fn panel() -> Rect {
        sobre_panel(tema::chaflan(tema::CHAFLAN_PANEL, CLARO.banda, None))
    }
    fn boton() -> Rect {
        sobre_panel(tema::chaflan(tema::CHAFLAN_BOTON, CLARO.banda, None))
    }
    fn banda() -> Rect {
        sobre_panel(tema::chaflan(tema::CHAFLAN_BANDA, CLARO.banda, None))
    }
    for (app, corte) in [
        (panel as fn() -> Rect, 14),
        (boton as fn() -> Rect, 10),
        (banda as fn() -> Rect, 28),
    ] {
        let mut prueba = launch_test(app);
        prueba.sync_and_update();
        let mut en = |x, y| pixel(&mut prueba, (10 + x, 10 + y));
        assert_eq!(en(0, 0), CLARO.banda);
        assert_eq!(en(99, 59), CLARO.banda);
        assert_eq!(en(99, 0), CLARO.panel);
        // A cada lado de la diagonal, a media altura del corte.
        let medio = corte / 2;
        assert_eq!(en(100 - medio - 3, medio), CLARO.banda, "{corte}");
        assert_eq!(en(100 - medio + 2, medio), CLARO.panel, "{corte}");
        assert_eq!(en(99, corte + 1), CLARO.banda, "{corte}");
    }
}

#[test]
fn claro_salvo_que_el_sistema_pida_oscuro() {
    assert_eq!(PreferredTheme::default(), PreferredTheme::Light);
    assert_eq!(tema::paleta(PreferredTheme::Light), CLARO);
    assert_eq!(tema::paleta(PreferredTheme::Dark), OSCURO);
}

/// La ventana entera: papel claro al arrancar y, si el sistema cambia, se repinta con el otro.
#[test]
fn la_ventana_sigue_el_tema_del_sistema() {
    let mut prueba = launch_test(gvterm::app);
    prueba.sync_and_update();
    for (preferido, paleta) in [
        (PreferredTheme::Light, CLARO),
        (PreferredTheme::Dark, OSCURO),
        (PreferredTheme::Light, CLARO),
    ] {
        prueba.run_in(|| {
            let mut tema = Platform::get().window(0u64).preferred_theme;
            tema.set(preferido);
        });
        prueba.sync_and_update();
        assert_eq!(pixel(&mut prueba, (5, 5)), paleta.fondo, "{preferido:?}");
        assert_eq!(
            pixel(&mut prueba, (24, 5)),
            paleta.reticula,
            "{preferido:?}"
        );
    }
}
