<!-- galivelop-workflow v0.10.1 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/0.2.0`, creada desde `main` en `25b2005` (fusión de la 0.1.0) |
| **Fase / tarea** | 0.2 — Lenguaje y marca en el Mod: T8 hecha y fusionada (PR #12, `cb97767`); T9 empezada en `agent/T9-paleta-mod`, sin código, a la espera de Q-80 y Q-81; T16 y T17, sin empezar. Presupuesto de compactaciones: 0 (T9). Pendiente de la persona: el monograma real (Q-66; el icono «GVT» es provisional). Pendiente en T13: GNOME Terminal con `dconf` real, Windows Terminal en Windows, `claude.cmd` y los paquetes de la release `v0.1.0` en máquinas reales |
| **Último punto estable** | 0.1.0 en `main` (PR #11, `25b2005`) con tag `v0.1.0` y release preliminar (AppImage, deb, exe de Windows y `SHA256SUMS`; `paquetes.yml` en verde) |
| **Siguiente paso** | Con las respuestas a Q-80 y Q-81, implementar T9 en `agent/T9-paleta-mod` (subagente `sonnet medium`; incluye la tabla de colores del README) y PR a `version/0.2.0`; añadir `(T9)` bajo `## 0.2.0` en `CHANGELOG.md` |
| **Check** | verde en `1251137` (local con `check.sh` y CI del PR #12) |

## Para la próxima publicación

- T8: textos del glosario en el Mod; en pantalla lo mira la persona.

## Hecho (5 últimas)

1. 2026-12-04 — T8: ronda 1 de T2 en el Mod (textos, «sin subir» en ámbar, Tarea en curso solo con ids).
2. 2026-12-04 — 0.1.0 publicada: PR #11 a `main`, tag `v0.1.0` y release con los paquetes.
3. 2026-12-04 — T7: interfaz Tauri del Instalador, PR #10 a `version/0.1.0`.
4. 2026-12-04 — T6: núcleo del Instalador, PR #9 a `version/0.1.0`.
5. 2026-12-04 — T15: temperatura con `coretemp` y `radeon`, PR #8 a `version/0.1.0`.

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin validate mod`, `claude plugin test mod`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
