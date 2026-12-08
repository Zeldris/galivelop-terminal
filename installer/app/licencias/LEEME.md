# Licencias de terceros del Instalador

Van dentro de los tres paquetes (AppImage, deb y NSIS) con `resources` de `[package.metadata.packager]` en
`installer/app/Cargo.toml` (T43, Q-167).

| Archivo | Qué cubre | Origen |
|---|---|---|
| `LICENSE.txt` (solo en el paquete) | La licencia propia (MIT) | `LICENSE` de la raíz del repo, mapeada en `resources` a `licencias/LICENSE.txt` |
| `Terceros-crates.txt` (solo en el paquete) | Las crates normales de `gvterm` en Linux y Windows | Generado al empaquetar por `paquetes.yml` (en local, `python3 scripts/licencias_terceros.py`) con cargo-about 0.9.3 (comprobada el 2026-12-08; configuración en `installer/about.toml` y `installer/about.hbs`). No se guarda en el repo: sus avisos de copyright traen correos de terceros, que el private-check del `pre-push` rechaza, y generado en cada paquete nunca se desfasa (Q-168) |
| `BigShouldersDisplay-OFL.txt`, `JetBrainsMono-OFL.txt`, `Literata-OFL.txt` (solo en el paquete) | Las tres fuentes incrustadas (OFL 1.1) | `../fuentes/*-OFL.txt` (origen en `../fuentes/LEEME.md`), mapeadas en `resources` a `licencias/` |
| `Skia-LICENSE.txt` | Skia nativo, que trae `freya-skia-bindings` 0.104.0 (Skia m153) y no cubre la licencia de la crate | `LICENSE` de la rama `chrome/m153` de google/skia (commit `37140e1a6a25590812b0103231294f07c2c35977`), descargado el 2026-12-08 de `https://raw.githubusercontent.com/google/skia/chrome/m153/LICENSE` |

Los componentes de `third_party` de Skia quedan como pendiente (`docs/records/pending.md`).
