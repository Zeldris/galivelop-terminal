<!-- galivelop-workflow v0.11.0 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/1.5.1` (desde `main` tras el PR #59) |
| **Fase / tarea** | 1.5.1: T86 (barrido de los leves de T65 y T66 y el mini a 80 columnas): los 9 puntos arreglados con su test rojo; la persona dio por bueno el mini a 80 columnas. Revisión de fase 1 hecha: 1 medio arreglado (d6b618e, `encajeCron` con zona inyectada), 4 leves y 1 observación en `pending.md`. T85 espera las Entregas de `P-vmtr1n` y `P-k4f7q6`. Presupuesto de compactaciones: 1 |
| **Último punto estable** | 1.5.0 en `main` (PR #59, `2fb5912`), CI en verde en el PR, Windows incluido; tag `v1.5.0` publicado (2026-12-20) |
| **Siguiente paso** | Cierre de la 1.5.1, fase 2: `gw-opt-tokens` aplicado (Q-260, Q-261); retro escrita (`docs/records/retro-2026-12-20-version-1.5.1.md`) y presentada, Q-262 a Q-264 sin contestar: al contestar, aplicar y escribir la línea **Estado** (presentar a la persona); después fase 3 (`reviewed.sh`) y PR a `main`. Paquetes de `v1.5.0` por comprobar con `ci-status.py`. `P-5ry4bt` abierta hasta su Entrega |
| **Check** | 1.5.1: check completo en verde en local en d6b618e; CI en verde en de7c559. 1.5.0: CI en verde en el PR #59 (`51dc949`). `branchCheck` es `full` en `.claude/gw.json` |

## Para la próxima publicación

- T8: textos del glosario en el Mod; en pantalla lo mira la persona.
- T9: paleta Galivelop en el Mod; las dos, oscura y clara, las mira la persona.
- T18: Proyecto con el nombre del repo en una sesión abierta en un worktree; en pantalla lo mira la persona.
- T23: Modelos de IA locales en el Panel; con un Ollama real en pantalla lo mira la persona.
- T47: aviso del Instalador antes de sustituir un marketplace de carpeta; en pantalla lo mira la persona.
- T49: aviso de carpetas omitidas en la banda del Mod; en pantalla lo mira la persona.
- T53: aviso de carpetas que no contestan y error «No se sabe si el Mod está instalado» en la banda del Mod; en pantalla lo mira la persona.

## Hecho (5 últimas)

1. 2026-12-20 — 1.5.0 en main (PR #59, 2fb5912), tag v1.5.0: T62-T66 y T84 (Ecosistema Galivelop) y retro aplicada (P1-P5; T86 en la 1.5.1)
2. 2026-12-17 — 1.4.2 en main (PR #58, 666117b), tag v1.4.2: T83 (barrido de apuntes del Mod) y retro aplicada (P1-P3; P4 aplazada)
3. 2026-12-16 — 1.4.1 en main (PR #57, d69fbe6), tag v1.4.1 y release: T82 (barrido de los procesos), flujo v0.11.0 y retro aplicada (T83 en la 1.4.2)
4. 2026-12-16 — 1.4.0 en main (PR #56, 48404e1), tag v1.4.0 y release: T60 y T61 (procesos en segundo plano) y retro aplicada (T82 en la 1.4.1)
5. 2026-12-14 — 1.3.0 en main (PR #54, eb423f3): T58 (Máquina), T59 (Modelos de IA locales), T80 (check_reviewed_pr) y retro aplicada (T81 en la 1.3.1)

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin validate mod`, `claude plugin test mod`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
