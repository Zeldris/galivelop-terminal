# Retro · 1.1.2 (T55, manifiesto del marketplace)

**Estado:** decidida (2026-12-11, la persona): P1, P2 y P3 aceptadas (Q-178 a Q-180); P1 y P2 aplicadas, P3 es T56

Sesión: 37 llamadas, 73k de contexto medio, sin compactaciones; la revisión, 8 llamadas (490k de entrada, Sonnet). Sin
desvíos de alcance nuevos.

## Propuestas

1. **P1 · El `pre-push` fuera de `/tmp`** (proyecto). El push de la 1.1.1 volvió a fallar por la cuota de `/tmp` (cuarta
   vez anotada: T25, 2026-12-07, T54 y esta) y costó repetirlo. Cambio: `worktreeDir: "installer/target/gw-wt"` en
   `.claude/gw.json` y quitar las líneas de `docs/records/pending.md` sobre esto. Riesgo: ninguno sobre la calidad; el
   disco de `/home` crece mientras dura el check, y `cargo clean` borra la carpeta.
2. **P2 · El test del manifiesto lee la subida real** (proyecto). Leve de la revisión: lee los `cp` de `paquetes.yml`, no
   `gh release upload`, y no falla con `platforms` vacío. Cambio: unas 5 líneas en `scripts/test_product_manifest.py`,
   en esta rama, con su revisión. Si no, queda en pendientes.
3. **P3 · Barrido T56 en la 1.2.0** (proyecto): los leves abiertos de `installer/nucleo/src/plugin.rs`, que T27 no cubre:
   T51 carpeta ilegible que ofrece «Actualizar»; T51 `marketplace remove` quita también el Mod; T53 un hilo colgado por
   cada «Reintentar»; T53 `nombra` admite `;` y `)` como fin de ruta; T53 frases en español sin test que las compare con
   `textos.rs`.

## Skills

La revisión de un diff pequeño con `gw-reviewer` encontró un leve cierto: sin cambios. `gw-opt-tokens` no propone nada
más que P1.
