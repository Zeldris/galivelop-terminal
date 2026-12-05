# El Instalador es una aplicación de escritorio en Freya

Sustituye al [ADR 0003](0003-instalador-con-tauri.md). Lo decide la persona el 2026-12-05 (Q-131), antes de publicar la
`1.0.0`: el Instalador se rehace en Rust con Freya `=0.5.4`, como `galivelop-ade`, y Tauri v2, React y Node salen del
repositorio. El núcleo sin interfaz (`installer/nucleo`) se queda; la interfaz, sus tests y el empaquetado se rehacen
(T25). La `1.0.0` sale ya con el Instalador en Freya.

Lo que no cambia del ADR 0003: es una aplicación de escritorio para Linux y Windows (macOS después), con las
tipografías de la marca Galivelop; el Mod lo instala y actualiza `claude plugin` desde el marketplace de GitHub, y la
actualización del propio Instalador queda para más adelante.

## Por qué

- Una sola pila en la familia Galivelop: Rust y Freya, como `galivelop-ade`; sin Node, npm, WebView ni la mitad del
  código en TypeScript.
- Más ligera: en las medidas de `galivelop-ade` sobre el Steam Deck (su ADR 0006), Freya 0.5.4 ocupa unos 60 MB en
  reposo frente a unos 306 MB de Tauri 2.

## Consecuencias

- **GPU:** Freya pinta con Skia sobre la GPU y no trae renderizado por software. En una máquina sin GPU utilizable el
  Instalador no abre; lo dice con un mensaje claro (en la terminal y, en Windows, en un cuadro nativo) y el README lo
  avisa (Q-134). Un renderizado por software queda como idea.
- **Empaquetado:** lo que daba Tauri lo da cargo-packager, con los mismos paquetes y nombres fijos: AppImage y `.deb`
  (el AppImage sigue pidiendo `libfuse2`) y el instalador NSIS de Windows (Q-132).
- **Tipografías:** van dentro del binario (OFL), porque `galivelop-ade` las pide por nombre y aquí tienen que verse
  igual en cualquier máquina (Q-133).
- **Versión de Freya** fijada exacta, la misma que `galivelop-ade`; cada actualización es una tarea, con la API en
  cambio hacia la 0.6.
- **Pruebas:** la de T13 del Instalador de Tauri en SteamOS no vale para el de Freya; se repite en Linux y Windows.
- La versión de la aplicación vive solo en `installer/Cargo.toml` (ya no en `tauri.conf.json` ni `package.json`).

## Opciones descartadas

- Publicar la `1.0.0` con Tauri y rehacerlo en la `1.1` (Q-131 a): la persona prefiere no publicar una versión con una
  pila que va a salir.
- iced: lo descartó `galivelop-ade` con medidas (más memoria y menos piezas hechas que Freya); no hay motivo aquí para
  separarse de la familia.
