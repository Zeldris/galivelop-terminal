# Retro de la 1.4.1 (flujo v0.11.0 y T82)

**Estado:** decidida. La persona aceptó P1 a P4 (2026-12-16): P1 y P4 aplicadas; P2 y P3 van en T83, para la 1.4.2.

## Qué pasó

- Medido con `gw-opt-tokens` (una sesión, una compactación): 11,1 M de entrada.

  | Parte | Modelo | Llamadas | Contexto medio | Entrada |
  |---|---|---:|---:|---:|
  | Principal | Opus | 58 | 112k | 6,51 M |
  | 2 workers (T82 A y B) | Sonnet | 61 | 54k | 3,28 M |
  | 2 revisores | Sonnet | 24 | 54k | 1,30 M |

- Calidad: trozo A, 2 medios y 3 leves; trozo B, 1 medio y 2 leves. Arreglados los 3 medios y 3 leves; 2 leves a `pending.md`.
- El medio del trozo B venía de la ficha, no del worker. Un apunte de `pending.md` proponía exigir un separador tras `exec`; la
  sesión lo copió como contrato sin contrastarlo con las formas reales, y `docker exec mictr sh` (con bash, `dockerexecmictrsh`)
  dejaba de reconocerse. Lo vio el revisor.
- Dos subidas rechazadas: una por faltar `## 1.4.1` en `CHANGELOG.md`; otra porque el test T57 de `grun.test.ts` pasó de 5 s con la
  máquina a carga 30. Desde entonces cada subida espera a que la carga baje de 12.
- Lo más arrastrado en la principal: un `grep` ancho de `register.tsx` para escribir la ficha (7,7k leídos, 309k arrastrados). La
  regla ya existe («el código lo lee el worker, no la sesión principal»); no se propone otra.

## Propuestas

- **P1 (proyecto, `.claude/gw/gw-orchestrate-dealer.md`):** «El arreglo que sugiere un apunte de `pending.md` es una hipótesis: la
  ficha nombra el fallo, y el encargo pide las formas reales de entrada y un test con cada una antes de estrechar un filtro.» Evita
  el único medio que salió de la ficha. Sin riesgo.
- **P2 (proyecto, `mod/hooks/grun.test.ts`):** que el test T57 no dependa de la carga: partirlo o subir solo su tope, lo que admita
  `claude plugin test`. Va dentro de T83. Riesgo: un tope más alto tarda más en ver un cuelgue; solo se toca ese test.
- **P3 (barrido, T83, versión 1.4.2):** los apuntes abiertos de `mod/hooks/register.tsx` y sus tests: `/gvterm sesión` y
  `/gvterm máquina` con tilde (T57); test de los filtros de red de `LEER_MAQUINA` (T58); `duEnCurso` por generación y test de que
  el tope mata el `du` (T82); y P2. Quedan fuera los tres límites de T61 (pico perdido al reiniciar, dos `exec` en el mismo tick,
  lecturas por un intermediario) y lo que espera una decisión de la persona.
- **P4 (proyecto, `.claude/gw/gw-opt-tokens.md`):** apuntar la medida de esta versión en «Referencias medidas» y quitar la más
  antigua.

## For Galivelop-workflow

- `before-stop.py` pide subir en cada parada aunque ya haya una subida en marcha o en espera; en esta sesión salió varias veces y
  cada una costó una respuesta. Podría callarse si hay un `push.sh` de esa rama corriendo.
