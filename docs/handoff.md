<!-- galivelop-workflow v0.10.2 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/1.3.0` (desde `origin/main` más `version/1.2.5`) |
| **Fase / tarea** | 1.3.0: T58, T80 y T59 cerradas (T59: trozos A `880db17` y B `8c587ba`, revisados y arreglados; G1-G3 quedan `[-]` hasta verlos en la Deck). No queda ninguna fila de la 1.3.0; falta la revisión previa a `main`. Q-223 a Q-225 contestadas. Presupuesto de compactaciones: 1 (van 1). `v1.2.5` publicada (Q-215) |
| **Último punto estable** | 1.2.5 en `main` (PR #53, `e100a05`, CI en verde y confirmación de la persona) |
| **Siguiente paso** | Fase 1 de la 1.3.0 hecha (sin código desde la última revisión de bloque, `a37deb1`). Retro aplicada (`docs/records/retro-2026-12-14-version-1.3.0.md`; T81 en la 1.3.1). Falta `reviewed.sh` y el PR. A `main` solo con confirmación de la persona. Pendiente de la persona: ver en la Deck G1-G3 (T59: tabla de modelos, fila «IA local» e `IA n`). Pendiente de la persona: ver G8 en la Deck (T58: Vista Máquina, fila de la General y mini). Pendiente de la persona: ver T28 en pantalla, AppImage en WSL (T46), D4-D5, C32 y ver en pantalla T9, T18, T23, T24, T47, T49, T53, las filas de grun de T41, la vista «Ayuda» de T44 y los botones de Sesión y Máquina de T75 |
| **Check** | 1.3.0: check completo en verde en local sobre el merge del trozo B de T59 (`8c587ba`) |

## Para la próxima publicación

- T8: textos del glosario en el Mod; en pantalla lo mira la persona.
- T9: paleta Galivelop en el Mod; las dos, oscura y clara, las mira la persona.
- T18: Proyecto con el nombre del repo en una sesión abierta en un worktree; en pantalla lo mira la persona.
- T23: Modelos de IA locales en el Panel; con un Ollama real en pantalla lo mira la persona.
- T47: aviso del Instalador antes de sustituir un marketplace de carpeta; en pantalla lo mira la persona.
- T49: aviso de carpetas omitidas en la banda del Mod; en pantalla lo mira la persona.
- T53: aviso de carpetas que no contestan y error «No se sabe si el Mod está instalado» en la banda del Mod; en pantalla lo mira la persona.

## Hecho (5 últimas)

1. 2026-12-13 — 1.2.3 en main (PR #51, c8fd430), tag v1.2.3 y release: T77 (leves de panel.test.ts) y retro aplicada (T78 en la 1.2.4)
2. 2026-12-13 — 1.2.1 en main (PR #49, 704b555), tag v1.2.1: T75 (barrido de register.tsx) y retro aplicada (T76 en la 1.2.2)
3. 2026-12-11 — 1.1.0 en main (PR #45, b3dfd4c), tag v1.1.0 y release: T44 (vista Ayuda), T41 (grun status) y retro aplicada (T54 en la 1.1.1)
4. 2026-12-10 — 1.0.12 en main (PR #44, 8a9b6ec), tag v1.0.12 y release: T53 (carpetas sin respuesta a la vista y traducidas) y retro aplicada (P1)
5. 2026-12-10 — 1.0.11 en main (PR #43, 986f61b), tag v1.0.11 y release: T52 (errores del Mod) y retro aplicada (T53 en la 1.0.12)

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin validate mod`, `claude plugin test mod`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
