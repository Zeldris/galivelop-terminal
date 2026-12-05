//! Los tokens de la marca (docs/marca.md) como valores de Freya: **único sitio con colores** (`tests/marca.rs`).
//! Claro y oscuro, tipografías, tamaños, espaciados, grosores y medidas de la pantalla.

use freya::prelude::{Color, Label, TextStyleExt, label};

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

/// La ventana de diseño y la ficha mínima de la rejilla (3 por fila a 960, 1 por debajo de unos 580).
pub const ANCHO_VENTANA: f64 = 960.0;
pub const ALTO_VENTANA: f64 = 720.0;
pub const ANCHO_FICHA: f32 = 256.0;
