# gw-orchestrate-dealer — notas del proyecto

- **Código con `cfg` de plataforma en `installer/`** (`#[cfg(unix)]`, `#[cfg(windows)]`): en local no hay target de
  Windows, así que clippy de Windows solo corre en `windows.yml`. El encargo pide al worker subir su rama `agent/` con
  `bash .claude/gw/scripts/push.sh <rama>`, y la sesión espera `python3 .claude/gw/scripts/ci-status.py --wait` en verde
  antes de fusionarla (retro de la 1.0.1, R2: imports usados solo en tests `#[cfg(unix)]` rompieron Windows tras subir
  la versión, `ef4fe47`).
- **Tras la revisión de un worker**, la sesión mira `git diff --stat` y el informe del revisor, no el diff entero (retro
  de la 1.0.1, O2).
