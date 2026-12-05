//! La casilla y el botón de opción propios de la marca: un cuadrado con filete y su nombre al lado (los de Freya
//! traen radios y movimiento).

use freya::prelude::*;

use crate::tema;

#[derive(PartialEq)]
pub struct Marca {
    texto: String,
    rol: AccessibilityRole,
    marcada: bool,
    desactivada: bool,
    al_pulsar: EventHandler<()>,
}

/// Una casilla (`CheckBox`) o una opción de un grupo (`RadioButton`).
pub fn marca(
    texto: &str,
    rol: AccessibilityRole,
    marcada: bool,
    desactivada: bool,
    mut al_pulsar: impl FnMut() + 'static,
) -> Marca {
    Marca {
        texto: texto.to_string(),
        rol,
        marcada,
        desactivada,
        al_pulsar: EventHandler::new(move |()| al_pulsar()),
    }
}

impl Component for Marca {
    fn render(&self) -> impl IntoElement {
        let a11y_id = use_a11y();
        let foco = use_focus(a11y_id);
        let p = tema::paleta_del_sistema();
        let (marcada, desactivada) = (self.marcada, self.desactivada);
        let al_pulsar = self.al_pulsar.clone();
        let (borde, relleno, tinta) = if desactivada {
            (p.filete, p.tinta_3, p.tinta_3)
        } else {
            (p.borde_campo, p.acento, p.tinta)
        };

        let mut cuadro = rect()
            .width(Size::px(tema::ESP_16))
            .height(Size::px(tema::ESP_16))
            .padding(tema::ESP_4)
            .background(if desactivada { p.plano } else { p.panel })
            .border(
                Border::new()
                    .fill(borde)
                    .width(tema::GROSOR_FILETE)
                    .alignment(BorderAlignment::Inner),
            );
        if marcada {
            cuadro = cuadro.child(rect().expanded().background(relleno));
        }

        let mut caja = rect()
            .a11y_id(a11y_id)
            .a11y_focusable(true)
            .a11y_role(self.rol)
            .a11y_alt(self.texto.clone())
            .a11y_builder(move |nodo| {
                nodo.set_toggled(marcada.into());
                if desactivada {
                    nodo.set_disabled();
                }
            })
            .horizontal()
            .cross_align(Alignment::Center)
            .spacing(tema::ESP_8)
            .padding(tema::ESP_2)
            .on_press(move |_| {
                if !desactivada {
                    al_pulsar.call(());
                }
            })
            .child(cuadro)
            .child(label().text(self.texto.clone()).color(tinta));
        if foco() == Focus::Keyboard {
            caja = caja.border(
                Border::new()
                    .fill(p.foco)
                    .width(tema::GROSOR_FOCO)
                    .alignment(BorderAlignment::Inner),
            );
        }
        caja
    }
}
