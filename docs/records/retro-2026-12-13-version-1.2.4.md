# Retro de la 1.2.4 (T78, leves de `installer/nucleo/src/ejecutor.rs`)

**Estado:** aceptada por la persona (P1 aplicada; P2 con las tres: T79 en la 1.2.5; P3 sin cambios).

## Qué pasó

- T78 la hizo la sesión principal (sonnet, 31 llamadas, 63k de contexto medio, 1,96 M de entrada; el revisor, 0,19 M).
  Sin compactaciones.
- La revisión de la fase 1 (`gw-reviewer`, sonnet) dio 2 medios y 2 leves. Se arreglaron los dos medios (esperar al
  hilo escritor con plazo; no tirar la salida de una orden que acabó con código 0) y el leve de documentación; el leve
  de tests quedó en pendientes. Un `Findings: 3` en `425550e`. CI en verde en `71f9970` y `425550e`.
- El `pre-push` rechazó el primer push por falta de la línea de T78 en `CHANGELOG.md`: se arregló con un segundo commit.
- Desviaciones del guarda de alcance: ninguna nueva.

## Propuestas

- **P1 (proyecto, ya aprobada en `gw-opt-tokens`):** lectura de archivos grandes con `grep -n` y una sola lectura con
  `offset`/`limit`. Aplicada en `.claude/gw/gw-opt-tokens.md`.
- **P2 (proyecto, barrido):** T79 para la 1.2.5, sobre `installer/nucleo/src/plugin.rs`, el script con más leves
  abiertos que la 1.2.4 no toca (3): la clave de dedupe de `mirar_a_tiempo` (T56), `nombra` que solo quita el primer
  «PATH: » (T56) y `mod_instalado` que no mira `enabled` (T36). Se apuntó como observación; la persona elige cuáles
  entran.
- **P3 (proyecto, comprobación):** el aviso del `commit-msg` por el `CHANGELOG.md` llegó solo en el `pre-push`. Un
  recordatorio en la fila del roadmap no ayuda; no se propone nada: `check_changelog.py` ya lo atrapa antes de `main`.

## For Galivelop-workflow

- Nada nuevo.
