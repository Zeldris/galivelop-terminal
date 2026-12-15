# Retro de la 1.3.1 (T81, leves de la Máquina y los Modelos locales)

**Estado:** decidida. La persona aceptó P1, P2 y P3 (2026-12-15); la nota para Galivelop-workflow queda anotada.

## Qué pasó

- Medido con `gw-opt-tokens` al acabar T81: sesión principal (Sonnet) 26 llamadas, 75k de contexto medio, 1,95 M de
  entrada; `gw-worker` 18 llamadas, 1,28 M; `gw-reviewer` 7 llamadas, 0,36 M. Sin compactaciones.
- El punto 5 de la ficha (prueba de humo) no decía dónde va el test. El encargo solo permitía `mod/hooks/`, donde un test
  no puede lanzar procesos: el worker lo devolvió como pregunta y la sesión lo copió, lo probó y lo cerró aparte.
- La bitácora seguía pidiendo decidir el tag y la release v1.3.0, ya publicados: se le repitió tres veces a la persona.
- El gancho de parada no contó la espera del CI en segundo plano y obligó a una segunda espera.

## Propuestas

- **P1 (proyecto, `.claude/gw/gw-orchestrate-dealer.md`):** «Un test que lanza un proceso (`sh`, un binario real) va en
  `scripts/`, porque los del mod no pueden lanzarlo: el encargo incluye esa ruta.» Ahorra ~4 llamadas (~300k). Sin riesgo.
- **P2 (proyecto, `AGENTS.md`, «Reglas del proyecto»):** «Al publicar un tag o una release, la bitácora quita ese
  pendiente en el mismo paso.» Evita preguntar por algo ya hecho. Sin riesgo.
- **P3 (barrido, opcional):** T82, los dos leves de T32 en `scripts/test_paletas_marca.py`, en la rama del siguiente
  cambio de producto. Ningún script tiene más de dos leves abiertos.

## For Galivelop-workflow

- `before-stop.py` bloquea aunque haya un `ci-status.py --wait` en segundo plano: que lo admita, o que `AGENTS.md` pida
  esperar el CI en primer plano.
