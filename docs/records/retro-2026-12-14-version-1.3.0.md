# Retro de la 1.3.0 (T58 Máquina, T59 Modelos de IA locales, T80 leves de `check_reviewed_pr`)

**Estado:** aprobada por la persona: P1 aplicada, P2 aplicada, P3 aprobada (T81 en el roadmap).

## Qué pasó

- Siete sesiones de trabajo, sin compactaciones; contexto medio de la principal entre 67k y 97k. No hay contexto largo
  que atacar: el gasto va con el número de llamadas.
- Tres tareas cerradas. Tokens y USD (`metrics.py quality --period week`): T59 13,5 M ($6,11), T58 10,5 M ($4,79),
  T80 6,8 M ($3,37).
- Revisiones por bloque: hallazgos en los cuatro trozos de pantalla y en T80, arreglados en la rama. Desde `a37deb1`
  solo hay documentación: la fase 1 no deja nada por revisar.
- Dos revisiones de trozos de pantalla encontraron lo mismo: algo que no se ve con poco ancho (`1c09df7`, `7cf633f`).
- Un worker dio G1-G3 por probadas sin verlas en la Deck; lo paró la revisión (`a37deb1`).
- Tras un `/clear`, dos sesiones volvieron a leer la bitácora entera o a trozos (~70k arrastrados cada una) pese a la
  regla de `gw-opt-tokens`: el paso 1 de `AGENTS.md` manda leerla y la contradice.
- La sesión de diseño de T59 (Opus) leyó `register.tsx` 9 veces a trozos (~320k arrastrados). La retro de la 1.2.5
  dijo que, si las lecturas repetidas volvían, serían una comprobación.

## Propuestas

- **P1 (proyecto, `CLAUDE.md`):** en «Solo para Claude Code»: el estado que imprime el gancho de inicio hace los pasos
  1 y 2 de «Al empezar cualquier sesión»; de la bitácora se lee solo la sección que falte. Ahorra ~70k por sesión.
  Riesgo: perder un matiz de la bitácora; el gancho ya imprime su tabla de estado entera.
- **P2 (proyecto, `.claude/gw/gw-orchestrate-dealer.md`):** un encargo que pinta en pantalla pide un test con poco
  ancho y sin filas, y dice que las pruebas manuales quedan `[-]` hasta que la persona las vea. Ahorra una vuelta de
  arreglo por trozo. Riesgo: ninguno.
- **P3 (proyecto, barrido):** T81 para la 1.3.1, con los leves abiertos de `mod/hooks/register.tsx` y sus tests que
  dejó este bloque en `pending.md`: T59 trozo A (Descarga entre 59 min y 1 h), T59 trozo B (test «sin modelos no hay
  fila»), T58 trozo B (los dos de la Máquina con 0 filas), T58 (prueba de humo de `LEER_MAQUINA`) y su observación (19
  `execve` cada 10 s).

## For Galivelop-workflow

- **W1:** un aviso cuando una sesión lee a trozos el mismo archivo grande por cuarta vez (`sed -n`, `Read` con
  `offset`). La regla escrita no ha bastado (retros de la 1.2.4 y 1.2.5).
- **W2:** el paso 1 de la plantilla de `AGENTS.md` («lee la bitácora») no cuenta con el estado que ya imprime el gancho
  de inicio tras un `/clear`.
