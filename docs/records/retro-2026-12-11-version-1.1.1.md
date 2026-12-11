# Retro de la 1.1.1 (T54, 2026-12-11)

**Estado:** aprobada por la persona sin cambios (2026-12-11, Q-173). Las tres notas del flujo van en la Petición P-mmneb7 a `gw` (Q-174).

## Gasto (gw-opt-tokens, sesión desde el `/clear` hasta la fase 1)

Principal 18 llamadas, contexto medio 77k, 1,39 M de entrada; worker de T54 24 llamadas, 1,85 M; revisor 9 llamadas,
0,53 M; total 3,76 M. Sin compactaciones (presupuesto: 1). Sin propuesta de ahorro propia: no hay un gasto que pese.

## Cómo fue

- El worker cerró los cuatro leves en un encargo, sin reintentos; la revisión dio 2 leves.
- El test lento pasó el check, pero sus tiempos no demuestran la mejora: el criterio «baja de tiempo» no se puede
  comprobar con la máquina cargada. Se anotó en la ficha.

## Propuestas

### P1 — Barrido de `check.sh` y `push.sh` en la 1.1.2 (proyecto)

`pending.md` tiene 135 entradas; los scripts con más leves abiertos son del flujo (`check.sh` 4, `push.sh` 3), así que
no se tocan aquí. Del proyecto, `installer/nucleo/src/plugin.rs` (4). Recomendación: no abrir barrido ahora.

### P2 — T28 sigue en la 1.2.0 (proyecto)

Sin cambios: nada que aplicar.

## For Galivelop-workflow

- **`before-stop.py` con un subagente escribiendo:** el gancho exigió commit y, después, push mientras el worker y el
  revisor seguían en marcha; cada aviso es un turno de ~77k que solo contesta «espera». Callar mientras haya un
  subagente en segundo plano.
- **`gw-orchestrate-dealer`, un solo escritor:** pide el primer plano cuando lo siguiente depende de él, pero la
  herramienta lo lanzó en segundo plano sobre la rama de trabajo. Decir que entonces se trabaje en worktree.
- **Push de solo documentación:** el `pre-push` corrió el check completo (~10 min) por una línea de la bitácora.
