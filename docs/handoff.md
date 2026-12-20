<!-- galivelop-workflow v0.11.0 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/1.5.0` (T62 y T63 ya fusionadas aquí) |
| **Fase / tarea** | 1.5.0: T62, T63, T64, T65, T66 y T84 hechas; revisiones de bloque cerradas hasta T66 (`67b8bc9`, leves en `pending.md`). Falta verlas en pantalla (pruebas manuales `[-]`: Buzón, cola de `grun`, `gimg serve --detach`, Vigilancia de `gvc`, programadas G9 con `/loop` o `CronCreate`, también uno durable). Fichas en `docs/tasks/`. T85 espera las Entregas de `P-vmtr1n` y `P-k4f7q6` (2026-12-20: ninguna). Presupuesto de compactaciones: 1 |
| **Último punto estable** | 1.4.2 en `main` (PR #58, `666117b`), CI en verde en el PR, Windows incluido |
| **Siguiente paso** | Fase 2 hecha: retro de la 1.5.0 decidida y aplicada (P1-P5; T86 en la 1.5.1). Pruebas manuales de la 1.5.0 hechas por el agente en tmux (2026-12-20): cola de `grun`, `gimg`, Vigilancia y G9 bien; Buzón bien con un `gvsd` falso en `~/.local/bin` (Petición y Aviso con título, id y `pending`, a 140 y 80 columnas; el real ya restaurado). Q-257: no era un fallo (a 140 columnas el Panel va a la derecha con ~62 columnas); el arreglo del worker, `43f8183` en `worktree-agent-a55f5547d25f0dd8a`, sin fusionar hasta Q-259; Q-258: mini a 80 a T86. Luego fase 3 y PR de la 1.5.0 si la persona lo confirma. `P-5ry4bt` abierta hasta su Entrega. Anteriores: B49, B50, Windows (T60 y T61) y los de la 1.3.x |
| **Check** | 1.4.2: CI en verde en el PR #58; paquetes de `v1.4.2` en verde. Rama 1.5.0: check en verde en `67b8bc9` (408 tests del mod, 187 de scripts). `branchCheck` es `full` en `.claude/gw.json` |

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
