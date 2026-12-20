# gw-orchestrate-dealer — notas del proyecto

- **Código con `cfg` de plataforma en `installer/`** (`#[cfg(unix)]`, `#[cfg(windows)]`): en local no hay target de
  Windows, así que clippy de Windows solo corre en `windows.yml`. El encargo pide al worker subir su rama `agent/` con
  `bash .claude/gw/scripts/push.sh <rama>`, y la sesión espera `python3 .claude/gw/scripts/ci-status.py --wait` en verde
  antes de fusionarla (retro de la 1.0.1, R2: imports usados solo en tests `#[cfg(unix)]` rompieron Windows tras subir
  la versión, `ef4fe47`).
- **Tras la revisión de un worker**, la sesión mira `git diff --stat` y el informe del revisor, no el diff entero (retro
  de la 1.0.1, O2).
- **Antes de lanzar una revisión en segundo plano**, la bitácora dice «revisión en marcha» y de qué rango; la sesión que
  lo lea tras un `/clear` espera su aviso y solo la relanza si no llega (retro de la 1.0.9, P1: T49 se revisó dos veces,
  ~1,7 M en Opus).
- **Modelo del revisor: Sonnet**, también para un script que llama un gancho; Opus solo si el diff toca `.githooks/`,
  `.claude/gw/scripts/` o algo de seguridad (retro de la 1.0.9, P3). La regla de Opus de `AGENTS.md` para «ganchos,
  guardas, seguridad» es de los **arreglos**.
- **Una revisión, un subagente:** el encargo al `gw-reviewer` dice «revisa tú el diff en este contexto, sin invocar la
  skill `code-review`» (retro de la 1.0.10, P1: la skill abre otro subagente; 1,14 M en la sesión de T51).
- **Un encargo que cambia un comportamiento** incluye en sus archivos los tests que lo nombran (`grep` de la función o
  del mensaje en `tests/`) (retro de la 1.0.11, P1: dos pruebas fuera del encargo pararon T52 en `WIP:`).
- **El encargo da rutas y nombres de función** (`grep -n`); el código lo lee el worker, no la sesión principal (retro de
  la 1.0.11, P2: 6,6k leídos, 166k arrastrados).
- **Con el contrato en la ficha, subido, pide `/clear` antes de repartir** (retro de la 1.1.0, P1: T44 partió de 86k y
  llegó a 154k, a 6k del corte).
- **El encargo de un worker que cierra una tarea pide su línea en `CHANGELOG.md`** bajo `## X.Y.Z`: el `pre-push` la
  exige (retro de la 1.2.2, P1: el worker de T76 rehízo su commit con `--amend` por ella).
- **Un test que lanza un proceso** (`sh`, un binario real) va en `scripts/`, porque los del mod no pueden lanzarlo: el
  encargo incluye esa ruta (retro de la 1.3.1, P1).
- **Un encargo que pinta en pantalla** pide un test con poco ancho y sin filas, y dice que las pruebas manuales quedan
  `[-]` hasta que la persona las vea (retro de la 1.3.0, P2: `1c09df7`, `7cf633f`, `a37deb1`).
- **Un encargo sobre `mod/hooks/register.tsx`** pide un `grep -n` de los símbolos y una sola lectura con todos los
  rangos (retro de la 1.4.0, P3: el worker del trozo C de T61 lo leyó 15 veces, 340k arrastrados).
- **El arreglo que sugiere un apunte de `pending.md` es una hipótesis:** la ficha nombra el fallo, y el encargo pide las formas
  reales de entrada y un test con cada una antes de estrechar un filtro (retro de la 1.4.1, P1: `dockerexecmictrsh` dejaba de
  reconocerse).
- **Si el worker cambia la expectativa de un test existente para que muestre menos en pantalla**, para y lo devuelve como
  pregunta (retro de la 1.5.0, P1: `panel.test.ts` se reescribió para aceptar que el mini perdiera trozos a 80 columnas).
