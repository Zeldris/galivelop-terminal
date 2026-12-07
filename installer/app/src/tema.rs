//! Los tokens de la marca (docs/marca.md) como valores de Freya: **único sitio con colores** (`tests/integracion/marca.rs`).
//! Claro y oscuro, tipografías, tamaños, espaciados, grosores y medidas de la pantalla.

use freya::engine::prelude::{Canvas, Paint, PathBuilder, SkRect};
use freya::prelude::{
    Color, Fill, FillRenderContext, Label, Platform, PreferredTheme, RenderCallback, RenderTarget,
    TextStyleExt, label,
};

/// Los colores de un modo. Los de Estado son privados: solo salen con su icono, por [`Paleta::senal`].
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Paleta {
    pub fondo: Color,
    pub panel: Color,
    pub plano: Color,
    pub tinta: Color,
    pub tinta_2: Color,
    pub tinta_3: Color,
    pub alga: Color,
    pub filete: Color,
    pub borde_campo: Color,
    /// Índigo hondo en claro y claro en oscuro: texto, botón, enlaces.
    pub acento: Color,
    /// Índigo vivo: barras y puntos.
    pub acento_vivo: Color,
    pub sobre_acento: Color,
    pub foco: Color,
    /// Banda índigo, igual en los dos modos.
    pub banda: Color,
    pub sobre_banda: Color,
    /// Líneas del papel cuadriculado.
    pub reticula: Color,
    estado_bien: Color,
    estado_marcha: Color,
    estado_atencion: Color,
    estado_fallo: Color,
}

/// El modo por defecto del Instalador.
pub const CLARO: Paleta = Paleta {
    fondo: Color::from_rgb(0xfb, 0xfc, 0xfd),
    panel: Color::from_rgb(0xff, 0xff, 0xff),
    plano: Color::from_rgb(0xf1, 0xf6, 0xf9),
    tinta: Color::from_rgb(0x13, 0x21, 0x2b),
    tinta_2: Color::from_rgb(0x4a, 0x5c, 0x69),
    tinta_3: Color::from_rgb(0x5a, 0x6d, 0x7a),
    alga: Color::from_rgb(0x5d, 0x7a, 0x6a),
    filete: Color::from_rgb(0xb9, 0xcb, 0xd6),
    borde_campo: Color::from_rgb(0x6f, 0x86, 0x96),
    acento: Color::from_rgb(0x53, 0x41, 0xc9),
    acento_vivo: Color::from_rgb(0x6c, 0x5c, 0xe7),
    sobre_acento: Color::from_rgb(0xff, 0xff, 0xff),
    foco: Color::from_rgb(0x53, 0x41, 0xc9),
    banda: Color::from_rgb(0x53, 0x41, 0xc9),
    sobre_banda: Color::from_rgb(0xff, 0xff, 0xff),
    reticula: Color::from_rgb(0xee, 0xf3, 0xf6),
    estado_bien: Color::from_rgb(0x2e, 0x7d, 0x57),
    estado_marcha: Color::from_rgb(0x00, 0x72, 0xa8),
    estado_atencion: Color::from_rgb(0x8a, 0x5a, 0x00),
    estado_fallo: Color::from_rgb(0xa3, 0x13, 0x5f),
};

