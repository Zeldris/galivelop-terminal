# Installer / Instalador

[English](#english) · [Español](#español)

## English

The Installer: the desktop application (Rust and Freya, Linux and Windows) that installs and updates the Mod and applies
a terminal theme to the terminal emulators the user ticks (T6 and T7 in [`docs/roadmap.md`](../docs/roadmap.md), in
Spanish).

### Build and test

```
bash installer/cargo.sh test
```

`installer/cargo.sh` runs `cargo` on this workspace: directly if the machine has a C compiler and `cargo` (CI) and,
otherwise, inside the `gvterm-dev` distrobox container. Any argument is passed to `cargo` (`fmt --all --check`,
`clippy --workspace --all-targets -- -D warnings`). The core, with no interface, is in `nucleo/`. On every pull request,
and on every push outside `main` that touches `installer/`, `.github/workflows/windows.yml` also runs `clippy` and the
workspace tests on Windows.

### Interface (Freya)

```
bash installer/cargo.sh run -p gvterm    # opens the window
bash installer/cargo.sh test -q --workspace
```

It is in `app/` (package `gvterm`, binary `galivelop-terminal`; [ADR 0006](../docs/adr/0006-instalador-con-freya.md)).
No Node or npm is needed: interface and core are Rust. The packages (AppImage, deb and NSIS) are built by
`.github/workflows/paquetes.yml` with cargo-packager (`[package.metadata.packager]` in `app/Cargo.toml`).

The AppImage lives in `~/Desktop/galivelop-apps/` (create the folder if it is missing), like every Galivelop app. It is a
convention followed by hand, the Installer does not enforce it: point the menu entry there and replace that file on each
update, with no copies elsewhere. It carries the app's icon (the GVT monogram,
`app/iconos/`) on the file, the menu entry and the window.

### Free up disk space

The Installer's test binaries weigh hundreds of MB each and `installer/target` grows to tens of GB. `scripts/limpiar.py`
empties `installer/target` if it exceeds 4 GB (unless `cargo` is using it), and deletes `/tmp/gw-*` older than a day,
orphaned worktrees of the repo and Claude scratchpads older than 7 days:

```
python3 scripts/limpiar.py --simular     # says what it would delete, deletes nothing
python3 scripts/limpiar.py               # cleans
python3 scripts/limpiar.py instalar      # runs it daily with a systemd --user timer
python3 scripts/limpiar.py desinstalar   # removes the timer
```

`instalar` writes `gvterm-limpiar.service` and `gvterm-limpiar.timer` into `~/.config/systemd/user` (or
`$XDG_CONFIG_HOME/systemd/user`); `systemctl --user list-timers` shows it. Without `systemd`, it says so and exits
with 1.

## Español

El Instalador: la aplicación de escritorio (Rust y Freya, Linux y Windows) que instala y actualiza el Mod y
aplica un Tema de terminal en los Emuladores de terminal que marque la persona (T6 y T7 de
[`docs/roadmap.md`](../docs/roadmap.md)).

### Compilar y probar

```
bash installer/cargo.sh test
```

`installer/cargo.sh` corre `cargo` sobre este workspace: directamente si la máquina tiene compilador de C y `cargo`
(el CI) y, si no, dentro del contenedor distrobox `gvterm-dev`. Cualquier argumento pasa a `cargo` (`fmt --all --check`,
`clippy --workspace --all-targets -- -D warnings`). El núcleo, sin interfaz, está en `nucleo/`. En cada pull
request, y en cada push fuera de `main` que toque `installer/`, `.github/workflows/windows.yml` corre además `clippy` y los tests del workspace en Windows.

### Interfaz (Freya)

```
bash installer/cargo.sh run -p gvterm    # abre la ventana
bash installer/cargo.sh test -q --workspace
```

Está en `app/` (paquete `gvterm`, binario `galivelop-terminal`; [ADR 0006](../docs/adr/0006-instalador-con-freya.md)).
No hace falta Node ni npm: la interfaz y el núcleo son Rust. Los paquetes (AppImage, deb y NSIS) los genera
`.github/workflows/paquetes.yml` con cargo-packager (`[package.metadata.packager]` en `app/Cargo.toml`).

El AppImage vive en `~/Desktop/galivelop-apps/` (se crea la carpeta si no existe), como todas las apps Galivelop. Es una
convención que se sigue a mano, el Instalador no la aplica: la entrada de menú se apunta ahí y en cada actualización se
reemplaza ese archivo, sin copias en otros sitios. Lleva el icono de la app (el
monograma GVT, `app/iconos/`) en el archivo, en el menú y en la ventana.

### Limpiar el disco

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
