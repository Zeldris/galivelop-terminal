# 2026-12-11 · gw-orchestrate-dealer · pending · T41

<!-- Campo commit (el tercero del título): `pending` hasta que el trabajo está en un commit; luego, su sha. -->

## Why

Para entender por qué espera un Modelo de IA local, la Tabla tiene que decir quién tiene la GPU y la CPU; la única fuente con ese dato es `grun status`.

## Alternatives

Sondear grun dentro de `sondearIA` junto a los servidores: descartado, grun puede tardar 5 s y retrasaría las filas de los modelos. Guardar lo leído en `$.state`: descartado, es detección y se vuelve a leer en 10 s.

## Changed because

La ficha de T41 (Q-171 y Q-172).
