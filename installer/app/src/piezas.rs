//! Piezas que comparten los bloques de la pantalla: el Estado en su chip y el aviso de un error.

use freya::prelude::*;
use gvterm_nucleo::acciones::ErrorComando;

use crate::tema::{self, Estado, Paleta};
use crate::textos::{Idioma, Textos};

/// Un texto de Estado, con su icono, en la tipografía de datos.
pub fn estado(p: Paleta, estado: Estado, texto: &str) -> Label {
    p.senal(estado, texto)
        .font_family(tema::FUENTE_DATOS)
        .font_size(tema::TAM_DATOS)
        .letter_spacing(tema::TAM_DATOS * tema::RASTRO_DATOS)
}

fn filete(color: Color) -> Border {
    Border::new()
        .fill(color)
        .width(tema::GROSOR_FILETE)
        .alignment(BorderAlignment::Inner)
}

/// Un Estado sobre fondo de panel, con su filete: sobre la banda, el color de Estado no llega al contraste.
pub fn chip(p: Paleta, cual: Estado, texto: &str, borde: Color) -> Rect {
    rect()
        .padding((tema::ESP_4, tema::ESP_8))
        .background(p.panel)
        .border(filete(borde))
        .child(estado(p, cual, texto))
}

/// Un fallo: ✗ con su título, el texto de su tipo (con qué hacer si falta `claude`) y el mensaje como detalle.
/// `accion` va debajo (Reintentar).
pub fn aviso_error(
    p: Paleta,
    idioma: Idioma,
    error: &ErrorComando,
    titulo: Option<&str>,
    borde: Color,
    accion: Option<Element>,
) -> Rect {
    let t: &Textos = idioma.textos();
    let mut texto = t.de_error(&error.tipo).to_string();
    if error.tipo == "sin_claude" {
        texto = format!("{texto} {}", t.bloque_mod.sin_claude);
    }
    let detalle = (!error.mensaje.is_empty()).then(|| {
        label()
            .text(format!("{}: {}", t.bloque_mod.detalle, error.mensaje))
            .font_family(tema::FUENTE_DATOS)
            .font_size(tema::TAM_DATOS)
    });
    rect()
        .width(Size::fill())
        .padding((tema::ESP_8, tema::ESP_12))
        .spacing(tema::ESP_2)
        .background(p.panel)
        .color(p.tinta)
        .border(filete(borde))
        .a11y_role(AccessibilityRole::Alert)
        .child(estado(
            p,
            Estado::Fallo,
            titulo.unwrap_or(t.resultado.error),
        ))
        .child(label().text(texto).line_height(tema::ALTO_LINEA_COMPACTO))
        .maybe_child(detalle)
        .maybe_child(accion)
}
