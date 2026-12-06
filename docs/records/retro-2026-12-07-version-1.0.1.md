# Retro de la 1.0.1 (T29, T30, T31)

**Estado:** aprobada entera por la persona (2026-12-07). Aplicadas en el proyecto O2 (`.claude/gw/gw-opt-tokens.md`), R2 (`.claude/gw/gw-orchestrate-dealer.md`) y R3 (T32 en la 1.0.2 de `docs/roadmap.md`; leve de `anchoTexto` quitado). O1, O3 y R1 van al flujo en «For Galivelop-workflow».

## Medida (gw-opt-tokens, desde a02af6e)

- Principal: 93 llamadas, contexto medio 114k, techo 152k (compactación a 160k), 10,6 M de entrada; arranque fijo ~27,7k
  por llamada (24 %).
- Subagentes: 6, 132 llamadas, 7,3 M. El mayor, el worker de T29: 51 llamadas, 3,75 M.
- Revisiones: T29 y T30 con hallazgos arreglados (`Findings: 5` en T30); T31 sin hallazgos; el resto desde `88dc7f8`,
  revisado en la sesión, sin hallazgos.

## Propuestas

### Ahorro de tokens

- **O1. `/clear` entre fusiones de tareas ya repartidas** (general → workflow, `gw-orchestrate-dealer`). La principal
  encadenó T30, T31, T29, versión y subida en un tramo de 93 llamadas a 114k de media. Con la bitácora al día tras cada
  fusión y sin subagentes corriendo, un `/clear` bajaría la segunda mitad (~45 llamadas) de ~130k a ~60k: ~3 M menos.
  Riesgo: perder el aviso de un subagente en curso; contrapeso: solo sin subagentes vivos, y la bitácora lista las
  ramas por fusionar.
- **O2. La principal no relee el diff que ya revisó `gw-reviewer`** (proyecto, nota en `.claude/gw/gw-opt-tokens.md`).
  Leer 150-160 líneas de `register.tsx` y `ejecutor.rs` arrastró ~165k. Basta `git diff --stat` y el informe del
  revisor. Riesgo: bajo; la revisión ya cubre el diff.
- **O3. `roadmap.md` por `roadmap.py`** (general → workflow, aviso del gancho de lectura). Se leyó 3 veces con
  `sed`/`grep` (~117k arrastrados) pese a la nota existente; `wholeReadDenyPaths` no ve lecturas parciales por Bash.
  Riesgo: ninguno.

### Entorno

- **R1. `pre-push` sin espacio en la Deck y caché de `check.sh` que no sirve** (general → workflow). El worktree del
  `pre-push` va a `/tmp` (tmpfs de 7,3 GB) y compila el Instalador desde cero hasta llenarlo; además
  `docs/metrics/ledger.jsonl` cambia durante el propio check y el verde no se reutiliza. Hubo que subir con
  `CARGO_TARGET_DIR=<repo>/installer/target` y repetir el push. Propuesta al flujo: carpeta del worktree configurable
  (o reutilizar el `target` del repo) y dejar el ledger fuera de la huella del árbol.
- **R2. clippy de Windows solo en el CI, tras subir la versión** (proyecto). Imports usados solo en tests
  `#[cfg(unix)]` rompieron `windows.yml` (`ef4fe47`): un commit y una subida más. En local no hay `rustup` ni target de
  Windows. Propuesta: en `.claude/gw/gw-orchestrate-dealer.md`, el encargo de un worker que toque código con `cfg` de
  plataforma en `installer/` sube su rama `agent/` y la sesión espera `windows.yml` en verde (`ci-status.py`) antes de
  fusionarla. Riesgo: espera de unos minutos por tarea.
- **R3. Barrido T32 de `mod/hooks/register.tsx`** (proyecto, 1.0.2). Es el script con más leves abiertos: líneas 38,
  51, 54, 75, 76, 79, 80, 91 y 141 de `docs/records/pending.md` (sensores dobles, paletas copiadas de `marca.md`, forma
  del id de tarea duplicada, último commit con varios ids, `/gvterm mini` y el Panel (dos), texto de `panelSinLleno`,
  compactaciones tras `/clear`, `trocear` con heredoc, ancho de la Línea de estado por debajo de 40 columnas). La 66
  (`anchoTexto` y emojis) ya la resolvió H11 en T30: se quita.

## For Galivelop-workflow

- O1: en `gw-orchestrate-dealer`, pedir `/clear` tras cada fusión cuando el contexto pase ~100k y no haya subagentes
  vivos.
- O3: que el gancho de lectura avise también de `sed`/`grep`/`cut` sobre los archivos de `roadmapFiles`.
- R1: worktree del `pre-push` en una carpeta configurable (o `CARGO_TARGET_DIR` reutilizado) y `ledger.jsonl` fuera de
  la huella que usa la caché de `check.sh`.
