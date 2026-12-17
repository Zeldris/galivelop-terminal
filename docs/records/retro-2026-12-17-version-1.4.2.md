# Retro de la 1.4.2 (T83, barrido de apuntes del Mod)

**Estado:** decidida. La persona aceptó las recomendaciones (2026-12-17): P1, P2 y P3 aplicadas; P4 aplazada.

## Qué pasó

- T83 se implementó en una sesión anterior (`a950498`, `b99b56a`); esta cubre el cierre: revisión, push y retro. Medido con
  `gw-opt-tokens` desde el merge-base (solo ese tramo): 24 llamadas, contexto medio de 82k, 1,96 M de entrada, sin compactaciones;
  31 % es el arranque fijo del sistema (~25k por llamada).
- Revisión de fase 1: un `gw-reviewer` en Sonnet, 5 llamadas, 36k de contexto medio, 180k de entrada. Veredicto **SHIP**, sin
  hallazgos con ancla; una observación leve (`vaciarCheck` reinicia el límite de un `du` por minuto y carpeta, y por unos segundos
  pueden convivir dos `du`, acotados por su tope de 5 s). No pudo correr los tests de TypeScript (sin `bun`): los cubre `claude plugin test mod`.
- La sesión arrancó en Opus y paró para pedir el cambio a Sonnet, como manda `gw-selector`: 5 llamadas en Opus, 320k de entrada. Con
  `/model sonnet` guardado como defecto, las siguientes sesiones arrancan ya en Sonnet.
- El primer commit de la bitácora («revisión en marcha») lo rechazó el `commit-msg` por falta de `Refs:`.
- El `pre-push` corrió el check completo (~3 min) sobre dos commits que solo tocan `docs/`. La primera pasada falló en
  `T58: el disco de $HOME…` (`panel.test.ts`) por su tope de 5 s, con la máquina a carga 45 por trabajo de otros repos
  (tests de `gimg`, una compilación de `gvade`); pasó al reintentarlo con carga 57. Apuntado en `pending.md`.
- Calidad: 0 hallazgos, 0 reintentos, CI en verde en `b99b56a`. Pruebas manuales: ninguna nueva (T83 solo toca tests y dos arreglos
  de lectura del Mod).

## Propuestas

**P1. El diff no se lee en la sesión si va a un revisor** (proyecto: `.claude/gw/gw-opt-tokens.md`; coste ~5 líneas; riesgo ninguno).
La sesión volcó el diff de código (4,8k tokens, 105k arrastrados, el 5 % de la entrada de este tramo) para decidir si era trivial,
y luego el revisor lo leyó entero. La decisión la da `review-scope.py --trivial` (su salida y `git diff --stat` bastan). Regla:
si `--trivial` sale en 1, solo `--stat` y el encargo; el diff lo lee el revisor.

**P2. Todo `git commit` lleva `Refs:` desde el primer intento** (proyecto: nota en `.claude/gw/gw-opt-tokens.md`; riesgo ninguno).
Es la segunda retro seguida con un rechazo del `commit-msg` por esto (1.4.0: cuatro; 1.4.2: uno). Cuesta una llamada y su
resultado. Regla: `Refs: <id>` y `Siguiente:` en el último párrafo de cada mensaje, también en los de solo bitácora o ledger.

**P3. La subida a una rama de trabajo con solo contenido no corre el check completo** (proyecto: `branchCheck` de `.claude/gw.json`,
hoy `full`; o, en general, al flujo). Un commit de bitácora tardó ~3 min en el `pre-push` y fue el que salió rojo por la carga. El CI
ya corre el check entero en cada push fuera de `main` (`ciOnPush`), así que el local repite lo mismo. Opciones: (a) `branchCheck:
related`, con el check completo solo en la subida a `main` o si cambia el entorno; (b) dejarlo y aceptar el coste.
Riesgo de (a): un rojo se ve en el CI 5-10 min después, no antes de subir. **Recomiendo (a)**; la decisión es de la persona porque
cambia lo que protege cada push. Si se prefiere no tocar la config del proyecto, va al flujo como propuesta general.

**P4. Barrido T84 (1.4.3), solo si la persona quiere una versión más:** subir el tope (o partir) `T58: el disco de $HOME…` de
`mod/hooks/panel.test.ts`, que depende de la carga como el de T57 que cerró T83. Del resto de `pending.md` sobre los scripts que tocó
esta versión (`register.tsx`: `esLectura` solo mira los hijos directos; el `/gvterm full`, que es una decisión de la persona, no un leve) no
hay un segundo leve en el mismo script: **no hay un script con dos o más leves abiertos**, y el barrido de un solo test no abre
versión propia (regla de «Reglas del proyecto»: va en la rama del siguiente cambio de producto). Recomiendo **aplazarlo**.

## Para Galivelop-workflow

- El `pre-push` podría saltar el check de una rama cuando todos los commits nuevos son contenido (`is-code.sh` ya lo sabe), en
  vez de depender de `branchCheck` (P3).
- `push.sh` imprime el motivo del rechazo del `pre-push` al final de su salida (hoy hay que buscarlo en el registro del check);
  el `push.log` de `git rev-parse --git-dir` es común a todas las ramas y un registro viejo de otra rama se puede leer como el actual.

## Sesión

Con todo subido y la bitácora al día, `/clear` antes de la siguiente tarea: el contexto largo es casi todo el gasto.
