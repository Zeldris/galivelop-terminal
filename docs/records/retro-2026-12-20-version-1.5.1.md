# Retro de la 1.5.1 (T86: barrido de los leves de T65 y T66 y el mini a 80 columnas)

**Estado:** decidida el 2026-12-20 (Q-262 a Q-264): P1-P3 aprobadas y aplicadas; P2 como T87 en la 1.6, con los 6 leves.

## Qué pasó

- T86 arregló los 9 puntos del barrido en `a1451b5`, cada uno con su test rojo. La persona dio por bueno el mini a 80
  columnas.
- **Revisión de fase 1:** un `gw-reviewer` en Sonnet (17 llamadas, 0,97 M). Un medio y 4 leves, más una observación en
  `pending.md`. El medio: el test del retroceso de hora de otoño hacía `return` si la zona no era Madrid, así que en el CI
  (UTC) no comprobaba nada y pasaba en verde.
- **Arreglo del medio:** primero un `gw-worker` en Sonnet, con el encargo abierto («que corra en cualquier zona»).
  Investigó 20 llamadas (0,53 M) y volvió con opciones. La sesión eligió inyectar la zona y un `gw-worker` en Opus lo
  hizo en 10 llamadas (0,29 M, `d6b618e`). El commit no lleva `Retries: 1` pese al cambio de peldaño.
- **Medida** (`gw-opt-tokens`; el log empieza a las 20:03, así que solo mide el cierre): principal 34 llamadas (32 en
  Opus), contexto medio de 73k, 2,47 M; subagentes 3, 1,79 M; total 4,26 M. La sesión principal fue en Opus, no en
  Sonnet `medium` como dice «Ajustes en vigor»: el modelo lo elige la persona.
- **gw-opt-tokens aplicado** (Q-260, Q-261): la regla de repartir un hallazgo solo con el enfoque decidido y la
  referencia medida, en `.claude/gw/gw-opt-tokens.md`.

## Propuestas

**P1. Un test que depende de la máquina inyecta la dependencia** (proyecto: `REVIEW.md`, «Tests», 2 líneas; riesgo
ninguno).
- Un test que vuelve antes de tiempo o se salta según la zona, el idioma o el sistema pasa en verde donde no comprueba
  nada. La revisión lo cazó, pero en fase 1 y tras un barrido entero.
- Regla para el revisor: «un test que se salta o vuelve antes según la máquina (zona, idioma, sistema) es un hallazgo
  medio; la dependencia se inyecta, como `ZonaCron` en `encajeCron`».
- Es general: va también a `## For Galivelop-workflow`.

**P2. Barrido de los leves de `register.tsx`: T87 en la 1.6** (proyecto: `docs/roadmap.md` y ficha; riesgo ninguno).
`register.tsx` es el archivo con más leves abiertos (6). Los otros tienen 2 o menos. Los 6 de `pending.md`:
- `esLectura` solo mira los hijos directos: una lectura lanzada por un intermediario sale como proceso (T61, B49-B50).
- `grunResumen` cuenta solo `grun` y la cola: con solo Peticiones del Buzón o `gimg`, el resumen dice 0 (T62-T64).
- `proximoVig = Infinity` al 5.º fallo seguido es definitivo y nada lo reinicia (fase 1 de la 1.5.1).
- `anchosTabla` / mini: el día del mes ensancha la columna Tiempo 3 columnas y le quita sitio a `desc` (fase 1 de la
  1.5.1).
- `bytesVig`: cada U+FFFD cuenta 1 byte y descuadra el desplazamiento (fase 1 de la 1.5.1).
- `grep -qaE "gvc|gdev"` busca la subcadena en todo el `cmdline`: un pid reutilizado por `vim gvc.md` pasa (fase 1 de
  la 1.5.1).

**P3. `Retries:` cuando un arreglo cambia de peldaño** (proyecto: una línea en «Ajustes en vigor» de
`.claude/gw/gw-opt-tokens.md`; riesgo ninguno).
- `d6b618e` pasó de Sonnet a Opus y no lleva `Retries: 1`. `metrics.py quality` no lo cuenta y la regla de modelos se
  mide a ciegas.
- Regla: el commit del arreglo que subió de peldaño lleva `Retries: <n>`, con `Findings:` y `Refs:`.

## For Galivelop-workflow

- **`gw-orchestrate-dealer`**: un hallazgo de revisión sin arreglo obvio se reparte solo con el enfoque decidido, en la
  sesión principal o por la persona. Abierto, un worker barato investiga y vuelve con opciones (1.5.1: 0,53 M perdidos
  antes del worker que sí lo hizo).
- **Revisión** (plantilla de `REVIEW.md`): un test que se salta o vuelve antes según la máquina es un hallazgo; la
  dependencia se inyecta (P1).
