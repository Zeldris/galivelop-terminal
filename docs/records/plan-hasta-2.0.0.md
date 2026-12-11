# Plan de versiones hasta la 2.0.0 (borrador)

**Estado:** propuesta, 2026-12-11; pendiente de que la persona lo apruebe (Q-182 a Q-186). Al aprobarlo, cada versión
pasa a `docs/roadmap.md` con sus `T<n>` y este archivo se borra.

Cada versión `1.x.0` es un evolutivo; los arreglos de sus pruebas salen como `1.x.1`, `1.x.2`… Lo que dependa de
Windows o macOS no se da por probado con tests: queda pendiente para la persona.

## Punto de partida (2026-12-11)

- **Mod:** la Línea de estado y el Panel muestran sesión, rama, tarea, CI, contexto, coste, límites, temperaturas de CPU y
  GPU, subagentes, trabajo en segundo plano, modelos locales (solo el nombre) y las filas de `grun status --json`.
- **No mide:** RAM, disco, batería, red, uso de GPU o VRAM, ni la memoria o la CPU de ningún proceso (G1, G8).
- **Instalador:** no lee datos de la máquina.
- **Otros repos con datos legibles:** `grun status --json` y sus esquemas de cola, espera y recursos
  (galivelop-runtime); `gvsd inbox --json` (galivelop-shared-dealer); los registros de vigilancia de galivelop-watch
  (temperaturas y memoria de las ejecuciones largas); `ci-status.py --json` y el ledger de métricas (Galivelop-workflow).
  Galivelop-ade quiere la paleta ANSI como archivo compartido (su T10).

## Versiones

### 1.2.0 · Vistas del Panel y barrido

- **T57 (diseño):** cómo caben los datos nuevos: el Panel actual o varias vistas (Sesión, Máquina, Procesos, Ecosistema).
  Cierra la pregunta abierta de T28; el resto del plan depende de ella.
- T27 y T56: los barridos ya previstos.
- Lo de T28 que ya se tiene a mano: adelantado o atrasado respecto a `origin` (G4), PR y CI con su commit (G5), ritmo de
  los límites (G6), tokens hasta compactar (G7), pregunta más antigua (G10) y más datos en `/gvterm` (G13).

### 1.3.0 · La máquina

- RAM y swap, disco libre de `/home` y `/tmp` (con aviso al bajar de un umbral: la cuota de `/tmp` tiró el `pre-push`
  cuatro veces), batería y carga, red (G8).
- Uso de GPU y VRAM además de las temperaturas (en la Deck, `gpu_busy_percent` y `mem_info_vram_*` de `amdgpu`).
- Modelos locales con su memoria (RAM y VRAM de `/api/ps`), desde cuándo están cargados y cuándo se descargan (G1); si
  cuentan como Agentes (G2); modelos y segundo plano en la Línea de estado (G3).

### 1.4.0 · Procesos en segundo plano

- **Árbol de procesos de la sesión:** RAM (RSS), CPU y tiempo de cada proceso que cuelga de Claude Code (tareas en
  segundo plano, el `cargo` del check, servidores), más los servicios conocidos aunque no cuelguen de la sesión: Ollama,
  `llama-server`, el worker de `grun`, `gimg`, `gvoice`.
- Pico de memoria y duración de cada tarea en segundo plano al terminar.
- El check en curso: qué paso corre, cuánto lleva y cuánto ocupa su carpeta.
- Solo se muestra; parar un proceso desde el Panel queda fuera (Q-183).

### 1.5.0 · Ecosistema Galivelop

- Buzón de `gvsd`: Peticiones y Avisos pendientes del repo de la sesión.
- Cola, esperas y recursos de `grun` (esquemas `grun.queue.0`, `grun.wait.0`, `grun.resources.0`).
- Servicios `gimg` y `gvoice`: si corren y qué tienen cargado. Si no dan una salida `--json`, se pide con `gvsd send`.
- Registros de galivelop-watch: temperaturas y memoria de las ejecuciones largas (un fine-tune de galivelop-forge dura
  unos 110 min en la Deck).
- Tareas programadas con su próxima ejecución (G9).

### 1.6.0 · Historial, avisos y medidas para el flujo

- Muestras de máquina y procesos en un JSONL por sesión, con tope de tamaño y nunca subido; gráficas pequeñas en el
  Panel.
- Avisos: RAM o disco bajos, temperatura alta, batería baja, contexto cerca del tope.
- **Para Galivelop-workflow:** un resumen por sesión (pico de RAM, temperatura máxima, duración del check) que
  `metrics.py` y `/gw-opt-ai` puedan leer junto al gasto de tokens, por una Petición a ese repo. En el Panel, el gasto
  del día frente a la media (hoy solo lo dice el inicio de sesión).

### 1.7.0 · Instalador

- Si el Mod instalado es el de la sesión o un `--plugin-dir` (G11), y los Temas aplicados por emulador (G12).
- La paleta ANSI como archivo de datos compartido, para galivelop-ade (su T10).
- Que el Instalador se actualice a sí mismo (hoy en Ideas).

### 2.0.0 · GVTerm como fuente de datos

- `gvterm status --json` con un esquema versionado (`gvterm.status/1`): sesión, máquina y procesos, para que lo lean
  galivelop-ade, galivelop-watch o el evaluador. Es un contrato público: por eso sube el número mayor.
- Windows a la par en las medidas de máquina y procesos.
- macOS en el Instalador y los Temas, solo si hay un Mac donde probarlo (Q-185).

## Para Galivelop-workflow, fuera de este repo

Van con `gvsd send` cuando toque, no se hacen desde aquí:

- El `pre-push` deja en `/tmp` decenas de carpetas `gw-pre-push-wt-*` vacías y archivos `gw-pre-push-check.*`.
- La caché de `check.sh` no se reutiliza porque el ledger de métricas cambia durante el propio check (ya en
  `pending.md`).
