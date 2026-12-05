# Instalador

El Instalador: la aplicación de escritorio (Tauri v2, Linux y Windows) que instala y actualiza el Mod y
aplica un Tema de terminal en los Emuladores de terminal que marque la persona (T6 y T7 de
[`docs/roadmap.md`](../docs/roadmap.md)).

## Compilar y probar

```
bash installer/cargo.sh test
```

`installer/cargo.sh` corre `cargo` sobre este workspace: directamente si la máquina tiene compilador de C y `cargo`
(el CI) y, si no, dentro del contenedor distrobox `gvterm-dev`. Cualquier argumento pasa a `cargo` (`fmt --all --check`,
`clippy --workspace --all-targets -- -D warnings`). El núcleo, sin interfaz ni Tauri, está en `nucleo/`. En cada pull
request, y en cada push fuera de `main` que toque `installer/`, `.github/workflows/windows.yml` corre además `clippy` y los tests del workspace en Windows.

## Interfaz en Freya (en construcción, T25)

```
bash installer/cargo.sh run -p gvterm    # abre la ventana
```

Está en `app/` (paquete `gvterm`, binario `galivelop-terminal`); por ahora la ventana está vacía. Sustituirá a la de
Tauri ([ADR 0006](../docs/adr/0006-instalador-con-freya.md)).

## Interfaz (Tauri v2, React y Vite)

```
bash installer/npm.sh test           # vitest
bash installer/npm.sh run build      # tsc y vite build (deja installer/dist, que Tauri incrusta al compilar)
bash installer/npm.sh run tauri dev  # abre la ventana con recarga en caliente
```

`installer/npm.sh` corre `npm` en esta carpeta: directamente si la máquina tiene `node` y `npm` (el CI) y, si no,
dentro del contenedor `gvterm-dev`. Antes corre `npm ci` si falta `node_modules` o cambió `package-lock.json`. La parte
de Rust de la ventana está en `src-tauri/` (crate `gvterm-tauri`, binario `gvterm`); necesita `installer/dist`, así que el build de la interfaz
va antes de `cargo`.
