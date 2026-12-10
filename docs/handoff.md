<!-- galivelop-workflow v0.10.2 -->
# Bitácora (traspaso)

> Léela entera al empezar cualquier sesión. Lo que no está subido no existe: commit + push en cada punto estable,
> con esta bitácora actualizada en el mismo commit. El flujo nunca la sobrescribe una vez creada.

## Estado actual

| Campo | Valor |
|---|---|
| **Rama** | `version/1.0.9` (desde `main` con la 1.0.8, PR #40 `a2a5aa4`) |
| **Fase / tarea** | 1.0.9: T49 hecha en la rama ([spec](tasks/T49.md)), revisada (fase 1: SHIP WITH FIXES, 4 leves en pendientes). Presupuesto de compactaciones: 0. Imagen social del repo subida por la persona (comprobado con `gh api`, 2026-12-10) |
| **Último punto estable** | 1.0.8 en `main` (PR #40, `a2a5aa4`, fusionado con confirmación de la persona el 2026-12-10 y CI en verde), tag `v1.0.8` y release publicada (AppImage, deb, exe y `SHA256SUMS`; `paquetes.yml` en verde, run 48514580620) |
| **Siguiente paso** | Decidir con la persona: (1) quitar `scripts/medir_memoria.py` y su test (recomendado; 4 hallazgos de revisión sin corregir) y cerrar T50, y (2) desinstalar WezTerm (Flatpak de sistema `org.wezfurlong.wezterm`, estaba en marcha; ya estaba antes de las medidas). T50 parada por la persona (2026-12-10): se queda Konsole ([resultado](tasks/T50.md)); Kitty, Alacritty, Ghostty y freya-term ya borrados. Después, fase 2 de la 1.0.9 (`gw-opt-tokens` y `retro`, y presentarlas). La persona no ha visto ningún Tema en pantalla (respuesta del 2026-12-10): `themes/README.md` sigue siendo cierto. Pendiente de la persona: probar el AppImage en WSL (T46), D4-D5, C32 y ver en pantalla T9, T18, T23, T24, el aviso de T47 y el aviso de omitidas de T49 |
| **Check** | 1.0.8: CI del PR #40 en verde (`check` y `windows`) sobre `d8233f5` |

## Para la próxima publicación

- T8: textos del glosario en el Mod; en pantalla lo mira la persona.
- T9: paleta Galivelop en el Mod; las dos, oscura y clara, las mira la persona.
- T18: Proyecto con el nombre del repo en una sesión abierta en un worktree; en pantalla lo mira la persona.
- T23: Modelos de IA locales en el Panel; con un Ollama real en pantalla lo mira la persona.
- T47: aviso del Instalador antes de sustituir un marketplace de carpeta; en pantalla lo mira la persona.
- T49: aviso de carpetas omitidas en la banda del Mod; en pantalla lo mira la persona.

## Hecho (5 últimas)

1. 2026-12-09 — T40 hecha: piezas de P-pjh5mp (image-generator 09f8801) en installer/app/iconos/, comprobadas en deb, AppImage y NSIS (paquetes.yml run 48184577132: iconos, .ico incrustado en el exe, cabecera y lateral del NSIS); P-pjh5mp cerrada
2. 2026-12-08 — 2026-12-08: 1.0.6 en main (PR #37, aeaa1f5), tag v1.0.6; T40 pasa a la 1.0.7 (Q-163), T42 nueva (retro de la 1.0.6)
3. 2026-12-08 — GVSDealer montado (2026-12-08): skills `gvsd-inbox` y `gvsd-send`, suscrito a `galivelop-workflow`, Anuncio de la 1.0.5 (N-a97gmz)
4. 2026-12-08 — 1.0.5 en main (PR #36, 0c0d045), tag v1.0.5 y release: T38 (leves de limpiar.py; check_changelog compara la versión de Cargo.toml y plugin.json con la rama), Q-153 (miniNoPuesto nuevo), flujo v0.10.2, retro (test_main_al_final.py) y GVSDealer activo.
5. 2026-12-08 — 1.0.4 en main (PR #34 c67ee72 y #35 f1bc3b5), tag v1.0.4 y release: T36 (Mod puesto a mano), T37 (barrido de limpiar.py) y R1 de la retro (check_changelog en ramas de arreglos).

## Pendiente

Lo pendiente está en [`docs/records/pending.md`](records/pending.md); se añade y se quita allí.

## Comprobar el estado

- Últimos commits: `git fetch origin <rama> && git log --oneline -5 origin/<rama>`.
- El check: `claude plugin validate .`, `claude plugin validate mod`, `claude plugin test mod`.
- Flujo bien montado: `python3 .claude/gw/scripts/doctor.py`.
- Estado de la bitácora tal como lo recibe una sesión nueva: `python3 .claude/gw/scripts/recover.py --state`.
