# 2026-12-05 · gw-orchestrate-dealer · e2b2a22 · T25

<!-- Campo commit (el tercero del título): `pending` hasta que el trabajo está en un commit; luego, su sha. -->

## Why

Revisión del paso 3 (primera mitad): ningún test cubría la carga de las tipografías y el test de marca dejaba pasar radios y colores de Skia y componentes de Freya.

## Alternatives

Un registro genérico compartido sobre `LaunchConfig` (se descartó: sus campos son privados y el `with_font` real quedaría sin test); dejarlo para el test de pantalla del paso 4 (se descartó: Freya permite cargarlas desde el componente raíz).

## Changed because

Las tipografías las carga `app` con `Platform::load_font`, con nombres propios (`GVTerm …`) para que ninguna fuente del sistema dé el test por bueno.
