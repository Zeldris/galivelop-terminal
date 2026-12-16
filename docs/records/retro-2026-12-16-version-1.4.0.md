# Retro de la 1.4.0 (T60 y T61, procesos en segundo plano)

**Estado:** decidida. La persona aceptó P1 a P6 (2026-12-16): P1, P2, P3 y P6 aplicadas; P4 y P5 (T82) quedan para después
de publicar la 1.4.0.

## Qué pasó

- Medido con `gw-opt-tokens` en las cinco sesiones de T60 y T61: 25,9 M de entrada, sin compactaciones.

  | Sesión | Principal | Contexto medio | Subagentes | Total |
  |---|---|---:|---:|---:|
  | T60 entera | Sonnet, 48 llamadas, 3,36 M | 70k | 3, 1,70 M | 5,06 M |
  | T61, diseño | Opus, 29 llamadas, 3,46 M | 119k | 0 | 3,46 M |
  | T61, trozo A | Sonnet, 48 llamadas (3 en Opus), 4,37 M | 91k | 2, 2,64 M | 7,01 M |
  | T61, trozo B | Sonnet, 34 llamadas, 2,66 M | 78k | 2, 2,64 M | 5,29 M |
  | T61, trozo C | Sonnet, 28 llamadas, 2,13 M | 76k | 2, 2,96 M | 5,09 M |

- El diseño de T61 leyó en la sesión `check.sh`, `check-green.sh`, `pre-push` y `register.tsx` a trozos (790k
  arrastrados) y acabó en 156k, a 4k del corte.
- El worker del trozo C leyó `register.tsx` 15 veces (340k arrastrados).
- El `commit-msg` rechazó 4 commits por faltar `Refs:`; al menos uno era el del ledger antes de fusionar una rama.
- Las pruebas manuales de T61 se apuntaron como B34 y B35, ids que ya existían. Corregido: son B49 y B50.
- Calidad: 4 hallazgos arreglados en T60 y 4 en T61, ningún reintento y CI en verde. Fase 1 sin revisor nuevo: desde
  `c049901` (`Findings: 0`) solo hay documentación, y los merges no traen código propio.

## Propuestas

- **P1 (proyecto, `scripts/test_pruebas.py`):** un test que falla si un id se repite en `docs/pruebas-manuales.md`. Ya lo
  correría el check. Sin riesgo.
- **P2 (proyecto, `.claude/gw/grilling.md`, nuevo):** «Los datos que una decisión necesita de tres o más archivos los trae
  un `Explore` en 350 palabras con rutas y líneas.» Ahorra hasta ~700k por diseño, en Opus. Riesgo: que el resumen omita
  un detalle; contrapeso: la sesión lee las líneas citadas que decidan algo.
- **P3 (proyecto, `.claude/gw/gw-orchestrate-dealer.md`):** «El encargo sobre `register.tsx` pide un `grep -n` de los
  símbolos y una sola lectura con todos los rangos.» La regla ya existe para la sesión, pero el worker no la ve. Ahorra
  hasta ~200k por trozo. Sin riesgo.
- **P4 (flujo, tarea aparte tras la 1.4.0):** `/gw-update` a la v0.11.0: su `merge-branch.sh` ya hace el commit del
  ledger (E172).
- **P5 (barrido, T82):** los 10 apuntes leves de T61 en `mod/hooks/register.tsx` y sus tests (2 del trozo B, 8 del C),
  para la 1.4.1. Los que más pesan: dos `du` de la misma carpeta en menos de un minuto, y la lista de pasos que se queda
  con la del proyecto anterior.
- **P6 (producto, `pending.md`):** el Instalador espera hasta 120 s en «Comprobando estado» si `git clone` se cuelga, y
  solo al final enseña el error: avisar antes o reintentar solo. Lo vio la persona en otro equipo Linux; al reintentar fue.

## For Galivelop-workflow

- El commit del ledger antes de fusionar ya está resuelto en la v0.11.0 (E172).
- `metrics.py record` contó dos veces la sesión `26e53d36` después de un `git stash` del ledger: al faltar sus líneas,
  volvió a apuntar el gasto entero (`gw-worker`: 4,50 M apuntados, 2,47 M medidos). El gasto de T61 en
  `metrics.py quality` sale inflado. Las 4 líneas del stash eran esas mismas y no se recuperan (`73b8d1ad2dc8`).
