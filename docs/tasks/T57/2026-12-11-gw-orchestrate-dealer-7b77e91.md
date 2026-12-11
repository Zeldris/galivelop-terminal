# 2026-12-11 · gw-orchestrate-dealer · pending · T57

<!-- Campo commit (el tercero del título): `pending` hasta que el trabajo está en un commit; luego, su sha. -->

## Why

Trozo A de T57: las cinco Vistas del Panel con su fila de botones, `/gvterm <vista>`, el contenido y la altura de cada una (la General, de momento, el Panel entero).

## Alternatives

Guardar la Vista en `$.state` (átomo): pedía declarar la clave en `mod/types/index.d.ts`, fuera del encargo; queda en una variable del Mod que `session.start` reinicia.

## Changed because

La fila de botones suma una fila a la altura de todas las Vistas (tests de `pane` y `segundo-plano` ajustados).
