//! La banda índigo del Mod: versión instalada y publicada, la acción que toca y cómo fue (T7, Q-58 y Q-70).

use std::path::PathBuf;

use freya::prelude::*;
use gvterm_nucleo::acciones::{self, ErrorComando, LecturaMod};
use gvterm_nucleo::ejecutor::Ejecutor;
use gvterm_nucleo::plugin::EstadoMod;

use crate::boton::{Clase, boton};
use crate::ordenes::{Entorno, Ocupado, use_ocupado};
use crate::piezas::{aviso_error, chip};
use crate::tema::{self, Estado, Paleta};
use crate::textos::{Idioma, Textos, rellenar};

#[derive(Clone, Copy, PartialEq, Eq)]
enum Orden {
    Comprobar,
    Instalar,
    Actualizar,
}

/// Lo que se sabe del Mod.
#[derive(Clone, Default)]
struct Sabido {
    /// La última lectura buena.
    estado: Option<EstadoMod>,
    /// El marketplace de este equipo que instalar o actualizar sustituiría, según la última lectura buena.
    carpeta: Option<String>,
    error_lectura: Option<ErrorComando>,
    /// Cómo acabó la última orden de instalar o actualizar.
    resultado: Option<Result<(), ErrorComando>>,
    /// Carpetas que esa orden se saltó porque no existen.
    omitidas: Vec<PathBuf>,
    /// Carpetas que no contestaron en la última lectura buena.
    sin_respuesta: Vec<PathBuf>,
}

impl Sabido {
    fn leido(&mut self, leido: Result<Lectura, ErrorComando>) {
        match leido {
            Ok((lectura, carpeta)) => {
                self.estado = Some(lectura.estado);
                self.sin_respuesta = lectura.sin_respuesta;
                self.carpeta = carpeta;
                self.error_lectura = None;
            }
            Err(error) => {
                // Si no se sabe si está instalado, lo leído antes no vale: dejaría un botón «Instalar».
                if error.tipo == "estado_desconocido" {
                    self.estado = None;
                    self.sin_respuesta.clear();
                    self.carpeta = None;
                }
                self.error_lectura = Some(error);
            }
        }
    }
}

/// El estado del Mod y el marketplace local que se sustituiría.
type Lectura = (LecturaMod, Option<String>);

fn estado_y_carpeta(ejecutor: &dyn Ejecutor) -> Result<Lectura, ErrorComando> {
    Ok((
        acciones::leer_mod(ejecutor)?,
        acciones::marketplace_local(ejecutor)?,
    ))
}

fn leer(entorno: &Entorno, ocupado: Ocupado<Orden>, mut sabido: State<Sabido>) {
    let ejecutor = entorno.ejecutor.clone();
    ocupado.lanzar(
        Orden::Comprobar,
        move || estado_y_carpeta(&*ejecutor),
        move |leido| sabido.write().leido(leido),
    );
}

/// Instala o actualiza y relee el estado: hasta que llega, la orden sigue en curso y el estado viejo no vale.
fn cambiar(entorno: &Entorno, ocupado: Ocupado<Orden>, mut sabido: State<Sabido>, cual: Orden) {
    if ocupado.en_curso().is_some() {
        return;
    }
    {
        let mut sabido = sabido.write();
        sabido.resultado = None;
        sabido.omitidas.clear();
    }
    let ejecutor = entorno.ejecutor.clone();
    ocupado.lanzar(
        cual,
        move || {
            let hecho = if cual == Orden::Instalar {
                acciones::instalar_mod(&*ejecutor)
            } else {
                acciones::actualizar_mod(&*ejecutor)
            };
            (hecho, estado_y_carpeta(&*ejecutor))
        },
        move |(hecho, leido)| {
            let mut sabido = sabido.write();
            sabido.resultado = Some(hecho.resultado);
            sabido.omitidas = hecho.omitidas;
            sabido.leido(leido);
        },
    );
}

fn datos(texto: String, tam: f32) -> Label {
    label()
        .text(texto)
        .font_family(tema::FUENTE_DATOS)
        .font_size(tam)
}

fn cifra(etiqueta: &str, version: Option<&str>, sin_version: &str) -> Rect {
    rect()
        .child(
            datos(version.unwrap_or(sin_version).to_string(), tema::TAM_CIFRA)
                .font_weight(tema::PESO_CIFRA)
                .line_height(tema::ALTO_LINEA_CIFRA),
        )
        .child(
            datos(etiqueta.to_uppercase(), tema::TAM_DATOS)
                .letter_spacing(tema::TAM_DATOS * tema::RASTRO_DATOS),
        )
}

