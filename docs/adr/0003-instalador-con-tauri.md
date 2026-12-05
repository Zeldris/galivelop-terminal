# El Instalador es una aplicación de escritorio Tauri v2

**Sustituido** por el [ADR 0006](0006-instalador-con-freya.md) (2026-12-05, Q-131): el Instalador pasa a Freya.

El Instalador es una aplicación de escritorio con Tauri v2 (núcleo en Rust, interfaz en React), para Linux y Windows en
la v1 y macOS después, como Instalador-WMF-Tarkor. Se reaprovecha ese trabajo, y solo una aplicación de escritorio
puede usar las tipografías de la marca Galivelop. El Mod lo instala y actualiza la CLI de Claude Code
(`claude plugin install/update`) desde el marketplace de GitHub; el Instalador lanza la orden y muestra la versión
instalada frente a la publicada, y su propia actualización queda para más adelante.

## Opciones descartadas

- Un asistente de texto en la propia terminal: más ligero, pero sin tipografías de marca y sin reaprovechar Tarkor.
