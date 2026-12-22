# Retro de la 1.6.0 (T67, T68, T69, T87, T88 y T89)

**Estado:** decidida el 2026-12-22 (Q-300 a Q-303): P1-P5 aprobadas. P1, P2 y P5 aplicadas; P3 y P4 como T91 en la 1.7.

## Qué pasó

- Cinco tareas hechas y vistas en la Deck (G14 a G18). T88 está implementada; G19 espera a tener `gvig` instalado y no frena
  la versión (la persona, 2026-12-22).
- **Revisión de cierre** (`d2ed9a4..76ba890`, `gw-reviewer` en Opus, 15 usos de herramientas): `SHIP`, sin hallazgos. Sus
  observaciones eran de documentación y están corregidas, salvo un índice sin usar, apuntado en `pending.md`.
- **Un fallo de privacidad pasó la revisión de su bloque:** las muestras de T67 (`2ca0b8e`, 2026-12-20) guardaban en disco la
  línea de órdenes de algunos procesos, con rutas y URLs. La revisión del trozo A dio 7 hallazgos y ninguno era ese. Se vio en
  los archivos de la Deck y se arregló en `d10f6aa` (2026-12-22). El formato no llegó a publicarse.
- **Tests del Mod que agotan sus 5 s con la máquina cargada:** el `pre-push` rechazó dos veces una subida de solo documentos en
  T68 (`bb0de95`), y otra de T87 se subió sin él (`5307306`). `bd570e4` arregló una de las pruebas.
- **El CHANGELOG decía «T67: in progress»** con T67 hecha, y `check_changelog.py` lo daba por bueno: solo busca el id.
- **Gasto** (`docs/metrics/ledger.jsonl`, rama `version/1.6.0`, entrada con caché): unos 85,9 M. Principal, 63,3 M (39,8 en
  Sonnet y 23,5 en Opus); `gw-worker`, 19,9 M; `gw-reviewer`, 2,7 M, sin contar la revisión de cierre.
- **Medida parcial** (`measure.py`, una sesión del 2026-12-21, 100 llamadas): contexto medio de 96k. Lo más arrastrado tras las
  salidas de Bash fueron 12 imágenes (19,2k tokens, 538k arrastrados).

## Propuestas

**P1. `check_changelog.py` rechaza una tarea hecha que siga «in progress»** (proyecto: el script y su test; riesgo ninguno).
En la sección de la versión, la entrada de una tarea marcada como hecha no puede decir `in progress` ni `en curso`.

**P2. Regla de revisión para lo que se guarda en disco** (proyecto: `REVIEW.md`, 2 líneas; riesgo ninguno).
«Un dato nuevo que se escribe fuera del repo lleva la lista de sus campos y un test con una entrada sucia (ruta, URL con clave,
línea de órdenes) que comprueba que no llega al archivo; sin él, es un hallazgo medio».

**P3. Margen para los tests del Mod que siguen con 5 s** (proyecto: `mod/hooks/*.test.ts`; entra en el barrido P4).
`timeoutMs: 30_000` en «T58: el disco de $HOME…» y en «palette change». Riesgo: un test colgado tarda más en fallar.

**P4. Barrido de los leves de `register.tsx`: T91 en la 1.7** (proyecto: `docs/roadmap.md` y ficha; riesgo ninguno). Es el
archivo con más leves abiertos:
- la fila de Red no cabe a 20 columnas (T67 B);
- el gasto de la sesión saliente puede faltar en «Hoy» hasta 60 s (T69 B);
- al aparecer la fila Hoy, el Panel recorta una línea unos 10 s (T69 B);
- `LEER_VIGILANCIA` puede salir como proceso de la Sesión (T87);
- el resumen de Ecosistema se corta a 56 columnas (T87);
- desde 96 columnas, una descripción puede cortarse con el día de la semana puesto (T87);
- `grun` lanzado por su orden instalada puede no reconocerse (T88);
- `nombreDe` deja la línea de órdenes en pantalla con los argumentos pegados (T60);
- el índice `i` sin usar en las gráficas (T67).

**P5. Capturas de pantalla: recortadas y una vez** (`gw-opt-tokens`; proyecto: una línea en `.claude/gw/gw-opt-tokens.md`).
Lo que se pueda comprobar con texto (existe el archivo, qué icono apunta el `.desktop`) no se mira en una imagen; si hace falta,
se recorta a la zona. Ahorro pequeño: hasta 0,5 M en una sesión como la medida. Riesgo: un recorte puede dejar fuera el fallo;
si hay duda, la captura entera. En la misma edición va la referencia medida de la 1.6.

## For Galivelop-workflow

- **Revisión** (plantilla de `REVIEW.md`): la regla de P2 vale para cualquier proyecto que guarde datos locales.
- **`gw-opt-tokens`** (`measure.py`): con la sesión actual por debajo de `measure.minCalls`, `--since <merge-base>` mide otra
  sesión y solo esa. Para el periodo entero de una rama larga hubo que sumar el ledger a mano; falta un informe por rama.
