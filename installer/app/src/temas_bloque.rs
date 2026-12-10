//! Los Temas de terminal: una ficha por Emulador, oscuro o claro para todos, Aplicar y Quitar con su confirmación,
//! los avisos fijos y cómo fue (T7, Q-58 y Q-70).

use freya::prelude::*;
use gvterm_nucleo::acciones::{
    self, ErrorComando, EstadoEmulador, InfoEmulador, ResultadoEmulador,
};
use gvterm_nucleo::temas::Modo;

use crate::boton::{Clase, boton};
use crate::marca_opcion::marca;
use crate::ordenes::{Entorno, Ocupado, use_ocupado};
use crate::piezas::{aviso_error, estado};
use crate::tema::{self, Estado, Paleta};
use crate::textos::{Idioma, Textos, rellenar};

#[derive(Clone, Copy, PartialEq, Eq)]
enum Orden {
    Comprobar,
    Aplicar,
    Quitar,
}

/// Lo que se sabe de los Emuladores y lo que la persona ha elegido.
#[derive(Clone)]
struct Sabido {
    /// La última lectura buena.
    lista: Option<Vec<InfoEmulador>>,
    error_lectura: Option<ErrorComando>,
    /// Ids marcados, en el orden en que se marcaron.
    marcados: Vec<String>,
    modo: Modo,
    /// Con el aviso de Quitar a la vista.
    confirmando: bool,
    resultados: Option<Vec<ResultadoEmulador>>,
    /// La orden entera no pudo correr.
    error_orden: Option<ErrorComando>,
}

impl Default for Sabido {
    fn default() -> Self {
        Sabido {
            lista: None,
            error_lectura: None,
            marcados: Vec::new(),
            modo: Modo::Oscuro,
            confirmando: false,
            resultados: None,
            error_orden: None,
        }
    }
}

impl Sabido {
    fn leido(&mut self, leido: Result<Vec<InfoEmulador>, ErrorComando>) {
        match leido {
            Ok(lista) => {
                // Un Emulador que ya no está, o que no se puede marcar, deja de estar marcado.
                self.marcados.retain(|id| {
                    lista
                        .iter()
                        .any(|e| e.id == *id && e.estado != EstadoEmulador::NoEncontrado)
                });
                self.lista = Some(lista);
                self.error_lectura = None;
            }
            Err(error) => self.error_lectura = Some(error),
        }
    }

    fn alternar(&mut self, id: &str) {
        self.resultados = None;
        match self.marcados.iter().position(|m| m == id) {
            Some(en) => {
                self.marcados.remove(en);
            }
            None => self.marcados.push(id.to_string()),
        }
    }

    fn nombre<'a>(&'a self, id: &'a str) -> &'a str {
        self.lista
            .iter()
            .flatten()
            .find(|e| e.id == id)
            .map_or(id, |e| e.nombre.as_str())
    }
}

/// La lectura de los Emuladores, para correrla fuera del hilo de la ventana.
fn lectura(
    entorno: &Entorno,
) -> impl FnOnce() -> Result<Vec<InfoEmulador>, ErrorComando> + Send + 'static {
    let (rutas, sistema) = (entorno.rutas.clone(), entorno.sistema);
    move || acciones::emuladores(&rutas?, sistema)
}

fn leer(entorno: &Entorno, ocupado: Ocupado<Orden>, mut sabido: State<Sabido>) {
    ocupado.lanzar(Orden::Comprobar, lectura(entorno), move |leido| {
        sabido.write().leido(leido)
    });
}

/// Aplica o quita en los marcados y relee la lista. `despues` corre cuando la lista nueva ha llegado.
fn cambiar(
    entorno: &Entorno,
    ocupado: Ocupado<Orden>,
    mut sabido: State<Sabido>,
    cual: Orden,
    despues: impl FnOnce() + 'static,
) {
    if ocupado.en_curso().is_some() {
        return;
    }
    let (ids, modo) = {
        let mut sabido = sabido.write();
        sabido.confirmando = false;
        sabido.resultados = None;
        sabido.error_orden = None;
        (sabido.marcados.clone(), sabido.modo)
    };
    let (ejecutor, rutas, sistema) = (
        entorno.ejecutor.clone(),
        entorno.rutas.clone(),
        entorno.sistema,
    );
    ocupado.lanzar_y_releer(
        cual,
        move || {
            let rutas = rutas?;
            Ok::<_, ErrorComando>(if cual == Orden::Aplicar {
                acciones::aplicar_tema(&ids, modo, &*ejecutor, &rutas, sistema)
            } else {
                acciones::quitar_tema(&ids, &*ejecutor, &rutas, sistema)
            })
        },
        move |hecho| match hecho {
            Ok(resultados) => sabido.write().resultados = Some(resultados),
            Err(error) => sabido.write().error_orden = Some(error),
        },
        lectura(entorno),
        move |leido| {
            sabido.write().leido(leido);
            despues();
        },
    );
}

