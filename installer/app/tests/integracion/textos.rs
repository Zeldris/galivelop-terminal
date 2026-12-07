//! Los textos de pantalla en español e inglés, y el idioma que sale del sistema. Que los dos idiomas tengan los
//! mismos textos lo obliga el compilador (`Textos`).

use gvterm::textos::{EN, ES, Idioma, rellenar};

/// Los dos idiomas, texto a texto: `(clave, español, inglés)`.
fn parejas() -> Vec<(String, &'static str, &'static str)> {
    let (es, en) = (ES.todos(), EN.todos());
    assert!(es.len() > 40, "se miran muy pocos textos: {}", es.len());
    assert_eq!(es.len(), en.len());
    es.into_iter()
        .zip(en)
        .map(|((clave, es), (otra, en))| {
            assert_eq!(clave, otra);
            (clave, es, en)
        })
        .collect()
}

fn todos() -> Vec<(String, &'static str)> {
    parejas()
        .into_iter()
        .flat_map(|(clave, es, en)| [(format!("es {clave}"), es), (format!("en {clave}"), en)])
        .collect()
}

#[test]
fn ningun_texto_esta_vacio() {
    for (clave, texto) in todos() {
        assert!(!texto.trim().is_empty(), "{clave} vacío");
    }
}

#[test]
fn sin_exclamaciones_ni_emojis_y_sin_mas_simbolos_que_los_iconos() {
    for (clave, texto) in todos() {
        // Lista de lo admitido: letras, cifras, puntuación y los cuatro iconos de Estado. Un emoji no está.
        let fuera: Vec<char> = texto
            .chars()
            .filter(|&c| {
                c == '!'
                    || !(c.is_alphanumeric()
                        || c.is_ascii_punctuation()
                        || c == ' '
                        || "¿…«»✓●◌✗".contains(c))
            })
            .collect();
        assert!(fuera.is_empty(), "{clave}: fuera de la voz {fuera:?}");
    }
}

#[test]
fn los_huecos_son_los_mismos_en_los_dos_idiomas() {
    fn huecos(texto: &str) -> Vec<&str> {
        let mut salida: Vec<&str> = texto
            .split('{')
            .skip(1)
            .filter_map(|trozo| trozo.split_once('}').map(|(nombre, _)| nombre))
            .collect();
        salida.sort_unstable();
        salida
    }
    assert_eq!(huecos(ES.resultado.error_emulador), ["mensaje", "nombre"]);
    for (clave, es, en) in parejas() {
        assert_eq!(huecos(es), huecos(en), "{clave}");
    }
}

#[test]
fn el_ingles_esta_traducido() {
    // Los nombres propios y los términos que se escriben igual; nada más puede coincidir.
    let iguales: Vec<String> = parejas()
        .into_iter()
        .filter(|(_, es, en)| es == en)
        .map(|(clave, ..)| clave)
        .collect();
    assert_eq!(
        iguales,
        [
            "cabecera.titulo",
            "cabecera.idioma_es",
            "cabecera.idioma_en",
            "temas.flatpak",
            "temas.preview",
            // Solo huecos.
            "resultado.error_emulador",
        ]
    );
}

#[test]
fn cada_idioma_da_sus_textos_y_su_sigla() {
    assert_eq!(Idioma::Es.textos().temas.titulo, "Temas de terminal");
    assert_eq!(Idioma::En.textos().temas.titulo, "Terminal themes");
    assert_eq!((Idioma::Es.sigla(), Idioma::En.sigla()), ("ES", "EN"));
}

#[test]
fn el_idioma_sale_de_la_lengua_es_a_espanol_y_lo_demas_a_ingles() {
    for lengua in [
        "es",
        "es-ES",
        "es-MX",
        "ES",
        "es_ES.UTF-8",
        "es@euro",
        " es-ES ",
    ] {
        assert_eq!(Idioma::de(Some(lengua)), Idioma::Es, "{lengua:?}");
    }
    for lengua in ["en-US", "fr-FR", "", "e", "est", "C", "POSIX", "ñ"] {
        assert_eq!(Idioma::de(Some(lengua)), Idioma::En, "{lengua:?}");
    }
    assert_eq!(Idioma::de(None), Idioma::En);
}