/// El modo oscuro, cuando el sistema lo pide.
pub const OSCURO: Paleta = Paleta {
    fondo: Color::from_rgb(0x0d, 0x17, 0x1e),
    panel: Color::from_rgb(0x11, 0x1f, 0x29),
    plano: Color::from_rgb(0x16, 0x24, 0x2e),
    tinta: Color::from_rgb(0xe6, 0xee, 0xf3),
    tinta_2: Color::from_rgb(0x9f, 0xb2, 0xbf),
    tinta_3: Color::from_rgb(0x7d, 0x91, 0x9e),
    alga: Color::from_rgb(0x8f, 0xb0, 0x9e),
    filete: Color::from_rgb(0x2b, 0x3d, 0x49),
    borde_campo: Color::from_rgb(0x6b, 0x87, 0x98),
    acento: Color::from_rgb(0x8f, 0x82, 0xee),
    sobre_acento: Color::from_rgb(0x0d, 0x17, 0x1e),
    foco: Color::from_rgb(0x8f, 0x82, 0xee),
    reticula: Color::from_rgb(0x12, 0x1e, 0x27),
    estado_bien: Color::from_rgb(0x3f, 0xb2, 0x7f),
    estado_marcha: Color::from_rgb(0x1a, 0xa6, 0xdf),
    estado_atencion: Color::from_rgb(0xe0, 0xa5, 0x26),
    estado_fallo: Color::from_rgb(0xe0, 0x55, 0x9a),
    ..CLARO
};

/// La paleta que toca según lo que pide el sistema.
pub const fn paleta(preferido: PreferredTheme) -> Paleta {
    match preferido {
        PreferredTheme::Light => CLARO,
        PreferredTheme::Dark => OSCURO,
    }
}

/// La paleta de la ventana en curso, desde un componente: leerla lo suscribe, y si el sistema cambia se repinta.
/// Freya 0.5.4 saca el tema de winit 0.30, que en Linux no lo da: allí sale siempre el claro.
pub fn paleta_del_sistema() -> Paleta {
    paleta(*Platform::get().current_window().preferred_theme.read())
}

/// Los Estados de la marca. «En marcha» es un ● fijo: nada se mueve.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Estado {
    Bien,
    Marcha,
    Atencion,
    Fallo,
}

impl Estado {
    pub const fn icono(self) -> &'static str {
        match self {
            Estado::Bien => "✓",
            Estado::Marcha => "●",
            Estado::Atencion => "◌",
            Estado::Fallo => "✗",
        }
    }
}

impl Paleta {
    /// Un texto de Estado: su icono delante y su color. Es la única salida de los colores de Estado.
    pub fn senal(&self, estado: Estado, texto: &str) -> Label {
        let color = match estado {
            Estado::Bien => self.estado_bien,
            Estado::Marcha => self.estado_marcha,
            Estado::Atencion => self.estado_atencion,
            Estado::Fallo => self.estado_fallo,
        };
        label()
            .text(format!("{} {texto}", estado.icono()))
            .color(color)
    }
}

/// Familias de títulos (Big Shoulders Display), cuerpo (Literata) y datos (JetBrains Mono), con nombre propio: ninguna
/// fuente del sistema se llama así, de modo que lo que se pide con ellos sale del binario.
pub const FUENTE_TITULO: &str = "GVTerm Titulo";
pub const FUENTE_CUERPO: &str = "GVTerm Cuerpo";
pub const FUENTE_DATOS: &str = "GVTerm Datos";

/// Las tipografías que van dentro del binario (Q-133; origen en `fuentes/LEEME.md`), por familia.
pub const FUENTES: [(&str, &[u8]); 3] = [
    (
        FUENTE_TITULO,
        include_bytes!("../fuentes/BigShouldersDisplay.ttf"),
    ),
    (FUENTE_CUERPO, include_bytes!("../fuentes/Literata.ttf")),
    (FUENTE_DATOS, include_bytes!("../fuentes/JetBrainsMono.ttf")),
];

pub const PESO_CUERPO: i32 = 400;
pub const PESO_CUERPO_FUERTE: i32 = 600;
pub const PESO_TITULO: i32 = 700;
pub const PESO_TITULO_FUERTE: i32 = 800;
pub const PESO_DATOS: i32 = 400;
pub const PESO_DATOS_FUERTE: i32 = 500;
pub const PESO_CIFRA: i32 = 600;

pub const TAM_CUERPO: f32 = 17.0;
pub const TAM_DATOS: f32 = 12.0;
pub const TAM_TITULO_1: f32 = 40.0;
pub const TAM_TITULO_2: f32 = 24.0;
pub const TAM_MARCA: f32 = 24.0;
pub const TAM_CIFRA: f32 = 32.0;

