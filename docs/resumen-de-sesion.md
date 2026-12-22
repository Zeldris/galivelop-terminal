# Resumen de sesión: formato

El Mod de GVTerm escribe un **Resumen de sesión** por cada Sesión de Claude Code: un JSON pequeño con los picos y mínimos
de la Máquina, el contexto y el gasto por día. Lo leen otras herramientas (`metrics.py` y `/gw-opt-ai` de
Galivelop-workflow) junto al gasto de tokens. Decidido en T69 (Q-281 a Q-293).

## Dónde y cuándo

- **Ruta:** `${XDG_STATE_HOME:-$HOME/.local/state}/gvterm/resumenes/<id>.json` (`XDG_STATE_HOME` solo si es absoluta).
  `<id>` es el nombre del transcript de la Sesión sin `.jsonl`: el mismo que el de las muestras de T67
  (`gvterm/muestras/<id>.jsonl`) y que el campo `session` del ledger de `metrics.py`. Sin transcript no se escribe nada.
- **Fuera del repo:** nunca se sube ni ensucia el árbol de trabajo.
- **Cuándo:** se reescribe entero en cada muestra de T67 (cada 30 s) y al cerrar la Sesión, de forma atómica (archivo
  temporal en la misma carpeta y `rename`): quien lo lea nunca ve uno a medias, y una Sesión que muere sin cerrar deja
  el de su última muestra.
- **Sesión reanudada** (`--resume`, recarga del Mod): mismo `<id>`, mismo archivo; al arrancar se lee y se siguen sus
  picos, mínimos y gasto.
- **Retención:** al arrancar, el Mod borra los de fecha de cambio de hace más de 365 días; nunca el de su propia Sesión.

## Campos (`v: 1`)

Lo que no se sepa (sin sensor, sin batería, sin GPU) **no se escribe**: ni `null` ni `0`. Quien lee no da por hecho
ningún campo salvo `v`, `id`, `inicio` y `fin`.

| Campo | Tipo | Qué es |
|---|---|---|
| `v` | entero | Versión del formato. Sube solo con un cambio incompatible (un campo que cambia de sentido o de unidad, o que desaparece); añadir un campo no la sube |
| `id` | texto | El `<id>` de la ruta |
| `maquina` | texto | Modelo de la máquina, de `/sys/class/dmi/id/product_name` sin espacios al final (en la Steam Deck, `Jupiter` o `Galileo`). Nunca hostname ni usuario |
| `inicio` | entero, ms de época | Primera muestra de la Sesión |
| `fin` | entero, ms de época | Última muestra o cierre |
| `muestras` | entero | Muestras de T67 que entraron en el resumen |
| `ram` | `{pico, total}` en bytes | RAM usada más alta y RAM total |
| `swap` | `{pico, total}` en bytes | Swap usada más alta y total |
| `vram` | `{pico, total}` en bytes | VRAM usada más alta y total |
| `temp.cpu`, `temp.gpu` | `{max, min85}` | `max`: °C más altos; `min85`: minutos con 85 °C o más (cada muestra a 85 °C o más suma 0,5) |
| `disco.home`, `disco.tmp` | `{minLibre}` en bytes | Lo menos que quedó libre |
| `bateria` | `{min}` en % | Carga más baja |
| `contexto` | `{pico}` en tokens | Contexto más alto |
| `compactaciones` | entero | Compactaciones de la Sesión |
| `gasto` | objeto `{"AAAA-MM-DD": usd}` | Gasto en dólares de cada día local en que hubo gasto; una Sesión que cruza la medianoche lo reparte |
| `costeVisto` | número, USD | Interno: el último coste acumulado que vio el Mod, para sumar el gasto por incrementos. No lo usan otras herramientas |

**Gasto por incrementos:** en cada muestra, el día local de esa muestra suma `coste − costeVisto` (el coste acumulado de
la Sesión que enseña la banda); si el coste baja, se toma como reinicio y se suma entero. En una rama abierta en el
mismo proceso (`/branch`), el archivo nuevo cuenta desde el coste que había al abrirla: lo anterior ya está en el
resumen de la Sesión de la que sale.

Ejemplo:

```json
{"v":1,"id":"5ef15ca9-f7a8-49d0-b984-46bb18722f74","maquina":"Jupiter","inicio":1797000000000,"fin":1797003600000,
 "muestras":120,"ram":{"pico":13421772800,"total":16106127360},"swap":{"pico":1073741824,"total":8589934592},
 "temp":{"cpu":{"max":93.5,"min85":21.5},"gpu":{"max":78}},"disco":{"home":{"minLibre":51539607552},
 "tmp":{"minLibre":7516192768}},"bateria":{"min":64},"contexto":{"pico":142000},"compactaciones":1,
 "gasto":{"2026-12-21":8.42},"costeVisto":8.42}
```

## Quién lo lee

- **El Mod:** la fila Hoy de USO en la Vista Sesión (gasto de hoy de todos los resúmenes frente a la media de los 7 días
  anteriores con gasto). Relee cada 60 s solo los archivos que cambiaron.
- **Galivelop-workflow** (Petición de T69): `metrics.py` y `/gw-opt-ai`. Sin resúmenes, siguen como antes.