/// Antetítulo y titular, con su segunda parte en un rótulo de tinta invertido.
fn titulares(p: Paleta, t: &Textos) -> Rect {
    let titular = |texto: &str| {
        label()
            .text(texto.to_uppercase())
            .font_family(tema::FUENTE_TITULO)
            .font_size(tema::TAM_TITULO_1)
            .font_weight(tema::PESO_TITULO_FUERTE)
            .letter_spacing(tema::TAM_TITULO_1 * tema::RASTRO_TITULAR)
            .line_height(tema::ALTO_LINEA_TITULAR)
    };
    rect()
        .spacing(tema::TAM_TITULO_1 * tema::ROTULO_MARGEN)
        .child(
            rect()
                .horizontal()
                .cross_align(Alignment::Center)
                .spacing(tema::ESP_10)
                .child(
                    rect()
                        .width(Size::px(tema::FILETE_ANTETITULO))
                        .height(Size::px(tema::GROSOR_FILETE))
                        .background(p.sobre_banda),
                )
                .child(
                    datos(t.bloque_mod.titulo.to_uppercase(), tema::TAM_DATOS)
                        .font_weight(tema::PESO_DATOS_FUERTE)
                        .letter_spacing(tema::TAM_DATOS * tema::RASTRO_DATOS),
                ),
        )
        .child(titular(t.bloque_mod.titular))
        .child(
            rect()
                .padding((
                    tema::TAM_TITULO_1 * tema::ROTULO_RELLENO_ARRIBA,
                    tema::TAM_TITULO_1 * tema::ROTULO_RELLENO_LADOS,
                ))
                .background(p.tinta)
                .color(p.fondo)
                .child(titular(t.bloque_mod.titular_destacado)),
        )
}

/// Un aviso con las carpetas a las que se refiere, una por línea; sin carpetas, nada.
fn lista_de_carpetas(aviso: &'static str, carpetas: &[PathBuf]) -> Option<Rect> {
    (!carpetas.is_empty()).then(|| {
        rect()
            .width(Size::fill())
            .spacing(tema::ESP_2)
            .child(label().text(aviso).line_height(tema::ALTO_LINEA_COMPACTO))
            .children(
                carpetas
                    .iter()
                    .map(|c| datos(c.display().to_string(), tema::TAM_DATOS)),
            )
    })
}

/// Lo que la banda sabe y la orden en curso. Lo pide el componente raíz: sobrevive a la vista Ayuda, que desmonta la
/// banda.
#[derive(Clone, Copy, PartialEq)]
pub struct Memoria {
    ocupado: Ocupado<Orden>,
    sabido: State<Sabido>,
}

/// La memoria de la banda, con su primera lectura.
pub fn use_memoria(entorno: &Entorno) -> Memoria {
    let ocupado = use_ocupado::<Orden>();
    let sabido = use_state(Sabido::default);
    use_hook(|| leer(entorno, ocupado, sabido));
    Memoria { ocupado, sabido }
}

#[derive(PartialEq)]
pub struct BandaMod {
    pub idioma: State<Idioma>,
    pub memoria: Memoria,
}