/// La detección de verdad: este mismo test, en un proceso hijo con el entorno que toca. En Windows el idioma no sale
/// del entorno y lo mira la persona (T13).
#[cfg(unix)]
#[test]
fn el_idioma_del_sistema_sale_del_entorno() {
    const ESPERADO: &str = "GVTERM_TEST_IDIOMA";
    if let Ok(esperado) = std::env::var(ESPERADO) {
        assert_eq!(Idioma::del_sistema().sigla(), esperado);
        return;
    }
    let casos: [(&[(&str, &str)], &str); 6] = [
        (&[("LANG", "es_ES.UTF-8")], "ES"),
        (&[("LANG", "en_US.UTF-8")], "EN"),
        (&[("LANG", "fr_FR.UTF-8")], "EN"),
        (&[("LANG", "en_US.UTF-8"), ("LC_ALL", "es_ES.UTF-8")], "ES"),
        (&[("LANG", "")], "EN"),
        (&[], "EN"),
    ];
    for (entorno, esperado) in casos {
        let mut hijo = std::process::Command::new(std::env::current_exe().expect("este test"));
        for variable in ["LANGUAGE", "LC_ALL", "LC_MESSAGES", "LANG"] {
            hijo.env_remove(variable);
        }
        let salida = hijo
            .args([
                "--exact",
                &super::nombre_del_test(module_path!(), "el_idioma_del_sistema_sale_del_entorno"),
            ])
            .envs(entorno.iter().copied())
            .env(ESPERADO, esperado)
            .output()
            .expect("el proceso hijo arranca");
        let dicho = String::from_utf8_lossy(&salida.stdout);
        assert!(
            salida.status.success() && dicho.contains("1 passed"),
            "{entorno:?} → {esperado}:\n{dicho}"
        );
    }
}

#[test]
fn rellenar_cambia_los_huecos_con_valor() {
    assert_eq!(
        rellenar("Versión {version}", &[("version", "1.2.3")]),
        "Versión 1.2.3"
    );
    assert_eq!(rellenar("{a} {b}", &[("a", "x")]), "x {b}");
    assert_eq!(rellenar("{a}{a} {", &[("a", "x")]), "xx {");
    // Un valor con forma de hueco (un nombre o un mensaje de fuera) sale tal cual.
    assert_eq!(rellenar("{a} {b}", &[("a", "{b}"), ("b", "y")]), "{b} y");
}

#[test]
fn un_error_que_no_se_conoce_cae_en_desconocido() {
    assert_eq!(ES.de_error("sin_claude"), ES.errores.sin_claude);
    assert_eq!(EN.de_error("io"), EN.errores.io);
    assert_eq!(EN.de_error("algo_nuevo"), EN.errores.desconocido);
}

/// Los `tipo` escritos en el código de las acciones: `=> "tipo"` y `ErrorComando::new("tipo"`.
fn tipos_de(fuente: &str) -> Vec<&str> {
    let tras = |marca: &'static str| {
        fuente.split(marca).skip(1).filter_map(|trozo| {
            let (tipo, _) = trozo.trim_start().strip_prefix('"')?.split_once('"')?;
            let valido =
                !tipo.is_empty() && tipo.bytes().all(|b| b.is_ascii_lowercase() || b == b'_');
            valido.then_some(tipo)
        })
    };
    tras("=>").chain(tras("ErrorComando::new(")).collect()
}

#[test]
fn cada_tipo_de_error_de_las_acciones_tiene_su_texto() {
    let mut tipos = tipos_de(include_str!("../../../nucleo/src/acciones/errores.rs"));
    tipos.extend(tipos_de(include_str!(
        "../../../nucleo/src/acciones/mod.rs"
    )));
    tipos.sort_unstable();
    tipos.dedup();
    assert!(
        tipos.len() >= 12,
        "se encuentran muy pocos tipos: {tipos:?}"
    );
    for esperado in [
        "sin_claude",
        "emulador_no_encontrado",
        "emulador_desconocido",
    ] {
        assert!(tipos.contains(&esperado), "falta {esperado} en {tipos:?}");
    }
    // `tarea_interrumpida` no sale de las acciones: la da quien las lanza fuera del hilo de la ventana.
    tipos.push("tarea_interrumpida");
    for textos in [&ES, &EN] {
        let con_texto: Vec<&str> = textos.errores.campos().iter().map(|(c, _)| *c).collect();
        for tipo in &tipos {
            assert!(con_texto.contains(tipo), "sin texto: {tipo}");
        }
    }
}