fn datos(texto: impl Into<String>) -> Label {
    label()
        .text(texto.into())
        .font_family(tema::FUENTE_DATOS)
        .font_size(tema::TAM_DATOS)
        .letter_spacing(tema::TAM_DATOS * tema::RASTRO_DATOS)
}

fn titulo(p: Paleta, t: &Textos) -> Rect {
    rect()
        .width(Size::fill())
        .spacing(tema::ESP_8)
        .child(
            label()
                .text(t.temas.titulo.to_uppercase())
                .font_family(tema::FUENTE_TITULO)
                .font_size(tema::TAM_TITULO_2)
                .font_weight(tema::PESO_TITULO_FUERTE)
                .letter_spacing(tema::TAM_TITULO_2 * tema::RASTRO_TITULO)
                .line_height(tema::ALTO_LINEA_TITULAR),
        )
        .child(
            rect()
                .width(Size::fill())
                .height(Size::px(tema::GROSOR_REGLA))
                .background(p.tinta),
        )
}

fn ficha(
    p: Paleta,
    t: &Textos,
    e: &InfoEmulador,
    marcado: bool,
    bloqueado: bool,
    ancho: Size,
    mut sabido: State<Sabido>,
) -> Rect {
    let mut nombre = e.nombre.clone();
    if e.preview {
        nombre = format!("{nombre} {}", t.temas.preview);
    }
    if e.flatpak {
        nombre = format!("{nombre} ({})", t.temas.flatpak);
    }
    let id = e.id.clone();
    let casilla = marca(
        &nombre,
        AccessibilityRole::CheckBox,
        marcado,
        e.estado == EstadoEmulador::NoEncontrado || bloqueado,
        move || sabido.write().alternar(&id),
    );
    let como = match e.estado {
        EstadoEmulador::NoEncontrado => estado(p, Estado::Atencion, t.temas.no_encontrado),
        EstadoEmulador::Encontrado => datos(t.temas.encontrado),
        EstadoEmulador::Aplicado => estado(p, Estado::Bien, t.temas.aplicado),
    };
    let error = e.error.as_ref().map(|error| {
        rect()
            .width(Size::fill())
            .a11y_role(AccessibilityRole::Alert)
            .child(estado(p, Estado::Fallo, t.de_error(&error.tipo)).width(Size::fill()))
            .child(datos(error.mensaje.clone()).width(Size::fill()))
    });
    rect()
        .key(&e.id)
        .width(ancho)
        .padding((tema::ESP_8, tema::ESP_16))
        .spacing(tema::ESP_4)
        .background(tema::chaflan(tema::CHAFLAN_PANEL, p.panel, Some(p.filete)))
        .child(casilla)
        .child(
            rect()
                .padding((0., 0., 0., tema::ESP_16 + tema::ESP_8 + tema::ESP_2))
                .child(como),
        )
        .maybe_child(error)
}

/// Las fichas en rejilla: tantas columnas de [`tema::ANCHO_FICHA`] como quepan en `ancho`, y una como poco.
fn rejilla(
    p: Paleta,
    t: &Textos,
    sabido_ahora: &Sabido,
    bloqueado: bool,
    ancho: f32,
    sabido: State<Sabido>,
) -> Rect {
    let hueco = tema::ESP_16;
    let columnas = (((ancho + hueco) / (tema::ANCHO_FICHA + hueco)) as usize).max(1);
    let cada = if columnas == 1 {
        Size::fill()
    } else {
        Size::px((ancho - hueco * (columnas - 1) as f32) / columnas as f32)
    };
    let lista = sabido_ahora.lista.as_deref().unwrap_or_default();
    lista.chunks(columnas).fold(
        rect().width(Size::fill()).spacing(hueco),
        |rejilla, fila| {
            rejilla.child(fila.iter().fold(
                rect().width(Size::fill()).horizontal().spacing(hueco),
                |linea, e| {
                    let marcado = sabido_ahora.marcados.contains(&e.id);
                    linea.child(ficha(p, t, e, marcado, bloqueado, cada.clone(), sabido))
                },
            ))
        },
    )
}

