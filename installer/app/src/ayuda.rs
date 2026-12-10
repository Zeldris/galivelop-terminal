//! La vista Ayuda (T44): qué es Galivelop Terminal, qué toca en el equipo, preguntas frecuentes, privacidad, licencias y
//! el enlace al manual del Mod. Se abre y se cierra desde la cabecera.

use freya::prelude::*;

use crate::boton::{Clase, boton};
use crate::desplazable::Desplazable;
use crate::ordenes::Entorno;
use crate::tema::{self, Paleta};
use crate::textos::Idioma;

#[derive(PartialEq)]
pub struct Ayuda {
    pub idioma: State<Idioma>,
}

fn parrafo(texto: &str) -> Label {
    label()
        .text(texto.to_string())
        .width(Size::fill())
        .line_height(tema::ALTO_LINEA_COMPACTO)
}

/// Un título con su regla, como el de los Temas.
fn seccion(p: Paleta, titulo: &str) -> Rect {
    rect()
        .width(Size::fill())
        .spacing(tema::ESP_8)
        .child(
            label()
                .text(titulo.to_uppercase())
                .width(Size::fill())
                .font_family(tema::FUENTE_TITULO)
                .font_size(tema::TAM_TITULO_2)
                .font_weight(tema::PESO_TITULO_FUERTE)
                .letter_spacing(tema::TAM_TITULO_2 * tema::RASTRO_TITULO)
                .line_height(tema::ALTO_LINEA_TITULO),
        )
        .child(
            rect()
                .width(Size::fill())
                .height(Size::px(tema::GROSOR_REGLA))
                .background(p.tinta),
        )
}

fn pregunta(pregunta: &str, respuesta: &str) -> Rect {
    rect()
        .width(Size::fill())
        .spacing(tema::ESP_2)
        .child(parrafo(pregunta).font_weight(tema::PESO_CUERPO_FUERTE))
        .child(parrafo(respuesta))
}

impl Component for Ayuda {
    fn render(&self) -> impl IntoElement {
        let entorno = use_consume::<Entorno>();
        let p = tema::paleta_del_sistema();
        let t = &self.idioma.read().textos().ayuda;
        let (abrir, enlace) = (entorno.abrir_enlace.clone(), t.manual_enlace);

        let pagina = rect()
            .width(Size::fill())
            .padding((tema::ESP_16, tema::ESP_24))
            .spacing(tema::ESP_12)
            .child(seccion(p, t.que_es_titulo))
            .child(parrafo(t.que_es))
            .child(seccion(p, t.toca_titulo))
            .child(parrafo(t.toca_mod))
            .child(parrafo(t.toca_cambio))
            .child(parrafo(t.toca_temas))
            .child(parrafo(t.toca_copias))
            .child(parrafo(t.toca_lee))
            .child(seccion(p, t.preguntas_titulo))
            .child(pregunta(t.pregunta_ver, t.respuesta_ver))
            .child(pregunta(t.pregunta_colores, t.respuesta_colores))
            .child(pregunta(t.pregunta_quitar, t.respuesta_quitar))
            .child(pregunta(t.pregunta_claude, t.respuesta_claude))
            .child(seccion(p, t.privacidad_titulo))
            .child(parrafo(t.privacidad_datos))
            .child(parrafo(t.privacidad_descarga))
            .child(parrafo(t.privacidad_mod))
            .child(parrafo(t.privacidad_afiliacion))
            .child(seccion(p, t.licencias_titulo))
            .child(parrafo(t.licencias_propia))
            .child(parrafo(t.licencias_terceros))
            .child(seccion(p, t.manual_titulo))
            .child(parrafo(t.manual))
            .child(boton(t.manual_boton, Clase::Principal, move || {
                abrir(enlace)
            }))
            .child(
                parrafo(t.manual_enlace)
                    .font_family(tema::FUENTE_DATOS)
                    .font_size(tema::TAM_DATOS)
                    .color(p.tinta_2),
            );

        Desplazable {
            hijos: vec![pagina.into_element()],
        }
    }
}
