<!-- galivelop-workflow v0.11.0 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/1.6.0` (desde `main` tras el PR #60) |
| **Fase / tarea** | 1.6: T88 con revisión en marcha (`6be3033...agent/T88-gvig`); T89 fusionada (`e301b68`, check aplazado); T67, T68, T69 y T87 implementadas; faltan las pruebas G14, G15, G16 y G17 en la Deck (`docs/pruebas-manuales.md`); Petición `P-80sr2p` sin Entrega (no bloquea); Q-294, Q-295, Q-296 y Q-297 sin responder (Q-294: `P-pead95` añade el icono del AppImage). T85: `P-vmtr1n` entregada (`gimg` v0.14.0, `gvig.status/1`) y cerrada; espera la Entrega de `P-k4f7q6`; `gimg` pasa a llamarse `gvig` y la orden instalada en la Deck falla (Q-297; hasta entonces la parte de `gimg` de G17 no se puede probar). Presupuesto de compactaciones: 1 |
| **Último punto estable** | 1.5.1 en `main` (PR #60, `adf1bed`), CI en verde en el PR, Windows incluido; tag `v1.5.1` publicado (2026-12-20) |
| **Siguiente paso** | T67: trozos A y B revisados, CI en verde (`4e7e884`); falta que la persona haga la prueba G14 en la Deck (`docs/pruebas-manuales.md`) y entonces cerrar T67 (`roadmap.py done T67`). T68: implementada, revisada y fusionada (`c218c60`), mod copiado a `~/.claude/mods/gvterm`; falta que la persona haga la prueba G15 en la Deck y entonces cerrarla (`roadmap.py done T68`). T69: falta que la persona haga la prueba G16 en la Deck y entonces cerrarla (`roadmap.py done T69`). T87: revisada y fusionada (`40ea72a`), mod copiado; falta la prueba G17 y entonces cerrarla (`roadmap.py done T87`). Paquetes de `v1.5.0` y `v1.5.1` comprobados (release con AppImage, `.deb`, `.exe` y sumas; CI en verde en los dos tags). `P-5ry4bt` abierta hasta su Entrega |
| **Check** | 1.5.1: CI en verde en el PR #60 (`0a7e597`), Windows incluido. `branchCheck` es `full` en la configuración del flujo |

## Para la próxima publicación

- T8: textos del glosario en el Mod; en pantalla lo mira la persona.
- T9: paleta Galivelop en el Mod; las dos, oscura y clara, las mira la persona.
- T18: Proyecto con el nombre del repo en una sesión abierta en un worktree; en pantalla lo mira la persona.
- T23: Modelos de IA locales en el Panel; con un Ollama real en pantalla lo mira la persona.
- T47: aviso del Instalador antes de sustituir un marketplace de carpeta; en pantalla lo mira la persona.
- T49: aviso de carpetas omitidas en la banda del Mod; en pantalla lo mira la persona.
- T53: aviso de carpetas que no contestan y error «No se sabe si el Mod está instalado» en la banda del Mod; en pantalla lo mira la persona.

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