fn modos(p: Paleta, t: &Textos, elegido: Modo, bloqueado: bool, mut sabido: State<Sabido>) -> Rect {
    let opcion = move |texto: &str, modo: Modo| {
        marca(
            texto,
            AccessibilityRole::RadioButton,
            elegido == modo,
            bloqueado,
            move || {
                let mut sabido = sabido.write();
                sabido.resultados = None;
                sabido.modo = modo;
            },
        )
    };
    rect()
        .horizontal()
        .cross_align(Alignment::Center)
        .spacing(tema::ESP_16)
        .child(datos(t.temas.modo.to_uppercase()).color(p.tinta_2))
        .child(opcion(t.temas.oscuro, Modo::Oscuro))
        .child(opcion(t.temas.claro, Modo::Claro))
}

fn resultados(p: Paleta, t: &Textos, sabido: &Sabido, lista: &[ResultadoEmulador]) -> Rect {
    lista.iter().fold(
        rect()
            .width(Size::fill())
            .spacing(tema::ESP_2)
            .a11y_alt(t.temas.resultados),
        |caja, r| {
            let nombre = sabido.nombre(&r.id);
            // Solo `ok` decide: un `ok: false` sin `error` es un fallo desconocido, nunca un «hecho».
            if r.ok {
                let texto = if r.cambio {
                    t.resultado.ok_emulador
                } else {
                    t.resultado.sin_cambio
                };
                let texto = rellenar(texto, &[("nombre", nombre)]);
                return caja.child(estado(p, Estado::Bien, &texto).width(Size::fill()));
            }
            let (tipo, mensaje) = r.error.as_ref().map_or(("desconocido", ""), |e| {
                (e.tipo.as_str(), e.mensaje.as_str())
            });
            let texto = rellenar(
                t.resultado.error_emulador,
                &[("nombre", nombre), ("mensaje", t.de_error(tipo))],
            );
            caja.child(estado(p, Estado::Fallo, &texto).width(Size::fill()))
                .maybe_child((!mensaje.is_empty()).then(|| datos(mensaje).width(Size::fill())))
        },
    )
}

/// El aviso de Quitar, con sus dos botones; Cancelar tiene el foco al abrirse y Escape cancela.
fn confirmacion(
    p: Paleta,
    t: &Textos,
    afectados: &str,
    cancelar: impl FnMut() + Clone + 'static,
    confirmar: impl FnMut() + 'static,
) -> Rect {
    let aviso = format!(
        "{} {}",
        t.temas.aviso_quitar,
        rellenar(t.temas.afectados, &[("nombres", afectados)])
    );
    let mut con_escape = cancelar.clone();
    rect()
        .width(Size::fill())
        .padding((tema::ESP_8, tema::ESP_16))
        .spacing(tema::ESP_12)
        .background(tema::chaflan(tema::CHAFLAN_PANEL, p.panel, Some(p.acento)))
        .a11y_role(AccessibilityRole::AlertDialog)
        .a11y_alt(t.temas.confirmar_quitar)
        .on_global_key_down(move |e: Event<KeyboardEventData>| {
            if e.key == Key::Named(NamedKey::Escape) {
                con_escape();
            }
        })
        .child(
            label()
                .text(aviso)
                .width(Size::fill())
                .line_height(tema::ALTO_LINEA_COMPACTO),
        )
        .child(
            rect()
                .horizontal()
                .spacing(tema::ESP_12)
                .child(boton(t.temas.cancelar, Clase::Normal, cancelar).autofoco())
                .child(boton(t.temas.confirmar, Clase::Principal, confirmar)),
        )
}

/// Lo que el bloque sabe y la orden en curso. Lo pide el componente raíz: sobrevive a la vista Ayuda, que desmonta el
/// bloque.
#[derive(Clone, Copy, PartialEq)]
pub struct Memoria {
    ocupado: Ocupado<Orden>,
    sabido: State<Sabido>,
}

/// La memoria del bloque, con su primera lectura.
pub fn use_memoria(entorno: &Entorno) -> Memoria {
    let ocupado = use_ocupado::<Orden>();
    let sabido = use_state(Sabido::default);
    use_hook(|| leer(entorno, ocupado, sabido));
    Memoria { ocupado, sabido }
}

#[derive(PartialEq)]
pub struct BloqueTemas {
    pub idioma: State<Idioma>,
    pub memoria: Memoria,
}

