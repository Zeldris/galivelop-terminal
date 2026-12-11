//! La cabecera: monograma provisional y nombre a la izquierda; a la derecha, la Ayuda (T44) y el cambio de idioma
//! (Q-70). Sin sitio para todo, los botones bajan a una segunda fila.

use freya::prelude::*;

use crate::boton::{Clase, boton};
use crate::tema;
use crate::textos::{Idioma, PRODUCTO};

/// Por debajo, el título y los botones no caben en una fila.
const ANCHO_EN_UNA_FILA: f32 = 520.;

#[derive(PartialEq)]
pub struct Cabecera {
    pub idioma: State<Idioma>,
    /// Con la vista Ayuda abierta.
    pub ayuda: State<bool>,
}

impl Component for Cabecera {
    fn render(&self) -> impl IntoElement {
        let p = tema::paleta_del_sistema();
        let mut idioma = self.idioma;
        let actual = *idioma.read();
        let t = actual.textos();
        let mut ayuda = self.ayuda;
        let abierta = *ayuda.read();
        let mut estrecha = use_state(|| false);
        // El mismo botón abre y vuelve: así no pierde el foco.
        let texto = if abierta {
            t.ayuda.volver
        } else {
            t.ayuda.abrir
        };
        let vista = boton(texto, Clase::Normal, move || ayuda.set(!abierta));

        // Provisional (Q-66): el cuadrado índigo vivo con la esquina cortada. Sin nombre: va junto al del producto.
        let monograma = rect()
            .width(Size::px(tema::LADO_MONOGRAMA))
            .height(Size::px(tema::LADO_MONOGRAMA))
            .background(tema::chaflan(tema::CHAFLAN_MONOGRAMA, p.acento_vivo, None));
        let nombre = label()
            .text(PRODUCTO.to_uppercase())
            .font_family(tema::FUENTE_TITULO)
            .font_size(tema::TAM_MARCA)
            .font_weight(tema::PESO_TITULO_FUERTE)
            .letter_spacing(tema::TAM_MARCA * tema::RASTRO_TITULO);

        let idiomas = [
            (Idioma::Es, t.cabecera.idioma_es),
            (Idioma::En, t.cabecera.idioma_en),
        ]
        .into_iter()
        .fold(
            rect()
                .horizontal()
                .padding(tema::ESP_4)
                .border(
                    Border::new()
                        .fill(p.filete)
                        .width(tema::GROSOR_FILETE)
                        .alignment(BorderAlignment::Inner),
                )
                .a11y_role(AccessibilityRole::Group)
                .a11y_alt(t.cabecera.idioma),
            |grupo, (cual, largo)| {
                let clase = Clase::Opcion {
                    activa: cual == actual,
                };
                grupo.child(boton(cual.sigla(), clase, move || idioma.set(cual)).nombre(largo))
            },
        );

        // Los dos casos llevan los mismos hijos: al cambiar de uno a otro nadie pierde el foco.
        let fila = if *estrecha.read() {
            rect().vertical().spacing(tema::ESP_8)
        } else {
            rect()
                .horizontal()
                .main_align(Alignment::SpaceBetween)
                .cross_align(Alignment::Center)
        };

        rect()
            .width(Size::fill())
            .on_sized(move |e: Event<SizedEventData>| {
                estrecha.set_if_modified(e.area.width() < ANCHO_EN_UNA_FILA)
            })
            .background(p.panel)
            .child(
                fila.width(Size::fill())
                    .padding((tema::ESP_12, tema::ESP_24))
                    .child(
                        rect()
                            .horizontal()
                            .cross_align(Alignment::Center)
                            .spacing(tema::ESP_12)
                            .child(monograma)
                            .child(nombre),
                    )
                    .child(
                        rect()
                            .horizontal()
                            .cross_align(Alignment::Center)
                            .spacing(tema::ESP_12)
                            .child(vista)
                            .child(idiomas),
                    ),
            )
            .child(
                rect()
                    .width(Size::fill())
                    .height(Size::px(tema::GROSOR_FILETE))
                    .background(p.filete),
            )
    }
}
