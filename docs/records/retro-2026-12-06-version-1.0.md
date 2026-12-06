# Retro del cierre de la 1.0.0

**Fecha:** 2026-12-06 · **Rama:** `version/1.0.0` · **Antes de:** PR #29 a `main`

**Status:** aprobada por la persona el 2026-12-06 (sigue las recomendaciones); P1 a P3 aplicadas: P1 como T27 en la 1.1 del roadmap, P2 y P3 en `.claude/gw/gw-opt-tokens.md`.

## Medidas (gw-opt-tokens)

- Última sesión (T26/T13/cierre, sin compactaciones): 35 llamadas, todas en Sonnet, contexto medio 73k (suelo 47k, techo
  89k), 2,56 M de entrada, 97 % de caché. Arranque fijo ~24k por llamada (33 %). Sin proposiciones de gasto.
- Único coste visible: `docs/tasks/T25.md` leído 2 veces (123k arrastrados) y lecturas sueltas de
  `~/.cargo/registry` (mundy, freya-winit) para una sola API.

## Candidatos

- **P1 · Barrido de leves (proyecto).** `pending.md` tiene 124 entradas, 74 «leve». Ningún script reúne 2 o más de
  forma clara salvo los de pantalla del Instalador (`tema.rs`, `marca.rs`, `disposicion.rs`, 3 cada uno). Propongo una
  tarea **T27** para la 1.1 que limpie los leves de esos tres archivos; la persona elige cuáles entran.
- **P2 · Lectura de fichas (proyecto, navegación).** Leer `docs/tasks/T25.md` por rangos con `sed` repitió contexto.
  Pauta: `roadmap.py show T<n>` primero y la ficha solo por la sección que toque. Va a `.claude/gw/gw-opt-tokens.md`.
- **P3 · Dependencias externas (proyecto, navegación).** Para una API de un crate (p. ej. `mundy`), anotar en la ficha
  de la tarea la ruta y las líneas que importan, para que la siguiente sesión no las rebusque en `~/.cargo/registry`.

## Para Galivelop-workflow

- Nada nuevo en esta pasada.
