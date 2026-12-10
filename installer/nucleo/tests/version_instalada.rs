//! La versión instalada del Mod con varias instalaciones: la más antigua de las que se pueden reponer (T49).

use std::path::Path;

use gvterm_nucleo::ejecutor::{Ejecutor, ErrorEjecutar, Salida};
use gvterm_nucleo::plugin::version_instalada;

struct Lista(String);

impl Ejecutor for Lista {
    fn ejecutar_con_entrada(&self, _: &str, _: &[&str], _: &str) -> Result<Salida, ErrorEjecutar> {
        Ok(Salida {
            codigo: Some(0),
            stdout: self.0.clone(),
            stderr: String::new(),
        })
    }
}

fn entrada(ambito: &str, carpeta: Option<&Path>, version: &str) -> serde_json::Value {
    let mut e = serde_json::json!({"id": "gvterm@gvterm", "scope": ambito, "version": version});
    if let Some(carpeta) = carpeta {
        e["projectPath"] = carpeta.to_str().unwrap().into();
    }
    e
}

#[test]
fn es_la_mas_antigua_de_las_que_se_pueden_reponer() {
    let dir = tempfile::tempdir().unwrap();
    let a = dir.path();
    let no = a.join("ya-no-esta");
    let casos = [
        // Una atrasada que no es la primera.
        (
            vec![
                entrada("user", None, "0.10.0"),
                entrada("project", Some(a), "0.9.0"),
            ],
            Some("0.9.0"),
        ),
        // La de una carpeta borrada no cuenta.
        (
            vec![
                entrada("local", Some(&no), "0.1.0"),
                entrada("user", None, "0.2.0"),
            ],
            Some("0.2.0"),
        ),
        // Una que no es semver no tapa a las demás.
        (
            vec![
                entrada("user", None, "unknown"),
                entrada("local", Some(a), "0.2.0"),
            ],
            Some("0.2.0"),
        ),
        // Si ninguna lo es, se da para que salga el error.
        (vec![entrada("user", None, "unknown")], Some("unknown")),
        // `managed` solo cuenta si no hay de las otras.
        (
            vec![
                entrada("managed", None, "0.1.0"),
                entrada("user", None, "0.2.0"),
            ],
            Some("0.2.0"),
        ),
        (
            vec![
                entrada("managed", None, "0.1.0"),
                entrada("local", Some(&no), "0.0.1"),
            ],
            Some("0.1.0"),
        ),
        (vec![entrada("project", Some(&no), "0.1.0")], None),
    ];
    for (entradas, esperada) in casos {
        let lista = serde_json::Value::from(entradas).to_string();
        assert_eq!(
            version_instalada(&Lista(lista.clone())),
            Ok(esperada.map(str::to_string)),
            "{lista}"
        );
    }
}
