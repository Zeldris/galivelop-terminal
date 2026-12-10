//! Prueba de humo contra el `claude` de verdad: la forma de `plugin marketplace list --json` y de `plugin list --json`
//! de la que dependen los dobles escritos a mano (T46, T47). Usa una configuración temporal (`CLAUDE_CONFIG_DIR`) con
//! un marketplace de carpeta; sin `claude` se salta, salvo en el CI de Linux. Es la única prueba de este binario: cambia el
//! entorno del proceso.

use std::path::Path;
use std::time::Duration;

use gvterm_nucleo::ejecutor::{Ejecutor, EjecutorSistema, ErrorEjecutar};
use serde_json::Value;

/// La salida de una orden `claude` que acaba bien, lanzada desde `carpeta`.
fn claude(carpeta: &Path, args: &[&str]) -> String {
    let s = EjecutorSistema
        .ejecutar_en(carpeta, "claude", args, Duration::from_secs(60))
        .expect("claude no se pudo lanzar")
        .expect("claude no acabó en 60 s");
    assert_eq!(s.codigo, Some(0), "{args:?}: {}{}", s.stdout, s.stderr);
    s.stdout
}

fn lista(carpeta: &Path, args: &[&str]) -> Vec<Value> {
    serde_json::from_str(&claude(carpeta, args)).expect("la salida no es una lista JSON")
}

#[test]
fn las_listas_de_claude_tienen_la_forma_que_se_lee() {
    if let Err(ErrorEjecutar::NoEncontrado { .. }) =
        EjecutorSistema.ejecutar("claude", &["--version"])
    {
        // El CI de Linux instala claude (`ciInstall`); el de Windows (`windows.yml`) no, y allí `claude.cmd` de npm
        // tampoco se encontraría (T13).
        assert!(
            cfg!(windows) || std::env::var_os("CI").is_none(),
            "en CI tiene que haber claude en el PATH"
        );
        eprintln!("saltada: no hay claude en el PATH");
        return;
    }
    let dir = tempfile::tempdir().unwrap();
    let escribir = |ruta: &str, texto: &str| {
        let ruta = dir.path().join(ruta);
        std::fs::create_dir_all(ruta.parent().unwrap()).unwrap();
        std::fs::write(ruta, texto).unwrap();
    };
    escribir(
        "mkt/.claude-plugin/marketplace.json",
        r#"{"name":"gvterm","owner":{"name":"gvterm"},"plugins":[{"name":"gvterm","source":"./mod"}]}"#,
    );
    escribir(
        "mkt/mod/.claude-plugin/plugin.json",
        r#"{"name":"gvterm","version":"0.0.1"}"#,
    );
    let proyecto = dir.path().join("proyecto");
    std::fs::create_dir_all(&proyecto).unwrap();
    // SAFETY: no hay otra prueba ni otro hilo en este binario que lea el entorno a la vez.
    unsafe { std::env::set_var("CLAUDE_CONFIG_DIR", dir.path().join("config")) };

    let mkt = dir.path().join("mkt");
    claude(
        &proyecto,
        &["plugin", "marketplace", "add", mkt.to_str().unwrap()],
    );
    let marketplaces = lista(&proyecto, &["plugin", "marketplace", "list", "--json"]);
    assert!(!marketplaces.is_empty(), "no lista el marketplace añadido");
    for e in &marketplaces {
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

    claude(
        &proyecto,
        &["plugin", "install", "gvterm@gvterm", "--scope", "local"],
    );
    let plugins = lista(&proyecto, &["plugin", "list", "--json"]);
    let e = plugins
        .iter()
        .find(|e| e["id"] == "gvterm@gvterm")
        .unwrap_or_else(|| panic!("no lista el plugin instalado: {plugins:?}"));
    assert_eq!(e["scope"], "local", "{e}");
    let ruta = e["projectPath"]
        .as_str()
        .unwrap_or_else(|| panic!("sin projectPath: {e}"));
    assert_eq!(
        std::fs::canonicalize(ruta).unwrap(),
        std::fs::canonicalize(&proyecto).unwrap()
    );
    assert!(e["enabled"].is_boolean(), "{e}");
}
