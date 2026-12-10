# Retro de la 1.0.11 (T52)

**Estado:** aprobada y aplicada (P1, P2, P3), 2026-12-10

Fuentes: `measure.py --since 7ec3a53` (sesión `8fbba843`), `pending.md`, `task.py deviations --all` sin repetidos que
mirar y los commits de `version/1.0.11`.

## Medido

| | Llamadas | Entrada | Contexto medio |
|---|---:|---:|---:|
| Principal | 28 | 2,33 M | 83k |
| T52 (`gw-worker`) | 29 | 2,18 M | 75k |
| Arreglos de la revisión (`gw-worker`) | 14 | 1,01 M | 72k |
| Revisión de fase 1 (`gw-reviewer`) | 8 | 0,47 M | 59k |

Total: 6,0 M, sin compactaciones.

## Qué fue bien

- La revisión pagó un solo registro (P1 de la 1.0.10): 0,47 M frente a 1,14 M.
- La revisión cazó antes de `main` que «Actualizar» aún podía ocultar el fallo de `user`.

## Propuestas

### P1 — El encargo no limita los archivos sin sus tests (proyecto)

El encargo de T52 limitaba los archivos y dejaba fuera `installer/nucleo/tests/ordenes_claude.rs`, con 2 pruebas del
comportamiento antiguo: el worker paró en `WIP:`, y hubo que ampliar el encargo y reanudarlo. Línea en
`.claude/gw/gw-orchestrate-dealer.md`: «Un encargo que cambia un comportamiento incluye en sus archivos los tests que lo
nombran (`grep` de la función o del mensaje en `tests/`)». Riesgo: ninguno conocido.

### P2 — La sesión no lee el código que va a repartir (proyecto)

La principal leyó `plugin.rs` para escribir el encargo: 6,6k tokens, 166k arrastrados (7 % de su entrada). Línea en
`.claude/gw/gw-orchestrate-dealer.md`: «El encargo da rutas y nombres de función (`grep -n`); el código lo lee el
worker». Riesgo: un encargo menos preciso; se ve en `Retries:` y en hallazgos de revisión.

### P3 — Barrido de `installer/nucleo/src/plugin.rs` (T53, 1.0.12, proyecto)

Es el archivo con más leves abiertos (6 en `pending.md`). Se proponen los 4 que la persona puede ver:

1. «la carpeta no contestó…» en español con la interfaz en inglés (T51).
2. «y N más» en español con la interfaz en inglés (T51).
3. Una carpeta que tarda más de 5 s desaparece sin aviso y puede ofrecer «Instalar» de más (T51).
4. `contains` por subcadena puede dejar sin nombrar un proyecto (T52).

Quedan fuera el comentario de `is_dir` y la sustitución de un marketplace ajeno. A tener en cuenta: tres barridos
seguidos de este archivo (T49, T51, T52) han dejado leves nuevos.

## For Galivelop-workflow

- `before-stop.py` pide vigilar el CI también de un commit `WIP:` y mientras un subagente sigue en marcha; cada aviso es
  un turno de espera con ~90k de contexto. Propuesta: no pedirlo en esos dos casos.
