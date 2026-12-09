# Retro de la 1.0.7 (T40, T42, T43, T45, T46)

**Estado:** aprobada y aplicada (P1 como T47 en la 1.0.8 con los cuatro leves, P2); P3 aplazada al flujo (`## For Galivelop-workflow`, para `gw-harvest`).

Fuentes: `gw-opt-tokens` de esta sesión (aplicado: P1 y P2 en `.claude/gw/gw-opt-tokens.md`), `pending.md`, `task.py deviations` (sin desvíos nuevos en la 1.0.7), CHANGELOG y los commits de `version/1.0.7`.

## Qué fue bien

- T46 salió con un bucle corto: el arreglo, la revisión de fase 1 (`Findings: 6`) y los arreglos de la revisión cupieron en una sola ventana sin compactar (contexto medio 121k, techo 141k).
- Las piezas de marca (T40) y las licencias (T43) se comprobaron en los tres paquetes antes de darse por hechas.

## Propuestas

### P1 — Barrido T47 de `plugin.rs` y `acciones/mod.rs` (proyecto)

`plugin.rs` y `nucleo/src/acciones/mod.rs` son lo que más cambió el bloque, y en ellos están los leves abiertos de T46 y uno de T6. Se propone `T47` (siguiente id libre, `handoff.py next-id T`), para la 1.0.8, que los cierra:

1. T46: el Mod se reinstala siempre en ámbito `user` al sustituir un marketplace ajeno; conservar el ámbito `project` o `local`.
2. T46: avisar en la interfaz antes de sustituir un marketplace `directory` (quien desarrolla el Mod desde su carpeta lo pierde).
3. T46: prueba de humo de `marketplace list --json` contra `claude` real (saltada en local si falta).
4. T6: `version_de_plugin_json` traga con `.ok()?` un `plugin.json` ilegible; que dé `ErrorMod::Io`.

Quien decide elige cuáles entran. Riesgo: ninguno, son leves con su arreglo ya descrito en `pending.md`.

### P2 — Revisor sin revisión anidada (proyecto; ya aplicado)

Salió de `gw-opt-tokens`: el `gw-reviewer` pagó dos registros (369k + 468k). Quedó como regla de encargo en `.claude/gw/gw-opt-tokens.md`.

### P3 — Definición del agente `gw-reviewer` (flujo)

Si el revisor vuelve a anidar un `/code-review` pese al encargo, el cambio es de la definición del agente, que es del flujo.

## For Galivelop-workflow

- `gw-reviewer` lanza un `/code-review` anidado en un `general-purpose` y duplica el gasto de cada revisión (~0,47 M en la 1.0.7; ~0,48 M en la 1.0.6). Propuesta: que el agente revise el diff él mismo en su contexto, o que el brief de `gw-orchestrate-dealer` lo diga. Se midió en 1.0.6 y 1.0.7 con la misma causa.
