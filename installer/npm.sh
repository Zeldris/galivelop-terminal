#!/usr/bin/env bash
# Corre `npm` en installer/. Con node y npm en la máquina, directamente; si no, dentro del contenedor distrobox
# `gvterm-dev` (comparte la carpeta personal). Antes instala las dependencias con `npm ci` si falta node_modules o
# cambió package-lock.json desde la última instalación. Uso: bash installer/npm.sh test
set -euo pipefail

dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$dir"

# Se ejecuta con node y npm ya disponibles (en la máquina o dentro del contenedor): instala si hace falta y corre npm.
ejecutar() {
  if [ ! -f node_modules/.package-lock.json ] || [ package-lock.json -nt node_modules/.gvterm-instalado ] \
    || [ ! -f node_modules/.gvterm-instalado ]; then
    echo "npm.sh: instalando dependencias (npm ci)." >&2
    npm ci --no-audit --no-fund >&2
    touch node_modules/.gvterm-instalado
  fi
  exec npm "$@"
}

if [ "${1:-}" = "--interno" ]; then
  shift
  ejecutar "$@"
fi

if command -v node >/dev/null 2>&1 && command -v npm >/dev/null 2>&1; then
  ejecutar "$@"
elif command -v distrobox >/dev/null 2>&1; then
  # La salida se guarda antes de buscar: con `pipefail`, `grep -q` cerrando la tubería daría SIGPIPE (141) en falso.
  contenedores="$(distrobox list --no-color 2>/dev/null || true)"
  if ! grep -qE '(^|[| ])gvterm-dev( |$)' <<<"$contenedores"; then
    echo "npm.sh: no existe el contenedor distrobox gvterm-dev." >&2
    echo "Créalo como dice installer/cargo.sh y añade nodejs y npm (sudo pacman -S nodejs npm)." >&2
    exit 1
  fi
  exec distrobox enter gvterm-dev -- bash "$dir/npm.sh" --interno "$@"
else
  echo "npm.sh: falta node con npm, o distrobox con el contenedor gvterm-dev." >&2
  echo "Instala Node.js (https://nodejs.org), o crea el contenedor gvterm-dev con nodejs y npm." >&2
  exit 1
fi
