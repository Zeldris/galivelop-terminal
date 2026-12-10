# Retro de la 1.0.10 (T51)

**Estado:** aprobada y aplicada (P1, P2), 2026-12-10

Fuentes: `gw-opt-tokens` de este cierre (`measure.py`, sesiones `11e6668a` y `955feff9`), `pending.md`,
`task.py deviations` (sin desvíos nuevos) y los commits de `version/1.0.10`.

## Medido

| Sesión | Principal | Subagentes | De ello, revisión anidada |
|---|---|---|---|
| T51 y fase 1 | 37 llamadas, 3,2 M, contexto medio 87k | 6, 5,7 M | 2, 1,14 M |
| Arreglo de la regresión (hasta medir) | 18 llamadas, 1,2 M, contexto medio 66k | 3, 1,1 M | 1, 0,47 M |

Sin compactaciones.

## Qué fue bien

- La fase 1 cazó una regresión de T51 antes de `main`; su arreglo salió con un test que falla sin él.

## Propuestas

### P1 — La revisión sigue pagando dos registros (proyecto)

La regla «sin revisión anidada» está en `gw-opt-tokens.md`, que se carga al cerrar, y el encargo de la revisión de hoy
pedía `/code-review`. Moverla a `.claude/gw/gw-orchestrate-dealer.md`, que se lee al lanzar, así: «El encargo al
`gw-reviewer` dice: revisa tú el diff en este contexto, sin invocar la skill `code-review`». Ahorro: ~0,5 M por
revisión. Riesgo: sin la receta de `/code-review` puede hallar menos; se vigila con `metrics.py quality`.

### P2 — Barrido de `installer/nucleo/src/plugin.rs` (T52, 1.0.11, proyecto)

Tiene 8 leves abiertos. T51 quitó 4 y sus revisiones dejaron estos, así que se propone un barrido acotado a lo que la
persona ve en un error:

1. El fallo del `install` en `user` va el primero (hoy puede quedar en «y 1 más»).
2. La carpeta que no contestó va delante en `Varios`.
3. Con muchos fallos, se nombran todas las carpetas afectadas.
4. Caso de test: Mod ya en `user` y una reposición fallida.

Quedan fuera, en `pending.md`: los dos textos en español con la interfaz en inglés, el comentario de `is_dir`, la
carpeta que tarda más de 5 s y la sustitución de un marketplace ajeno con una carpeta que no contesta. Riesgo: ninguno
conocido.

## For Galivelop-workflow

- `gw-reviewer` paga dos registros, quinta versión seguida: su definición dice «Run `/code-review`», que abre un
  subagente aparte. Propuesta: que revise el diff en su propio contexto.
- `before-stop.py` pide subir la rama mientras el `push.sh` de segundo plano aún corre el `pre-push`. Propuesta: que no
  lo pida con una subida en marcha.
