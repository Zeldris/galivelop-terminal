//! Prueba de humo contra el `claude` de verdad: la forma de `plugin marketplace list --json` de la que dependen los
//! dobles escritos a mano (T46). Solo lee; sin `claude` se salta.

use std::time::Duration;

use gvterm_nucleo::ejecutor::{Ejecutor, EjecutorSistema, ErrorEjecutar};
use serde_json::Value;

#[test]
fn marketplace_list_de_claude_tiene_la_forma_que_se_lee() {
    let args = ["plugin", "marketplace", "list", "--json"];
    let salida = match EjecutorSistema.ejecutar_con_plazo("claude", &args, Duration::from_secs(60))
    {
        Err(ErrorEjecutar::NoEncontrado { .. }) => {
            eprintln!("saltada: no hay claude en el PATH");
            return;
        }
        otro => otro
            .expect("claude no se pudo lanzar")
            .expect("claude no acabó en 60 s"),
    };
    assert_eq!(salida.codigo, Some(0), "{}", salida.stderr);
    let v: Value = serde_json::from_str(&salida.stdout).expect("la salida no es JSON");
    let entradas = v.as_array().expect("la salida no es una lista");
    for e in entradas {
        let texto = |campo: &str| e.get(campo).and_then(Value::as_str);
        assert!(texto("name").is_some(), "sin name: {e}");
        assert!(
            texto("installLocation").is_some(),
            "sin installLocation: {e}"
        );
        // El campo con la fuente, que es el que se compara y el que se vuelve a poner si falla el cambio.
        let campo = match texto("source").unwrap_or_else(|| panic!("sin source: {e}")) {
            "github" => "repo",
            "git" | "url" => "url",
            "directory" | "file" => "path",
            _ => continue,
        };
        assert!(texto(campo).is_some(), "sin {campo}: {e}");
    }
}
