# Retro de T3 y cierre de la 0.0.0 (2026-12-04)

**Estado:** aprobada entera (Q-43): P2 aplicada; P1 aprobada para T4 (apuntada en `docs/records/pending.md`); P3 aprobada, la hace la persona en el cliente; F1 aprobada para Galivelop-workflow (la recoge `gw-harvest`).

## Medida (`gw-opt-tokens`)

Sesión principal de T3 (Opus): 37 llamadas, contexto medio 73k (techo 91k, corte 160k), 2,71 M de entrada (98 % de
caché), arranque fijo de 23k por llamada (31 %). Un subagente `Explore` (Haiku): 6 llamadas, 0,31 M. Total 3,02 M.
Compactaciones: 0 de 1. La revisión previa a `main` fue en sesión (diff trivial), sin subagente.

El gasto está sano. Lo más arrastrado son las lecturas de `docs/questions.md` (7 veces, 57k).

Desviaciones de alcance (`task.py deviations`): ninguna.

## Hallazgos

- `AGENTS.md` siguió diciendo «cuando T3 la escriba» con T3 cerrada; lo cazó la revisión.
- El roadmap exige una entrada en `CHANGELOG.md` por versión y el archivo no existía; lo cazó la revisión.
- La bitácora no recogía T2 ni T3 en «Hecho».
- Tras fusionar el PR #3 en `version/0.0.0`, el commit que lo apunta en la bitácora quedó solo en la rama de trabajo.

## Propuestas para este proyecto

- **P1. Comprobar el `CHANGELOG.md` en el check:** en una rama `version/X.Y.0`, o en el PR de ella a `main`, falla si
  falta `## X.Y.Z`. Es mecánico. Coste: un script corto con su test, en T4, que ya toca la estructura del repo.
  Riesgo: ninguno.
- **P2. Leer las preguntas con `questions.py list --all --refs T<n>`,** no con `Read` ni `grep` sobre
  `docs/questions.md` (crece en cada tarea). Una línea en `.claude/gw/gw-opt-tokens.md`. Riesgo: una decisión de otra
  tarea no se ve; el glosario, los ADR y el roadmap ya recogen las que siguen en vigor.
- **P3. Desconectar en este proyecto los conectores que no se usan** (Claude Docs, artifacts; lo hace la persona en el
  cliente): el arranque fijo es el 31 % del gasto. El ahorro se mide en la siguiente retro. Riesgo: reconectar cuando
  se quiera publicar un documento.

## For Galivelop-workflow

- **F1. Ramas de versión.** El flujo solo conoce `protectedBranch`; con rama de trabajo → versión → `main`, apuntar la
  fusión en la bitácora deja un commit suelto en la rama de trabajo. Propuesta: el último commit antes del PR deja
  escrito el siguiente paso «tras fusionar», y no se hace commit posterior.

## Barrido de leves

Ningún script tiene dos o más leves abiertos en `docs/records/pending.md`: no se propone barrido.