impl Component for BloqueTemas {
    fn render(&self) -> impl IntoElement {
        let entorno = use_consume::<Entorno>();
        let Memoria {
            ocupado,
            mut sabido,
        } = self.memoria;
        let mut ancho = use_state(|| 0.0_f32);
        // El foco vuelve a Quitar cuando su aviso se cierra: cancelado, o confirmado y terminada la orden.
        let boton_quitar = use_a11y();

        let p = tema::paleta_del_sistema();
        let idioma = *self.idioma.read();
        let t = idioma.textos();
        let en_curso = ocupado.en_curso();
        let ahora = sabido.read().clone();
        let bloqueado = en_curso.is_some() || ahora.confirmando;
        let sin_marcar = ahora.marcados.is_empty();
        let dentro = (*ancho.read() - 2.0 * tema::ESP_24).max(0.0);

        let error_lectura = ahora.error_lectura.as_ref().map(|error| {
            let entorno = entorno.clone();
            let reintentar = boton(t.global.reintentar, Clase::Normal, move || {
                leer(&entorno, ocupado, sabido)
            })
            .desactivado(en_curso.is_some());
            aviso_error(
                p,
                idioma,
                error,
                Some(t.global.emuladores),
                p.filete,
                Some(reintentar.into()),
            )
        });
        let sin_emuladores = ahora
            .lista
            .as_ref()
            .is_some_and(Vec::is_empty)
            .then(|| label().text(t.temas.sin_emuladores));
        let hay_lista = ahora.lista.as_ref().is_some_and(|l| !l.is_empty());

        let acciones = hay_lista.then(|| {
            let quitar = boton(t.temas.quitar, Clase::Normal, move || {
                sabido.write().confirmando = true;
            })
            .id(boton_quitar)
            .desactivado(bloqueado || sin_marcar);
            let aplicar = {
                let entorno = entorno.clone();
                boton(t.temas.aplicar, Clase::Principal, move || {
                    cambiar(&entorno, ocupado, sabido, Orden::Aplicar, || {})
                })
                .desactivado(bloqueado || sin_marcar)
            };
            // Sin sitio para las dos cosas, los botones bajan bajo el modo.
            let fila = if dentro >= tema::ANCHO_FILA_TEMAS {
                rect()
                    .horizontal()
                    .main_align(Alignment::SpaceBetween)
                    .cross_align(Alignment::Center)
            } else {
                rect().spacing(tema::ESP_12)
            };
            fila.width(Size::fill())
                .child(modos(p, t, ahora.modo, bloqueado, sabido))
                .child(
                    rect()
                        .horizontal()
                        .spacing(tema::ESP_12)
                        .child(quitar)
                        .child(aplicar),
                )
        });

        let dialogo = (hay_lista && ahora.confirmando).then(|| {
            let afectados = ahora
                .marcados
                .iter()
                .map(|id| ahora.nombre(id))
                .collect::<Vec<_>>()
                .join(", ");
            let entorno = entorno.clone();
            confirmacion(
                p,
                t,
                &afectados,
                move || {
                    sabido.write().confirmando = false;
                    boton_quitar.request_focus();
                },
                move || {
                    cambiar(&entorno, ocupado, sabido, Orden::Quitar, move || {
                        boton_quitar.request_focus()
                    })
                },
            )
        });

        let marcha = en_curso.map(|orden| {
            let texto = match orden {
                Orden::Comprobar => t.marcha.comprobando,
                Orden::Aplicar => t.marcha.aplicando,
                Orden::Quitar => t.marcha.quitando,
            };
            estado(p, Estado::Marcha, texto)
        });
        let hechos = ahora
            .resultados
            .as_ref()
            .map(|lista| resultados(p, t, &ahora, lista));
        let error_orden = ahora
            .error_orden
            .as_ref()
            .map(|error| aviso_error(p, idioma, error, None, p.filete, None));

        let notas = hay_lista.then(|| {
            let hay = |prefijo: &str| {
                ahora
                    .lista
                    .iter()
                    .flatten()
                    .any(|e| e.id.starts_with(prefijo))
            };
            let nota = |texto: &str| datos(texto).color(p.tinta_2).width(Size::fill());
            rect()
                .width(Size::fill())
                .spacing(tema::ESP_2)
                .maybe_child(hay("windows-terminal").then(|| nota(t.notas.windows_terminal)))
                .maybe_child(hay("konsole").then(|| nota(t.notas.konsole)))
                .child(nota(t.notas.ventanas_nuevas))
        });

        rect()
            .width(Size::fill())
            .on_sized(move |e: Event<SizedEventData>| ancho.set_if_modified(e.area.width()))
            .padding((tema::ESP_16, tema::ESP_24))
            .spacing(tema::ESP_12)
            .child(titulo(p, t))
            .maybe_child(error_lectura)
            .maybe_child(sin_emuladores)
            .maybe_child(hay_lista.then(|| rejilla(p, t, &ahora, bloqueado, dentro, sabido)))
            .maybe_child(acciones)
            .maybe_child((hay_lista && sin_marcar).then(|| datos(t.temas.sin_marcar)))
            .maybe_child(dialogo)
            .maybe_child(marcha)
            .maybe_child(hechos)
            .maybe_child(error_orden)
            .maybe_child(notas)
    }
}
