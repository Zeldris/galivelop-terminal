//! T26: el tema del sistema en Linux. Lo que se lee del portal con `mundy` se traduce a la paleta de Freya; sin
//! preferencia no se toca la que hay.
#![cfg(target_os = "linux")]

use freya::prelude::PreferredTheme;
use gvterm::tema_linux::tema_de;
use mundy::ColorScheme;

#[test]
fn oscuro_y_claro_se_traducen() {
    assert_eq!(tema_de(ColorScheme::Dark), Some(PreferredTheme::Dark));
    assert_eq!(tema_de(ColorScheme::Light), Some(PreferredTheme::Light));
}

#[test]
fn sin_preferencia_no_cambia_nada() {
    assert_eq!(tema_de(ColorScheme::NoPreference), None);
}
