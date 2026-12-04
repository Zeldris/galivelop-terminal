# Retro del cierre de la 0.1.0: Instalador

**Fecha:** 2026-12-04 · **Rama:** `version/0.1.0` · **Antes de:** PR a `main`

**Estado:** aprobada por la persona el 2026-12-04 (P1 a P4, Q-75 a Q-78). Aplicadas en la rama: P1
(`scripts/check_changelog.py` exige el id de cada tarea hecha de la versión, con sus tests) y P4 (T17 en el roadmap,
para la 0.2). P2 y P3, para el flujo, en «For Galivelop-workflow».

## Medidas (gw-opt-tokens)

- Sesión del cierre (Opus): 18 llamadas, contexto medio 48k (suelo 37k, techo 56k), 0,87 M de entrada, sin
  compactaciones. Arranque fijo: ~15k por llamada (32 %).
- Unas 5 llamadas (~20k arrastrados) se fueron en averiguar a mano si algún commit de código de la rama había quedado
  sin revisar. Era el de T15 (`c5986f3`), que entró por el PR #8 sin revisión.
- Referencia anterior: T7 entera, 46,2 M (retro de T7).

## Propuestas

**P1 · medio · proyecto · el check del `CHANGELOG` exige cada tarea hecha.** `scripts/check_changelog.py` solo
comprueba que exista `## X.Y.Z`. Por eso la 0.1.0 llegó al cierre sin las entradas de T6 y T7, y se añadieron a mano en
`84f9b8d`. Propuesta: en una rama `version/X.Y.0`, o en su PR a `main`, cada fila de la versión X.Y marcada
`hecho` en `docs/roadmap.md` debe salir como `(T<n>)` en su sección. Si falta alguna, el check sale en rojo con la
lista de las que faltan. Lleva su test, que falla sin el arreglo.
Riesgo: una tarea sin cambio visible (docs, flujo) obliga a escribir una línea. Contrapeso: se acepta `(T<n>)` en
cualquier línea de la sección, también agrupada («T1, T2»).

**P2 · medio · flujo · commits de código sin revisión.** Nada avisó de que el PR #8 (T15) se fusionó en
`version/0.1.0` sin revisión. La revisión por bloques solo mira el diff desde el último `Findings:`, y T15 entró por
otra rama. Propuesta para el flujo: `review-scope.py --unreviewed` lista los commits de código entre `origin/main` y
`HEAD` que no cubre ninguna revisión de bloque. `reviewed.sh` lo llama antes de la marca. Ahorro: ~5 llamadas por
cierre, y sobre todo evita que se cuele código sin revisar.
Riesgo: falsos positivos con merges. Contrapeso: cuenta solo los commits que no son merge y tocan código
(`is-code.sh`).

**P3 · bajo · flujo · modelo para un cierre trivial.** `gw-selector` pide `large high` para la revisión antes de
`main` aunque `review-scope.py --trivial` salga en 0. En este cierre todo fue mecánico (changelog, bitácora, 29 líneas
revisadas). Propuesta para el flujo: con un diff trivial, la fila pide `medium medium`, como la de «Mecánico».
Riesgo: una revisión trivial con Sonnet se salta algo. Contrapeso: el diff ya pasó por las revisiones de bloque, y lo
trivial es de 30 líneas o menos.

**P4 · bajo · proyecto · barrido T17 de `installer/scripts/medir-pantalla.py`.** Es el script con más leves
abiertos que cambió este bloque (4). Las filas que lo tocan en `docs/records/pending.md` son estas:
1. con `python3 -I` no ve el site del usuario: `pip install --user playwright` da ImportError y sale 2;
2. lanza Chromium siempre con `--no-sandbox` (solo hace falta en contenedor o como root);
3. los `error` de la consola y los `pageerror` no cuentan en el veredicto;
4. si un caso lanza tras un FALLA, el contador se pierde y sale 2 en vez de 1.
Propuesta: fila T17 en el roadmap, para la 0.2. Los demás scripts tienen 2 leves o menos (`build_themes.py`, el
`dconf` de GNOME Terminal) y T16 ya barre `marca.test.ts`.
Riesgo: ninguno. Es una fila del roadmap.

## For Galivelop-workflow

- P2: `review-scope.py --unreviewed` y su llamada desde `reviewed.sh`.
- P3: la fila de `gw-selector` «Review before the protected branch» con un diff trivial pide `medium medium`.
