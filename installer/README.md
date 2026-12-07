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

## Limpiar el disco

Los binarios de test del Instalador pesan cientos de MB cada uno y `installer/target` crece hasta decenas de GB.
`scripts/limpiar.py` vacía `installer/target` si pasa de 4 GB (salvo que `cargo` lo esté usando), borra los
`/tmp/gw-*` de más de un día, los worktrees huérfanos del repo y los scratchpads de Claude de más de 7 días:

```
python3 scripts/limpiar.py --simular     # dice lo que borraría, sin borrar nada
python3 scripts/limpiar.py               # limpia
python3 scripts/limpiar.py instalar      # lo corre a diario con un temporizador de systemd --user
python3 scripts/limpiar.py desinstalar   # quita el temporizador
```

`instalar` escribe `gvterm-limpiar.service` y `gvterm-limpiar.timer` en `~/.config/systemd/user` (o
`$XDG_CONFIG_HOME/systemd/user`); `systemctl --user list-timers` lo muestra. Sin `systemd`, lo dice y sale en 1.
