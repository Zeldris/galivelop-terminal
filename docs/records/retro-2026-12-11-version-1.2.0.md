# Retro · 1.2.0 (T57, T28, T56, T27)

**Estado:** decidida (2026-12-11, la persona): P1 y P2 aceptadas; P2 aplicada, P1 es T75 en la 1.3.0

Fase 1 de la 1.2.0: revisión con un `gw-reviewer` (7 llamadas, 318k de entrada, Sonnet) y arreglo de 2 medios (23
llamadas, 746k). `gw-opt-tokens` dejó dos notas aplicadas (relectura de la bitácora tras el hook de inicio; arreglos
pequeños en sesión). Sin desvíos de alcance nuevos.

## Propuestas

1. **P1 · Barrido T75 en la 1.3.0** (proyecto). Todo lo abierto de `mod/hooks/register.tsx`, el script con más leves
   (5 en `pending.md`, líneas 135, 139-140, 143-144): T41 comentario de los 2 s de `grun` a Ollama; T54 `OLLAMA_HOST`
   remoto y el aviso `ollama_without_gpu`; T57 umbrales 85/70 de `peorEstado` a constantes; T57 contexto ≥85 % magenta
   pero botón en ◌; T57 `peorEstado('maquina')` ignora `sinGpu`. Aparte quedan la línea 142 (decisión de la persona sobre
   `/gvterm full`) y los de `panel.test.ts`, que entran si la persona quiere. Id propuesto: `T75`
   (`handoff.py next-id T`).
2. **P2 · El test de carpeta ilegible no falla como root** (proyecto, leve de la fase 1). `una_carpeta_ilegible_no_cuenta_como_carpeta`
   (`ejecutor.rs`) usa `chmod 000`, que root salta; hoy el CI no corre como root, pero un contenedor sí. Cambio: que
   el test se salte con motivo si `geteuid() == 0`. Si no, queda en pendientes.

## Skills

`gw-reviewer` encontró dos medios ciertos y 5 leves; el arreglo en un `gw-worker` costó más que el propio diff
(ya anotado en `.claude/gw/gw-opt-tokens.md`). Sin cambios a `gw-selector`, `gw-orchestrate-dealer` ni `pr`.

## For Galivelop-workflow

Nada nuevo.
