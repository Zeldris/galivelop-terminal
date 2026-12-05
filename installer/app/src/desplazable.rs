//! El contenido bajo la cabecera, con desplazamiento vertical propio (rueda y teclas) cuando no cabe, como la página
//! de T7: el `ScrollView` de Freya trae radios y movimiento. Salta sin animación.

use freya::prelude::*;

use crate::tema;

#[derive(PartialEq)]
pub struct Desplazable {
    pub hijos: Vec<Element>,
}

impl Component for Desplazable {
    fn render(&self) -> impl IntoElement {
        let mut vista = use_state(|| 0.0_f32);
        let mut contenido = use_state(|| 0.0_f32);
        let mut corrido = use_state(|| 0.0_f32);
        let tope = (*contenido.read() - *vista.read()).max(0.0);
        // Si el contenido encoge, lo corrido no pasa de su final.
        let ahora = corrido.read().min(tope);
        let mut mover = move |cuanto: f32| {
            let tope = (*contenido.peek() - *vista.peek()).max(0.0);
            let desde = corrido.peek().min(tope);
            corrido.set((desde + cuanto).clamp(0.0, tope));
        };

        rect()
            .width(Size::fill())
            .height(Size::fill())
            .overflow(Overflow::Clip)
            .offset_y(-ahora)
            .on_sized(move |e: Event<SizedEventData>| vista.set_if_modified(e.area.height()))
            .on_wheel(move |e: Event<WheelEventData>| mover(-e.delta_y as f32))
            .on_global_key_down(move |e: Event<KeyboardEventData>| {
                let pagina = (*vista.peek() - tema::PASO_TECLA).max(tema::PASO_TECLA);
                let cuanto = match &e.key {
                    Key::Named(NamedKey::ArrowDown) => tema::PASO_TECLA,
                    Key::Named(NamedKey::ArrowUp) => -tema::PASO_TECLA,
                    Key::Named(NamedKey::PageDown) => pagina,
                    Key::Named(NamedKey::PageUp) => -pagina,
                    Key::Named(NamedKey::End) => f32::MAX,
                    Key::Named(NamedKey::Home) => -f32::MAX,
                    _ => return,
                };
                mover(cuanto);
            })
            .child(
                rect()
                    .width(Size::fill())
                    .on_sized(move |e: Event<SizedEventData>| {
                        contenido.set_if_modified(e.area.height())
                    })
                    .children(self.hijos.clone()),
            )
    }
}
