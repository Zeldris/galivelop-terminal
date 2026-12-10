# Retro de la 1.0.12 (T53)

**Estado:** aprobada y aplicada (P1); P2 aplazada, 2026-12-10

Fuentes: `measure.py` (sesión `b24c7b5a`, T53, y sesión `a90f24d1`, fase 1), los registros de los tres revisores y
`pending.md`. Incluye `gw-opt-tokens`. Sin medidas con IA local.

## Medido

| | Llamadas | Entrada | Modelo |
|---|---:|---:|---|
| T53, principal | 18 | 1,31 M (contexto medio 73k) | Sonnet |
| T53, `gw-worker` | 15 | 1,46 M | Sonnet |
| Cierre, principal (hasta la fase 1) | 14 | 0,90 M (contexto medio 64k) | Sonnet |
| Revisor que vale | 5 | 0,31 M | Sonnet |
| Revisor parado | 3 | 0,07 M | Opus |
| `/code-review` que abrió el revisor parado | 15 | 1,11 M | Opus |

## Qué fue bien

- La revisión útil salió en un solo registro (0,31 M, 95 s) y su hallazgo coincide con el del revisor caro.
- Sin compactaciones; T53 en un solo encargo.

## Propuestas

### P1 — La revisión se pagó dos veces (proyecto)

La sesión lanzó un revisor en Opus sin leer antes `.claude/gw/gw-orchestrate-dealer.md`, que pide Sonnet y revisar sin
invocar `/code-review`. Al pararlo, el `/code-review` que ya había abierto siguió: 1,11 M en Opus. Línea en la fase 1 de
«Antes de ir a `main`» (`AGENTS.md`): «Antes de lanzar el revisor, lee `.claude/gw/gw-orchestrate-dealer.md`: dice el
modelo y el encargo». Ahorro: ~1,2 M cuando pasa (ya pasó algo parecido en la 1.0.10). Riesgo: ninguno.

### P2 — Barrido de `plugin.rs`: no abrir otra versión solo para él (proyecto)

Es el archivo con más leves abiertos (4): carpeta ilegible que sí cuenta (T51), `marketplace remove` sin reponer (T51),
un hilo colgado por «Reintentar» (T53) y `;` o `)` como fin de ruta (T53). T51, T52 y T53 salieron de barridos
seguidos del mismo archivo y cada uno dejó leves nuevos. **Recomendación: dejarlos en `pending.md`** y juntarlos con el
próximo cambio que toque `plugin.rs`. Alternativa: T54 en la 1.0.13 con los cuatro. Riesgo de aplazar: los cuatro
siguen visibles en casos raros.

## Visto y sin propuesta

- La principal leyó `plugin.rs` en T53 (4,9k, 68k arrastrados, 5 % de su entrada) pese a la regla de la 1.0.11. Una vez
  desde que existe: se vuelve a mirar si se repite.

## For Galivelop-workflow

- `gw-reviewer.md` manda correr `/code-review`, que abre otro agente; parar al `gw-reviewer` no para a ese hijo, que
  siguió y gastó 1,11 M en Opus. Que el revisor revise en su contexto, como pide su segunda viñeta.
- El aviso `subagentProjectNote` llega cuando la llamada a `Agent` ya está en marcha. Que llegue antes (al cargar
  `gw-selector`, o frenando la primera llamada hasta leer las notas).