/// Interlineados, como factor del tamaño.
pub const ALTO_LINEA: f32 = 1.6;
pub const ALTO_LINEA_COMPACTO: f32 = 1.4;
pub const ALTO_LINEA_TITULO: f32 = 1.1;
pub const ALTO_LINEA_TITULAR: f32 = 1.02;
pub const ALTO_LINEA_CIFRA: f32 = 1.1;

/// Espaciado entre letras, como factor del tamaño (`em`).
pub const RASTRO_TITULO: f32 = 0.02;
pub const RASTRO_TITULAR: f32 = 0.01;
pub const RASTRO_DATOS: f32 = 0.06;

/// Rótulo de tinta invertido del titular, como factor del tamaño (`em`).
pub const ROTULO_MARGEN: f32 = 0.08;
pub const ROTULO_RELLENO_ARRIBA: f32 = 0.04;
pub const ROTULO_RELLENO_LADOS: f32 = 0.14;

/// Casilla y etiqueta de lo que no se puede marcar.
pub const OPACIDAD_INACTIVO: f32 = 0.6;

/// Paso del papel cuadriculado.
pub const PASO_RETICULA: f32 = 24.0;

pub const ESP_1: f32 = 1.0;
pub const ESP_2: f32 = 2.0;
pub const ESP_4: f32 = 4.0;
pub const ESP_6: f32 = 6.0;
pub const ESP_8: f32 = 8.0;
pub const ESP_10: f32 = 10.0;
pub const ESP_12: f32 = 12.0;
pub const ESP_16: f32 = 16.0;
pub const ESP_20: f32 = 20.0;
pub const ESP_24: f32 = 24.0;
pub const ESP_32: f32 = 32.0;
pub const ESP_36: f32 = 36.0;
pub const ESP_48: f32 = 48.0;
pub const ESP_72: f32 = 72.0;

/// Filetes y chaflanes (esquinas rectas o a 45°).
pub const GROSOR_FILETE: f32 = 1.0;
pub const GROSOR_REGLA: f32 = 2.0;
pub const GROSOR_FOCO: f32 = 2.0;
pub const CHAFLAN_BOTON: f32 = 10.0;
pub const CHAFLAN_PANEL: f32 = 14.0;
pub const CHAFLAN_BANDA: f32 = 28.0;
pub const FILETE_ANTETITULO: f32 = 28.0;
/// El monograma provisional: su lado y el corte, en la proporción del contorno de la familia (28 de 128).
pub const LADO_MONOGRAMA: f32 = ESP_36;
pub const CHAFLAN_MONOGRAMA: f32 = LADO_MONOGRAMA * 28.0 / 128.0;

/// Lo que corre el contenido con cada pulsación de flecha.
pub const PASO_TECLA: f32 = ESP_48;
/// Desde este ancho, las cifras del Mod y su acción caben en una fila (la versión más larga, con su chip y su botón).
pub const ANCHO_FILA_MOD: f32 = 640.0;

/// La ventana de diseño y la ficha mínima de la rejilla (3 por fila a 960, 1 por debajo de unos 580).
pub const ANCHO_VENTANA: f64 = 960.0;
pub const ALTO_VENTANA: f64 = 720.0;
pub const ANCHO_FICHA: f32 = 256.0;
/// Desde este ancho, el modo del Tema y sus botones caben en una fila.
pub const ANCHO_FILA_TEMAS: f32 = 600.0;

/// Dónde empieza cada línea del papel a lo largo de `largo`: cada [`PASO_RETICULA`] desde 0.
pub fn lineas_reticula(largo: f32) -> impl Iterator<Item = f32> {
    // `as` satura: un largo negativo o que no es número da cero líneas.
    let lineas = (largo / PASO_RETICULA).ceil() as u32;
    (0..lineas).map(|n| n as f32 * PASO_RETICULA)
}

