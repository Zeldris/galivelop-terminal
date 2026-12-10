# Retro de la 1.0.8 (T47, T48)

**Estado:** aprobada y aplicada (P1 como T49 en la 1.0.9, P2); P3 decidida sin cambio (2026-12-10)

Fuentes: `gw-opt-tokens` de este cierre (`measure.py` desde `8a9f1b9`), `pending.md`, `task.py deviations` (sin desvíos
nuevos en la 1.0.8) y los commits de `version/1.0.8`.

## Medido

Principal: 102 llamadas, 121k de contexto medio, techo 165k, 12,4 M de entrada. Subagentes: 5 (85 llamadas), 7,0 M.
Total: 19,4 M, sin compactaciones.

## Qué fue bien

- T47 se repartió en dos `gw-worker` y su revisión encontró 4 medios antes de `main`.
- El `pre-push` paró la subida con T48 hecha y sin línea en el CHANGELOG, y el gancho de inicio avisó del commit sin subir.

## Propuestas

### P1 — Barrido de los leves de `plugin.rs` (T49, proyecto)

Para la 1.0.9, cierra los dos leves de T47 de `pending.md`:

1. Al reponer el Mod, enseñar las entradas omitidas porque su carpeta no existe.
2. `mod_instalado`: no quedarse con la primera entrada `gvterm@gvterm` (puede ser de una carpeta borrada o de un
   worktree) y enseñar todos los fallos, no solo el primero.

Riesgo: ninguno.

### P2 — Registro de lo medido (proyecto)

En `.claude/gw/gw-opt-tokens.md`: de `pending.md` se leen solo las líneas de la tarea (`grep -n 'T<n>'`). En la 1.0.8,
`pending.md`, `handoff.md` y `CHANGELOG.md` sumaron 30 lecturas y ~700k arrastrados (3,6 %). Riesgo: perder un leve
apuntado bajo otro id; lo cubre el barrido de cada bloque, que sí lee la lista entera.

### P3 — Tarea cerrada, `/clear` (sin cambio)

T47 y T48 fueron en la misma sesión y el contexto llegó a 165k. La regla ya está en `AGENTS.md` y el guardián de
contexto avisa: no se añade nada.

## For Galivelop-workflow

- `gw-reviewer` sigue pagando dos registros, tercera versión seguida (1.0.8: 1,18 M + 0,69 M del
  `/code-review medium` en un `general-purpose`; ~0,48 M en 1.0.6 y 1.0.7), aunque su definición ya prohíbe anidar:
  quien lanza el agente aparte es la propia skill `/code-review`. Propuesta: que `gw-reviewer` revise el diff sin
  invocar la skill, con el criterio escrito en su definición.
