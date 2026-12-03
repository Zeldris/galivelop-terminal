# Retro: T1, instalar Galivelop-workflow v0.10.1

**Estado:** aprobada y aplicada (P1, P2, P3); F1–F4 decididas: se quedan en este archivo para `gw-harvest`.

## Gasto medido

Sesión de revisión de T1 (`measure.py --hours 0`, tomado antes de escribir esta retro):

| Parte | Llamadas | Entrada |
|---|---|---|
| Sesión principal (Sonnet) | 14 | 1,05 M (contexto medio 75k) |
| `gw-reviewer` (Opus) | 25 | 1,31 M |
| `/code-review` lanzado por el revisor en segundo plano (Opus) | 26 | 1,55 M |
| **Total** | 65 | 3,91 M |

La revisión es el 73 % de la entrada, y más de la mitad de ella es una segunda revisión que nadie pidió aparte.

## Propuestas para este proyecto

- **P1. Denegar la lectura entera de `.claude/gw.json`** (`wholeReadDenyPaths`, con `config.py get <clave>` como alternativa). La sesión lo volcó entero: ~5,9k tokens, 76k arrastrados en 14 llamadas. Riesgo de calidad: ninguno, la lectura parcial sigue pasando.
- **P2. Validar el workflow de CI en el check** (`python3 .claude/gw/scripts/ci-local.py --validate` en `check`), que es lo que pide el aviso de `doctor.py`. Coste: un `check` algo más lento y, quizá, bajar `actionlint` la primera vez.
- **P3. Apuntar en `.claude/gw/gw-opt-tokens.md` las cifras de arriba** como referencia, y como coste conocido la revisión duplicada hasta que el flujo la arregle.

Barrido de leves: ningún script tiene dos o más leves abiertos.

Desviaciones de alcance (`task.py deviations`): ninguna.

## For Galivelop-workflow

- **F1 (grave en gasto).** `gw-reviewer` corre `/code-review`, que arranca en segundo plano como otro agente fuera de su contexto: el revisor revisa además por su cuenta y no puede pararlo. `gw-orchestrate-dealer` dice a la vez «`/code-review` no se envuelve en un subagente revisor» y manda encargarlo a `gw-reviewer`. Una de las dos vías, no las dos.
- **F2.** El encargo pide al revisor escribir sus hallazgos en un archivo, y el entorno no deja a un subagente escribir informes. Que los escriba la sesión principal a partir de la respuesta.
- **F3.** La instalación deja `commitRefs: false`, y `merge-main.py` necesita un trailer `Refs:` para commitear el ledger. Al activarlo, `commit-msg` exige una entrada de bitácora que la instalación no crea.
- **F4.** La instalación no ignora `__pycache__/` en un proyecto sin marcador de Python: el bytecode de los propios scripts bloquea `merge-main.py`. Tampoco ignora `.claude/worktrees/`.
