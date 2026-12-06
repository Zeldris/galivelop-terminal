# Instalador

El Instalador: la aplicación de escritorio (Rust y Freya, Linux y Windows) que instala y actualiza el Mod y
aplica un Tema de terminal en los Emuladores de terminal que marque la persona (T6 y T7 de
[`docs/roadmap.md`](../docs/roadmap.md)).

## Compilar y probar

```
bash installer/cargo.sh test
```

`installer/cargo.sh` corre `cargo` sobre este workspace: directamente si la máquina tiene compilador de C y `cargo`
(el CI) y, si no, dentro del contenedor distrobox `gvterm-dev`. Cualquier argumento pasa a `cargo` (`fmt --all --check`,
`clippy --workspace --all-targets -- -D warnings`). El núcleo, sin interfaz, está en `nucleo/`. En cada pull
request, y en cada push fuera de `main` que toque `installer/`, `.github/workflows/windows.yml` corre además `clippy` y los tests del workspace en Windows.

## Interfaz (Freya)

```
bash installer/cargo.sh run -p gvterm    # abre la ventana
bash installer/cargo.sh test -q --workspace
```

Está en `app/` (paquete `gvterm`, binario `galivelop-terminal`; [ADR 0006](../docs/adr/0006-instalador-con-freya.md)).
No hace falta Node ni npm: la interfaz y el núcleo son Rust. Los paquetes (AppImage, deb y NSIS) los genera
`.github/workflows/paquetes.yml` con cargo-packager (`[package.metadata.packager]` en `app/Cargo.toml`).
