<!-- galivelop-workflow v0.11.0 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/1.7.0` (desde `main` tras el PR #61) |
| **Fase / tarea** | 1.7 sin empezar: T70, T71, T72, T90 (espera a `gvrun` en `main` de galivelop-runtime), T91 y T92 (Petición `P-f1rq4g`, aceptada). De la 1.6 queda T88: implementada y publicada; G19 y la parte de `gvig` de G17 esperan a tener `gvig` instalado (`pending.md`). Petición `P-80sr2p` sin Entrega (no bloquea). `P-pead95` entregada (`e301b68`); la cierra su Origen. T85 espera la Entrega de `P-k4f7q6` (`P-vmtr1n` cerrada). `P-5ry4bt` abierta hasta su Entrega. Presupuesto de compactaciones: 1 |
| **Último punto estable** | 1.6.0 en `main` (PR #61, `43a648b`), CI en verde en el PR, Windows incluido; tag `v1.6.0` publicado (2026-12-22) |
| **Siguiente paso** | T91: puntos 1 a 9 fusionados y revisados (`db5db3b`, `a2628dd`) y copiados al Mod instalado. Queda el trozo C (Q-306 a: mirar por qué tardan los tests del Mod y margen común de 30 s), en un `gw-worker`; luego check completo (`merge-branch.sh` sin `--defer-check`), `roadmap.py done T91` y push normal. Pruebas en pantalla de los puntos 1, 3, 5 y 6, pendientes de la persona. Después, T92 |
| **Check** | 1.7: `version/1.7.0` subida como `WIP:` sin check completo (2026-12-22): con carga de 60 a 75 por otras sesiones, `claude plugin test mod` agota los 5 s (último intento sobre `08bbf2d`: 503 en verde, 6 por tiempo). Pasarlo con la máquina libre. 1.6.0: CI en verde en el PR #61 |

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

1. 2026-12-22 — 1.6.0 en main (PR #61, 43a648b), tag v1.6.0: T67, T68, T69, T87, T88 y T89 (historial, avisos y resumen por sesión) y retro aplicada (P1, P2 y P5; P3 y P4 como T91 en la 1.7)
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
