#!/usr/bin/env bash
# Arranca el Instalador en modo desarrollo (`tauri dev`): abre la ventana y recarga la pantalla al guardar un cambio
# del frontend; un cambio en Rust lo recompila y reabre. Con cargo, compilador de C y npm en la máquina, directamente;
# si no, dentro del contenedor distrobox `gvterm-dev` (comparte la carpeta personal y la pantalla). Ctrl+C lo cierra.
# Ojo: es la aplicación de verdad. Instalar, Actualizar, Aplicar y Quitar cambian el Mod y las configuraciones de los
# Emuladores de terminal de esta cuenta. Uso: bash installer/dev.sh
set -euo pipefail

dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$dir"

# WebKitGTK deja la ventana en blanco con algunos controladores y dentro de contenedores si usa DMA-BUF.
export WEBKIT_DISABLE_DMABUF_RENDERER="${WEBKIT_DISABLE_DMABUF_RENDERER:-1}"

if [ "${1:-}" = "--interno" ]; then
  shift
  # shellcheck disable=SC1091
  [ -f "$HOME/.cargo/env" ] && . "$HOME/.cargo/env"
  exec bash "$dir/npm.sh" --interno run tauri dev -- "$@"
fi

# shellcheck disable=SC1091
[ -f "$HOME/.cargo/env" ] && . "$HOME/.cargo/env"

if command -v cc >/dev/null 2>&1 && command -v cargo >/dev/null 2>&1 \
  && command -v node >/dev/null 2>&1 && command -v npm >/dev/null 2>&1; then
  exec bash "$dir/npm.sh" run tauri dev -- "$@"
elif command -v distrobox >/dev/null 2>&1; then
  # La salida se guarda antes de buscar: con `pipefail`, `grep -q` cerrando la tubería daría SIGPIPE (141) en falso.
  contenedores="$(distrobox list --no-color 2>/dev/null || true)"
  if ! grep -qE '(^|[| ])gvterm-dev( |$)' <<<"$contenedores"; then
    echo "dev.sh: no existe el contenedor distrobox gvterm-dev; créalo como dicen installer/cargo.sh y installer/npm.sh." >&2
    exit 1
  fi
  exec distrobox enter gvterm-dev -- bash "$dir/dev.sh" --interno "$@"
else
  echo "dev.sh: faltan cargo, un compilador de C, node y npm, o distrobox con el contenedor gvterm-dev." >&2
  exit 1
fi
