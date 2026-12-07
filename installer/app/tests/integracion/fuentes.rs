//! Las tres familias salen del binario (T25, criterio 4): se cargan en un gestor de Skia vacío, sin las fuentes del
//! sistema, y dan cada peso que usa la pantalla.

use freya::engine::prelude::{
    FontMgr, FontStyle, SkData, Slant, TypefaceFontProvider, Weight, Width, register_font_typeface,
};
use freya::prelude::*;
use freya_testing::prelude::*;
use gvterm::tema;

/// El nombre que lleva dentro el archivo de cada familia.
fn de_fabrica(familia: &str) -> &'static str {
    match familia {
        tema::FUENTE_TITULO => "Big Shoulders Display",
        tema::FUENTE_CUERPO => "Literata",
        tema::FUENTE_DATOS => "JetBrains Mono",
        otra => panic!("familia sin archivo: {otra}"),
    }
}

/// Un proveedor que solo conoce lo que va en `tema::FUENTES`, registrado como lo hace Freya al arrancar.
fn solo_el_binario() -> FontMgr {
    let lector = FontMgr::custom_empty().unwrap_or_default();
    let mut proveedor = TypefaceFontProvider::new();
    for (familia, datos) in tema::FUENTES {
        let tipo = lector
            .new_from_data(SkData::new_copy(datos), None)
            .unwrap_or_else(|| panic!("{familia}: el TTF no se lee"));
        assert_eq!(
            tipo.family_name(),
            de_fabrica(familia),
            "el archivo no es de su familia"
        );
        register_font_typeface(&mut proveedor, familia, tipo);
    }
    proveedor.into()
}

#[test]
fn las_tres_familias_salen_del_binario_con_sus_pesos() {
    let gestor = solo_el_binario();
    let usados: [(&str, &[i32]); 3] = [
        (
            tema::FUENTE_TITULO,
            &[tema::PESO_TITULO, tema::PESO_TITULO_FUERTE],
        ),
        (
            tema::FUENTE_CUERPO,
            &[tema::PESO_CUERPO, tema::PESO_CUERPO_FUERTE],
        ),
        (
            tema::FUENTE_DATOS,
            &[tema::PESO_DATOS, tema::PESO_DATOS_FUERTE, tema::PESO_CIFRA],
        ),
    ];
    for (familia, pesos) in usados {
        for &peso in pesos {
            let estilo = FontStyle::new(Weight::from(peso), Width::NORMAL, Slant::Upright);
            let tipo = gestor
                .match_family_style(familia, estilo)
                .unwrap_or_else(|| panic!("falta la familia {familia}"));
            assert_eq!(tipo.family_name(), de_fabrica(familia));
            assert_eq!(*tipo.font_style().weight(), peso, "{familia} {peso}");
        }
    }
}

/// El peso no es solo una etiqueta: el eje variable cambia el dibujo.
#[test]
fn el_peso_de_los_titulos_cambia_el_dibujo() {
    let gestor = solo_el_binario();
    let ancho = |peso: i32| {
        let estilo = FontStyle::new(Weight::from(peso), Width::NORMAL, Slant::Upright);
        let tipo = gestor
            .match_family_style(tema::FUENTE_TITULO, estilo)
            .expect("la familia de títulos");
        freya::engine::prelude::Font::new(tipo, tema::TAM_TITULO_1)
            .measure_str("GALIVELOP TERMINAL", None)
            .0
    };
    assert!(
        ancho(tema::PESO_TITULO_FUERTE) > ancho(tema::PESO_CUERPO),
        "800 mide como 400: el eje de peso no se aplica"
    );
}

const SIN_CARGAR: &str = "GVTerm no existe";
const MUESTRA: &str = "GALIVELOP Terminal 0123456789 iiii";

/// El componente raíz carga las tipografías: con él montado, cada familia mide distinto que una que no existe.
#[test]
fn la_aplicacion_carga_las_tipografias_al_arrancar() {
    fn con_la_aplicacion() -> impl IntoElement {
        [
            tema::FUENTE_TITULO,
            tema::FUENTE_CUERPO,
            tema::FUENTE_DATOS,
            SIN_CARGAR,
        ]
        .into_iter()
        .fold(rect(), |caja, familia| {
            caja.child(
                label()
                    .text(MUESTRA)
                    .font_family(familia)
                    .font_size(tema::TAM_CIFRA),
            )
        })
        .child(gvterm::app())
    }
    let mut prueba = launch_test(con_la_aplicacion);
    prueba.sync_and_update();
    let anchos = prueba.find_many(|nodo, elemento| {
        Label::try_downcast(elemento).map(|_| nodo.layout().area.width())
    });
    let [titulo, cuerpo, datos, sin_cargar] = anchos[..] else {
        panic!("se esperaban cuatro textos: {anchos:?}");
    };
    for (familia, ancho) in [("título", titulo), ("cuerpo", cuerpo), ("datos", datos)] {
        assert!(
            (ancho - sin_cargar).abs() > 1.0,
            "la tipografía de {familia} no está cargada: mide {ancho}, como sin ella"
        );
    }
}
