<!-- galivelop-workflow v0.11.0 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/1.6.0` (desde `main` tras el PR #60) |
| **Fase / tarea** | 1.6: T67, T68, T69, T87 y T89 hechas (G14 a G18 vistas en la Deck). T88 implementada; G19 y la parte de `gvig` de G17 esperan a tener `gvig` instalado y no frenan la 1.6 (la persona, 2026-12-22; `pending.md`). Petición `P-80sr2p` sin Entrega (no bloquea). `P-pead95` entregada (`e301b68`); la cierra su Origen. T85 espera la Entrega de `P-k4f7q6` (`P-vmtr1n` cerrada). `P-5ry4bt` abierta hasta su Entrega. `P-f1rq4g` aceptada: T92 en la 1.7. Presupuesto de compactaciones: 1 |
| **Último punto estable** | 1.5.1 en `main` (PR #60, `adf1bed`), CI en verde en el PR, Windows incluido; tag `v1.5.1` publicado (2026-12-20) |
| **Siguiente paso** | Fases 1 y 2 de la 1.6.0 cerradas: revisión de `d2ed9a4..76ba890` en `SHIP` y retro decidida (Q-300 a Q-303) y aplicada; T91 en la 1.7. Revisión de `46714c8..7820a43`: solo leves, uno corregido y tres en `pending.md` (2026-12-22). Marca de revisión en `5dd3606` y PR #61 a `main` abierto. Falta: CI en verde, fusión y tag `v1.6.0`, ya confirmados por la persona (Q-304) |
| **Check** | 1.5.1: CI en verde en el PR #60 (`0a7e597`), Windows incluido. `branchCheck` es `full` en la configuración del flujo |

## Para la próxima publicación

- T8: textos del glosario en el Mod; en pantalla lo mira la persona.
- T9: paleta Galivelop en el Mod; las dos, oscura y clara, las mira la persona.
- T18: Proyecto con el nombre del repo en una sesión abierta en un worktree; en pantalla lo mira la persona.
- T23: Modelos de IA locales en el Panel; con un Ollama real en pantalla lo mira la persona.
- T47: aviso del Instalador antes de sustituir un marketplace de carpeta; en pantalla lo mira la persona.
- T49: aviso de carpetas omitidas en la banda del Mod; en pantalla lo mira la persona.
- T53: aviso de carpetas que no contestan y error «No se sabe si el Mod está instalado» en la banda del Mod; en pantalla lo mira la persona.

- A-b7j4xv: Aviso de galivelop-runtime (2026-12-21), `grun` pasa a `gvrun` sin alias; fila T90 en la 1.7 (Q-298 b), se hace cuando `gvrun` esté en `main`.
- T67 (2026-12-22, Q-299 a): la Vista Máquina lleva una línea en blanco antes de cada gráfica, también la primera, para que la VRAM no se pegue a la gráfica de RAM; sin ver en pantalla, lo mira la persona en G14.
- T67 (2026-12-22): las muestras en disco guardaban la línea de órdenes de algunos procesos (rutas y URLs); ahora solo el nombre corto. Borrados en la Deck los `muestras/*.jsonl` de sesiones cerradas (con el sí de la persona); los de las 8 sesiones abiertas ese día conservan nombres antiguos y se borran cuando se cierren.

## Hecho (5 últimas)

1. 2026-12-21 — 1.6: T67 A y B (muestras y gráficas), T68 y T69 (resumen al disco, fila Hoy y Petición `P-80sr2p`) hechos; hallazgos leves en pending.md
2. 2026-12-20 — 1.5.1 en main (PR #60, adf1bed), tag v1.5.1: T86 (leves de T65 y T66, mini a 80 columnas) y retro aplicada (P1-P3; T87 en la 1.6)
3. 2026-12-20 — 1.5.0 en main (PR #59, 2fb5912), tag v1.5.0: T62-T66 y T84 (Ecosistema Galivelop) y retro aplicada (P1-P5; T86 en la 1.5.1)
4. 2026-12-17 — 1.4.2 en main (PR #58, 666117b), tag v1.4.2: T83 (barrido de apuntes del Mod) y retro aplicada (P1-P3; P4 aplazada)
5. 2026-12-16 — 1.4.1 en main (PR #57, d69fbe6), tag v1.4.1 y release: T82 (barrido de los procesos), flujo v0.11.0 y retro aplicada (T83 en la 1.4.2)

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin validate mod`, `claude plugin test mod`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
