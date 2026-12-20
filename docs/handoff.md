<!-- galivelop-workflow v0.11.0 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/1.5.0` (T62 y T63 ya fusionadas aquí) |
| **Fase / tarea** | T62, T63 y T84 hechas (falta verlas en pantalla con `gvsd` y `grun` reales). T64 hecha (`gimg serve --status` en Ecosistema y General), falta verla en pantalla con `gimg serve --detach` real; ficha `docs/tasks/T64.md`; Peticiones `P-vmtr1n` (gimg) y `P-k4f7q6` (gvoice) abiertas para T85. **T65 hecha** (Vigilancia de `gvc` en Ecosistema y General, `leerVigilancia`, lectura incremental con `sh -c`), falta verla en pantalla con un `gvc` real (prueba manual `[-]`); ficha `docs/tasks/T65.md`; Petición `P-5ry4bt` (developer, `gvc.watch/1`) y Aviso `A-017kmc` (watch) enviados. **T66 hecha** (próxima ejecución de las tareas programadas, G9: `encajeCron`, avance de `salta`, `CronList`, `session_crons`, formato a más de 24 h, hora en el mini), falta verla en pantalla con un `/loop` o un `CronCreate` real (G9 `[-]`); ficha `docs/tasks/T66.md`. T85 sigue esperando las Entregas (2026-12-20: ninguna). Compaction budget: 1 |
| **Último punto estable** | 1.4.2 en `main` (PR #58, `666117b`), CI en verde en el PR, Windows incluido |
| **Siguiente paso** | Revisión de bloque de T66 **en marcha** (`gw-reviewer` Sonnet, rango `d327d3f..b6a07b4`: tras un `/clear`, esperar su aviso y no relanzarla), luego sus arreglos y fase 2 antes de `main` (con la persona). Revisiones de bloque T62-T64 y T65 cerradas (leves en `pending.md`). `P-5ry4bt` sigue abierta hasta su Entrega (cerrarla al comprobarla). Pendiente: ver en pantalla las programadas (T66, G9); ver en pantalla la Vigilancia (T65); ver en pantalla `gimg` (T64); ver en pantalla el Buzón (T62) y la cola de `grun` (T63); cerrar `P-vmtr1n` y `P-k4f7q6` al comprobar sus Entregas. Anteriores: B49, B50, Windows (T60 y T61) y los de la 1.3.x |
| **Check** | 1.4.2: CI en verde en el PR #58; paquetes de `v1.4.2` en verde (AppImage, deb, exe y SHA256SUMS). `branchCheck` es `related`, pero `relatedTests` está vacío y el `pre-push` corre igual el check completo: rellenarlo o volver a `full` |

## Para la próxima publicación

- T8: textos del glosario en el Mod; en pantalla lo mira la persona.
- T9: paleta Galivelop en el Mod; las dos, oscura y clara, las mira la persona.
- T18: Proyecto con el nombre del repo en una sesión abierta en un worktree; en pantalla lo mira la persona.
- T23: Modelos de IA locales en el Panel; con un Ollama real en pantalla lo mira la persona.
- T47: aviso del Instalador antes de sustituir un marketplace de carpeta; en pantalla lo mira la persona.
- T49: aviso de carpetas omitidas en la banda del Mod; en pantalla lo mira la persona.
- T53: aviso de carpetas que no contestan y error «No se sabe si el Mod está instalado» en la banda del Mod; en pantalla lo mira la persona.

## Hecho (5 últimas)

1. 2026-12-17 — 1.4.2 en main (PR #58, 666117b), tag v1.4.2: T83 (barrido de apuntes del Mod) y retro aplicada (P1-P3; P4 aplazada)
2. 2026-12-16 — 1.4.1 en main (PR #57, d69fbe6), tag v1.4.1 y release: T82 (barrido de los procesos), flujo v0.11.0 y retro aplicada (T83 en la 1.4.2)
3. 2026-12-16 — 1.4.0 en main (PR #56, 48404e1), tag v1.4.0 y release: T60 y T61 (procesos en segundo plano) y retro aplicada (T82 en la 1.4.1)
4. 2026-12-14 — 1.3.0 en main (PR #54, eb423f3): T58 (Máquina), T59 (Modelos de IA locales), T80 (check_reviewed_pr) y retro aplicada (T81 en la 1.3.1)
5. 2026-12-13 — 1.2.3 en main (PR #51, c8fd430), tag v1.2.3 y release: T77 (leves de panel.test.ts) y retro aplicada (T78 en la 1.2.4)

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin validate mod`, `claude plugin test mod`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
