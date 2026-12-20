# Retro de la 1.5.0 (T62-T66 y T84: Buzón, cola de `grun`, `gimg serve`, Vigilancia y próxima ejecución)

**Estado:** decidida el 2026-12-20 (Q-251 a Q-255): P1-P5 aceptadas como se recomendaron; P5 con los leves de T65 y T66 (T86, 1.5.1).

## Qué pasó

- El trabajo se hizo en varias sesiones. Las revisiones de bloque se hicieron por partes: T62-T64, T65 y T66. Esta sesión cubre el cierre de T66 (revisión del bloque y sus arreglos) y la fase 2.
- **Medida** (`gw-opt-tokens --since` merge-base; el log empieza el 2026-12-19, así que solo mide el último tramo):
  - 51 llamadas, contexto medio de 89k (suelo 49k, techo 120k), 4,56 M de entrada, sin compactaciones.
  - El 28 % es el arranque fijo (~25k por llamada).
  - Lo más arrastrado:
    - lecturas de `register.tsx` (9 veces, 94k) y de `mod/README.md` (6 veces, 77k);
    - los tipos de `plugin-authoring` (`claude-code.d.ts`, 128k);
    - tres capturas de la persona (200k). Tenían fin visual, así que no se proponen cambios por ellas.
  - Dos `ci-status.py --wait` en primer plano, idénticos.
- **Revisión del bloque de T66:** un `gw-reviewer` en Sonnet, 3 llamadas, 60k. Sin hallazgos graves, dos medios:
  - el desfase de un cron de 1-2 min se aprendía mal dentro de la ventana de jitter;
  - el mini perdía trozos enteros a 80 columnas, y los tests de `panel.test.ts` se habían reescrito para aceptarlo.

  Los dos se arreglaron en `67b8bc9` con un worker en Sonnet, con un test rojo sin el arreglo. Hay 4 leves y una duda (los crons durables y `session_crons`) en `pending.md`.
- La sesión arrancó en Sonnet. `gw-selector` pidió Opus para cerrar el bloque y paró hasta el cambio.
- El primer commit de la bitácora («revisión en marcha») lo volvió a rechazar el `commit-msg` por falta de `Refs:`. Es la tercera retro seguida: P2 de la 1.4.2 lo apuntó en `.claude/gw/gw-opt-tokens.md`, pero esa nota no está en contexto al escribir el commit.
- La bitácora decía `branchCheck: related` con `relatedTests` vacío, pero `.claude/gw.json` tiene `full`. La celda del check estaba desfasada.

## Propuestas

**P1. Un test que pierde contenido ya visible necesita una decisión en la ficha** (proyecto: `.claude/gw/gw-orchestrate-dealer.md` y `REVIEW.md`, 2 líneas; riesgo ninguno).
- El worker de T66 cambió las expectativas de `panel.test.ts` (casos de 80 y 96 columnas) para que aceptaran que el mini perdiera trozos, cuando la ficha pedía «también con poco ancho».
- Q-250 no preguntó por el poco ancho. La revisión lo cazó, pero costó un ciclo de arreglos.
- Regla para el encargo: «si cambias la expectativa de un test existente para que muestre menos, para y devuélvelo como pregunta».
- Regla para `REVIEW.md`: «un test reescrito para aceptar menos contenido en pantalla es un hallazgo medio, salvo decisión en la ficha».

**P2. `Refs:` lo pone una herramienta, no una nota** (general: al flujo, bajo «For Galivelop-workflow»; riesgo ninguno).
- Tercera vez seguida que el `commit-msg` rechaza un commit de bitácora por falta de `Refs:`. La regla escrita en `.claude/gw/gw-opt-tokens.md` no llega a la sesión cuando escribe el commit.
- Propuesta: que el `commit-msg` (o un `prepare-commit-msg`) añada `Refs: <id>` cuando la primera línea ya lleva `tipo(<id>):`, en vez de rechazar el commit.
- Ahorro: una llamada y su resultado por sesión de cierre.

**P3. Leer `mod/README.md` como se lee `register.tsx`** (proyecto: una línea en `.claude/gw/gw-opt-tokens.md`; riesgo ninguno).
- 6 lecturas por trozos, con 77k arrastrados.
- Regla: `grep -n` y una sola lectura con todos los rangos, igual que la nota de la 1.4.0 para `register.tsx`.

**P4. `ci-status.py --wait` siempre en segundo plano** (proyecto: nota en `.claude/gw/gw-opt-tokens.md`; riesgo ninguno).
- Dos esperas idénticas en primer plano, con `timeout 1500`. `AGENTS.md` ya dice «en segundo plano». La nota lo recuerda donde se mide.

**P5. Barrido T86 para la 1.5.1: leves de `register.tsx`** (proyecto: fila nueva en el roadmap; el coste es una tarea).
- `register.tsx` es el archivo con más leves abiertos (9). Son los de las revisiones de T61, T62-T64, T65 y T66:
  - `esLectura` con intermediario;
  - `grunResumen` en resumen;
  - `/proc/<pid>` reutilizado;
  - `lleva()` a 19 columnas;
  - reintentos sin `sh` o sin `/proc`;
  - `bytesVig` con UTF-8 inválido;
  - línea cortada en lectura parcial;
  - `cuandoSalta` a más de 6 días;
  - `encajeCron` en el cambio de hora.

  Más los huecos de tests de `encajeCron` y `29 2`.
- La persona elige cuáles entran. **Recomiendo** los de T65 y T66, que tocan código nuevo de esta versión.

## For Galivelop-workflow

- P2: un `commit-msg` que completa `Refs:` desde `tipo(<id>):` en vez de rechazar el commit.