impl Component for BandaMod {
    fn render(&self) -> impl IntoElement {
        let entorno = use_consume::<Entorno>();
        let Memoria { ocupado, sabido } = self.memoria;
        let mut ancho = use_state(|| 0.0_f32);

        let p = tema::paleta_del_sistema();
        let idioma = *self.idioma.read();
        let t = idioma.textos();
        let en_curso = ocupado.en_curso();
        let libre = en_curso.is_none();
        let sabido_ahora = sabido.read().clone();

        let error_lectura = sabido_ahora.error_lectura.as_ref().map(|error| {
            let entorno = entorno.clone();
            let reintentar = boton(t.global.reintentar, Clase::Normal, move || {
                leer(&entorno, ocupado, sabido)
            })
            .desactivado(!libre);
            aviso_error(
                p,
                idioma,
                error,
                Some(t.global.estado_mod),
                p.sobre_banda,
                Some(reintentar.into()),
            )
        });

        let en_linea = *ancho.read() - 2.0 * tema::ESP_24 >= tema::ANCHO_FILA_MOD;

        // El aviso acompaña al botón que sustituye: sin acción no hay nada que avisar.
        let boton_que_sustituye = match &sabido_ahora.estado {
            Some(EstadoMod::SinInstalar { .. }) => Some(t.bloque_mod.instalar),
            Some(EstadoMod::ConActualizacion { .. }) => Some(t.bloque_mod.actualizar),
            _ => None,
        };
        let aviso = sabido_ahora
            .carpeta
            .as_deref()
            .zip(boton_que_sustituye)
            .map(|(ruta, accion)| {
                label()
                    .text(rellenar(
                        t.bloque_mod.aviso_carpeta,
                        &[("ruta", ruta), ("accion", accion)],
                    ))
                    .line_height(tema::ALTO_LINEA_COMPACTO)
            });

        let fila = sabido_ahora.estado.as_ref().map(|estado| {
            let (instalada, publicada, cual, texto, accion) = match estado {
                EstadoMod::SinInstalar { publicada } => (
                    None,
                    publicada.as_deref(),
                    Estado::Atencion,
                    t.bloque_mod.sin_instalar,
                    Some((t.bloque_mod.instalar, Orden::Instalar)),
                ),
                // Copiado a mano: instalarlo cargaría el Mod dos veces.
                EstadoMod::PuestoAMano { publicada } => (
                    Some(t.bloque_mod.a_mano),
                    publicada.as_deref(),
                    Estado::Bien,
                    t.bloque_mod.puesto_a_mano,
                    None,
                ),
                EstadoMod::AlDia {
                    instalada,
                    publicada,
                } => (
                    Some(instalada.as_str()),
                    Some(publicada.as_str()),
                    Estado::Bien,
                    t.bloque_mod.al_dia,
                    None,
                ),
                EstadoMod::ConActualizacion {
                    instalada,
                    publicada,
                } => (
                    Some(instalada.as_str()),
                    Some(publicada.as_str()),
                    Estado::Atencion,
                    t.bloque_mod.con_actualizacion,
                    Some((t.bloque_mod.actualizar, Orden::Actualizar)),
                ),
            };
            let accion = accion.map(|(texto, orden)| {
                let entorno = entorno.clone();
                boton(texto, Clase::EnBanda, move || {
                    cambiar(&entorno, ocupado, sabido, orden)
                })
                .desactivado(!libre)
            });
            // Sin sitio para las dos cosas, la acción baja bajo las cifras.
            let fila = if en_linea {
                rect()
                    .horizontal()
                    .main_align(Alignment::SpaceBetween)
                    .cross_align(Alignment::End)
            } else {
                rect().spacing(tema::ESP_16)
            };
            fila.width(Size::fill())
                .child(
                    rect()
                        .horizontal()
                        .spacing(tema::ESP_32)
                        .child(cifra(
                            t.bloque_mod.instalada,
                            instalada,
                            t.bloque_mod.sin_version,
                        ))
                        .child(cifra(
                            t.bloque_mod.publicada,
                            publicada,
                            t.bloque_mod.sin_version,
                        )),
                )
                .child(
                    rect()
                        .horizontal()
                        .cross_align(Alignment::Center)
                        .spacing(tema::ESP_16)
                        .child(chip(p, cual, texto, p.sobre_banda))
                        .maybe_child(accion),
                )
        });

        let vivo = match en_curso {
            Some(orden) => {
                let texto = match orden {
                    Orden::Comprobar => t.marcha.comprobando,
                    Orden::Instalar => t.marcha.instalando,
                    Orden::Actualizar => t.marcha.actualizando,
                };
                Some(chip(p, Estado::Marcha, texto, p.sobre_banda))
            }
            None => matches!(sabido_ahora.resultado, Some(Ok(())))
                .then(|| chip(p, Estado::Bien, t.resultado.ok, p.sobre_banda)),
        };
        let omitidas = lista_de_carpetas(t.bloque_mod.aviso_omitidas, &sabido_ahora.omitidas);
        let sin_respuesta = lista_de_carpetas(
            t.bloque_mod.aviso_sin_respuesta,
            &sabido_ahora.sin_respuesta,
        );
        let fallo = match &sabido_ahora.resultado {
            Some(Err(error)) => Some(aviso_error(p, idioma, error, None, p.sobre_banda, None)),
            _ => None,
        };

        rect()
            .width(Size::fill())
            .on_sized(move |e: Event<SizedEventData>| ancho.set_if_modified(e.area.width()))
            .padding((tema::ESP_16, tema::ESP_24, tema::ESP_20, tema::ESP_24))
            .spacing(tema::ESP_12)
            .color(p.sobre_banda)
            .background(tema::chaflan(tema::CHAFLAN_BANDA, p.banda, None))
            .child(titulares(p, t))
            .maybe_child(error_lectura)
            .child(
                rect()
                    .width(Size::fill())
                    .height(Size::px(tema::GROSOR_FILETE))
                    .background(p.sobre_banda),
            )
            .maybe_child(fila)
            .maybe_child(aviso)
            .maybe_child(vivo)
            .maybe_child(fallo)
            .maybe_child(omitidas)
            .maybe_child(sin_respuesta)
    }
}
