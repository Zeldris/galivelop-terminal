# Instalador

Aquí vivirá el Instalador: la aplicación de escritorio (Tauri v2, Linux y Windows) que instala y actualiza el Mod y
aplica un Tema de terminal en los Emuladores de terminal que marque la persona (T6 y T7 de
[`docs/roadmap.md`](../docs/roadmap.md)).

## Compilar y probar

```
bash installer/cargo.sh test
```

`installer/cargo.sh` corre `cargo` sobre este workspace: directamente si la máquina tiene compilador de C y `cargo`
(el CI) y, si no, dentro del contenedor distrobox `gvterm-dev`. Cualquier argumento pasa a `cargo` (`fmt --all --check`,
`clippy --workspace --all-targets -- -D warnings`). El núcleo, sin interfaz ni Tauri, está en `nucleo/`.