/// Los vértices, en el sentido del reloj desde arriba a la izquierda, de un rectángulo de `ancho`×`alto` con la
/// esquina de arriba a la derecha cortada `corte` px a 45°, metido `dentro` px por todos sus lados (el interior de su
/// borde). El corte no pasa del lado más corto.
pub fn contorno_chaflan(ancho: f32, alto: f32, corte: f32, dentro: f32) -> [(f32, f32); 5] {
    let (ancho, alto) = (ancho.max(0.0), alto.max(0.0));
    let dentro = dentro.min(ancho / 2.0).min(alto / 2.0).max(0.0);
    let (derecha, abajo) = (ancho - dentro, alto - dentro);
    // Para que la diagonal interior quede también a `dentro` px de la exterior.
    let corte = (corte - dentro * (2.0 - std::f32::consts::SQRT_2))
        .min(derecha - dentro)
        .min(abajo - dentro)
        .max(0.0);
    [
        (dentro, dentro),
        (derecha - corte, dentro),
        (derecha, dentro + corte),
        (derecha, abajo),
        (dentro, abajo),
    ]
}

fn pintura(color: Color, suave: bool) -> Paint {
    let mut pintura = Paint::default();
    pintura.set_anti_alias(suave);
    pintura.set_color(color);
    pintura
}

/// Un fondo dibujado a mano: Freya da el lienzo ya recortado al elemento, con su origen y en medidas lógicas.
fn dibujo(pinta: impl Fn(&Canvas, f32, f32) + 'static) -> Fill {
    Fill::Callback(RenderCallback::new(
        move |contexto: &mut FillRenderContext| {
            let (ancho, alto) = (contexto.size.width, contexto.size.height);
            if let RenderTarget::Background { canvas, .. } = &contexto.target {
                pinta(canvas, ancho, alto);
            }
        },
    ))
}

/// El papel cuadriculado: el fondo de la paleta con sus líneas de [`GROSOR_FILETE`] cada [`PASO_RETICULA`].
pub fn papel(paleta: Paleta) -> Fill {
    dibujo(move |lienzo, ancho, alto| {
        lienzo.draw_rect(SkRect::from_wh(ancho, alto), &pintura(paleta.fondo, false));
        let linea = pintura(paleta.reticula, false);
        for x in lineas_reticula(ancho) {
            lienzo.draw_rect(SkRect::from_xywh(x, 0.0, GROSOR_FILETE, alto), &linea);
        }
        for y in lineas_reticula(alto) {
            lienzo.draw_rect(SkRect::from_xywh(0.0, y, ancho, GROSOR_FILETE), &linea);
        }
    })
}

fn poligono(lienzo: &Canvas, vertices: [(f32, f32); 5], color: Color) {
    let [primero, resto @ ..] = vertices;
    let mut trazo = PathBuilder::new();
    trazo.move_to(primero);
    for vertice in resto {
        trazo.line_to(vertice);
    }
    trazo.close();
    lienzo.draw_path(&trazo.detach(), &pintura(color, true));
}

/// El fondo de un panel, un botón o la banda: `relleno` con el chaflán de `corte` ([`CHAFLAN_PANEL`],
/// [`CHAFLAN_BOTON`] o [`CHAFLAN_BANDA`]) y, si lo lleva, su borde de [`GROSOR_FILETE`], diagonal incluida. Por la
/// esquina cortada se ve lo de detrás. El elemento no pone además `border`: dibujaría la esquina entera.
pub fn chaflan(corte: f32, relleno: Color, borde: Option<Color>) -> Fill {
    dibujo(move |lienzo, ancho, alto| {
        let fuera = contorno_chaflan(ancho, alto, corte, 0.0);
        match borde {
            Some(borde) => {
                poligono(lienzo, fuera, borde);
                let dentro = contorno_chaflan(ancho, alto, corte, GROSOR_FILETE);
                poligono(lienzo, dentro, relleno);
            }
            None => poligono(lienzo, fuera, relleno),
        }
    })
}
