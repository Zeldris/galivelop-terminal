# Questions

Questions for the user, one entry each; `python3 .claude/gw/scripts/questions.py` reads and rewrites this
file (format: header of scripts/questions.py). Answer by number: `questions.py answer "5. a, 6. ok"`.

## Q-1
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: Alcance de T2: ¿solo glosario y ADR, y los cambios de código a tareas nuevas?
- Recommendation: Sí: T2 solo escribe glosario y ADR; cada cambio de código que salga se apunta como tarea nueva (T3…) con su test
- Answer: ok
- Answered: 2026-12-03

## Q-2
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: ¿Un solo contexto, glosario en castellano con el texto inglés de pantalla?
- Recommendation: Sí: un solo contexto, GLOSSARY.md en castellano y, en cada término que se ve en pantalla, su texto en inglés
- Answer: ok
- Answered: 2026-12-03

## Q-3
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: ¿languages.code pasa a es para casar con register.tsx?
- Recommendation: Sí: languages.code pasa a es; los nombres que vienen de la API de Claude Code siguen en inglés
- Answer: ok
- Answered: 2026-12-03

## Q-4
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: ¿Mod es el producto y plugin solo el empaquetado?
- Recommendation: Sí: «mod» es el producto; «plugin» solo para el empaquetado y las órdenes claude plugin
- Answer: ok
- Answered: 2026-12-03

## Q-5
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: ¿Nombres canónicos de las superficies?
- Recommendation: Sí: Línea de estado, Panel, Tabla de subagentes, Etiqueta de herramienta, Recuadro (de confirmación o de pregunta) y Aviso; se evitan pie, pane y toast
- Answer: ok
- Answered: 2026-12-03

## Q-6
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: ¿Estado frente a Nivel en los colores?
- Recommendation: Sí: dos conceptos, Estado (color e icono) y Nivel (color por umbral, sin icono), con el amarillo como atención en los dos; los colores de las etiquetas no significan nada
- Answer: ok
- Answered: 2026-12-03

## Q-7
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: ¿«Sin subir» en amarillo en vez de rojo?
- Recommendation: Sí: «sin subir» pasa a amarillo (atención); el rojo queda para fallos y peligro
- Answer: ok
- Answered: 2026-12-03

## Q-8
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: ¿Recuadros de confirmación y de pregunta en amarillo?
- Recommendation: Sí: los dos recuadros en amarillo (atención), como hace hoy el código; se corrigen los comentarios que dicen naranja y morado
- Answer: ok
- Answered: 2026-12-03

## Q-9
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: ¿«Listo» deja de servir para dos cosas?
- Recommendation: Sí: el subagente acabado dice «terminado/done» y la sesión libre sigue diciendo «lista/ready»
- Answer: ok
- Answered: 2026-12-03

## Q-10
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: ¿La tarea en curso solo acepta ids de tarea?
- Recommendation: Sí: Tarea = id de letras y número; el ámbito del último commit cuenta solo si tiene esa forma
- Answer: ok
- Answered: 2026-12-03

## Q-11
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: ¿Coste frente a Límite de gasto?
- Recommendation: Sí: Coste = dólares gastados; Límite de gasto = el tope de la cuenta; el rótulo Gasto/Spend pasa a Coste/Cost
- Answer: ok
- Answered: 2026-12-03

## Q-12
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: ¿La raíz del repo sigue siendo el mod, con ADR?
- Recommendation: Sí: la raíz del repo sigue siendo el mod y se apunta en un ADR, con la consecuencia de que el flujo viaja en la instalación
- Answer: ok
- Answered: 2026-12-03

## Q-13
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: ¿EQUIPO pasa a MÁQUINA?
- Recommendation: Sí: la columna EQUIPO pasa a MÁQUINA, igual que MACHINE en inglés
- Answer: ok
- Answered: 2026-12-03

## Q-14
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: ¿Qué es una «terminal» para el instalador?
- Recommendation: Sí: el mod se instala una vez por usuario en Claude Code; el instalador detecta los emuladores de terminal y aplica el tema Galivelop en los que marques
- Answer: ok
- Answered: 2026-12-03

## Q-15
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: ¿El instalador es una app de escritorio Tauri?
- Recommendation: Sí: aplicación de escritorio con Tauri v2 (Rust + React), como Instalador-WMF-Tarkor
- Answer: ok
- Answered: 2026-12-03

## Q-16
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: ¿Linux y Windows en la v1?
- Recommendation: Sí: Linux y Windows en la v1; macOS después
- Answer: ok
- Answered: 2026-12-03

## Q-17
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: ¿Cómo instala y actualiza el instalador el mod?
- Recommendation: Sí: el instalador instala y actualiza el mod con la CLI de Claude Code desde el marketplace de GitHub y muestra la versión instalada frente a la última publicada
- Answer: ok
- Answered: 2026-12-03

## Q-18
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: ¿Repo partido en mod/, installer/ y themes/? (revisa Q-12)
- Recommendation: Sí: repo con mod/, installer/ y themes/; el marketplace apunta a ./mod y Q-12 queda como ADR de ese reparto
- Answer: ok
- Answered: 2026-12-03

## Q-19
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: ¿Nombre y monograma de producto?
- Recommendation: Sí: Galivelop Terminal como nombre, GVTerm como corto y GT como monograma
- Answer: ok
- Answered: 2026-12-03

## Q-20
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: ¿Paleta: familia Galivelop con excepciones de estado?
- Recommendation: Sí: familia del Portal más un acento propio; verde y ámbar de estado como excepción de terminal, siempre con icono
- Answer: ok
- Answered: 2026-12-03

## Q-21
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: ¿Acento propio de GVTerm?
- Recommendation: Sí: índigo (#6C5CE7, hondo #5341c9) para títulos y modelo
- Answer: ok
- Answered: 2026-12-03

## Q-22
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: ¿Dónde vive la marca del repo?
- Recommendation: Sí: docs/marca.md corta, que remite al Portal; la ficha en galivelop-image-generator se hace desde ese repo
- Answer: ok
- Answered: 2026-12-03

## Q-23
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: ¿Una sola Tabla de trabajo en segundo plano?
- Recommendation: Sí: la Tabla de subagentes pasa a Tabla de trabajo en segundo plano, con subagentes, shells, monitores, workflows y programados
- Answer: ok
- Answered: 2026-12-03

## Q-24
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: ¿La Línea de estado dice qué se espera?
- Recommendation: Sí: la Línea de estado dice qué se espera (permiso, pregunta, trabajo en segundo plano, límite) cuando la sesión no trabaja
- Answer: ok
- Answered: 2026-12-03

## Q-25
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: ¿Registro propio de shells y monitores, con desconocido?
- Recommendation: Sí: registro propio a partir de llamadas a herramientas y notificaciones; lo que no se sabe sale como desconocido, nunca inventado
- Answer: ok
- Answered: 2026-12-03

## Q-26
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: ¿Columna FLUJO en el Panel?
- Recommendation: Sí: columna FLUJO solo si el repo tiene el flujo: siguiente paso, preguntas abiertas, compactaciones frente a presupuesto, revisión pendiente y modos, leídos de archivos sin lanzar scripts
- Answer: ok
- Answered: 2026-12-03

## Q-27
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: ¿Versiones y tareas del roadmap?
- Recommendation: Sí: 0.4.0 Instalador (T1, T2, T3 marca, T4 reparto del repo, T5 temas, T6 núcleo del Instalador, T7 interfaz del Instalador); 0.5.0 Lenguaje y marca en el mod (T8 ronda 1 en código, T9 paleta Galivelop); 0.6.0 Saber qué se espera (T10 Tabla de trabajo en segundo plano, T11 Espera en la Línea de estado, T12 Columna FLUJO)
- Answer: ok, con versiones desde la 0.0.0 y el MVP como 1.0.0 (ver ronda 4)
- Answered: 2026-12-03

## Q-28
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: ¿Regla de versiones del roadmap?
- Recommendation: Sí: semver desde la 0.3.0 actual; cada bloque sube el menor y los arreglos el parche; roadmap solo en castellano
- Answer: ok, salvo el punto de partida: 0.0.0 y MVP 1.0.0 como en los demás repos
- Answered: 2026-12-03

## Q-29
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: ¿Emuladores con Tema de terminal en la v1?
- Recommendation: Sí: Konsole, Kitty, Alacritty, Ghostty y GNOME Terminal en Linux, y Windows Terminal en Windows
- Answer: ok
- Answered: 2026-12-03

## Q-30
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: ¿Sección Ideas en el roadmap?
- Recommendation: Sí: sección Ideas al final del roadmap, sin versión ni id, para las mejoras que vayan saliendo
- Answer: ok
- Answered: 2026-12-03

## Q-31
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: ¿Reparto de tareas en versiones de 0.0 a 1.0?
- Recommendation: Sí: 0.0 Diseño (T1, T2, T3; no se publica); 0.1 Instalador (T4 reparto, T5 temas, T6 núcleo, T7 interfaz); 0.2 Lenguaje y marca en el mod (T8, T9); 0.3 Saber qué se espera (T10, T11, T12); 1.0 MVP (T13 prueba en Linux y Windows reales, T14 publicación: README, CHANGELOG y release)
- Answer: ok
- Answered: 2026-12-03

## Q-32
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: ¿Qué pasa con la 0.3.0 que ya existe?
- Recommendation: Sí: plugin.json vuelve a 0.0.0 y los zips 0.2.0-0.3.0 salen de dist/ (quedan en el historial de git); quien tenga instalada la 0.3.0 reinstala con el Instalador, como ya pide ADR 0001
- Answer: ok
- Answered: 2026-12-03

## Q-33
- Refs: T2
- Status: answered
- Asked: 2026-12-03
- Question: ¿Regla de versiones como galivelop-evaluator?
- Recommendation: Sí: semver como galivelop-evaluator: en 0.x lo que rompe sube la menor; CHANGELOG.md por versión, rama version/X.Y.0 con un solo PR a main y tag vX.Y.Z
- Answer: ok
- Answered: 2026-12-03

## Q-34
- Refs: T3
- Status: answered
- Asked: 2026-12-03
- Question: ¿Tono del acento en texto? El índigo vivo #6C5CE7 da 3,7:1 sobre el oscuro de la familia, por debajo del 4,5:1 que pide el Portal
- Recommendation: Sí: tres tonos: vivo #6C5CE7 en barras y puntos; texto sobre oscuro, índigo claro #8f82ee (5,7:1); texto sobre claro, hondo #5341c9 (6,9:1)
- Answer: ok
- Answered: 2026-12-03

## Q-35
- Refs: T3
- Status: answered
- Asked: 2026-12-03
- Question: ¿Rojo de Estado? El Portal no tiene rojo: su peligro es magenta #a3135f (2,4:1 sobre oscuro)
- Recommendation: Sí: el peligro de la familia, magenta (#a3135f sobre claro, #e0559a sobre oscuro, 5,1:1); el glosario cambia «rojo» por «magenta» en Estado y Nivel; las únicas excepciones siguen siendo verde y ámbar
- Answer: ok
- Answered: 2026-12-03

## Q-36
- Refs: T3
- Status: answered
- Asked: 2026-12-03
- Question: ¿Nombre y valores de los colores de Estado? El glosario dice «amarillo», Q-20 y el roadmap «ámbar»
- Recommendation: Sí: «ámbar» en todo (el glosario cambia «amarillo»); ámbar #e0a526 / hondo #8a5a00, distinto del acento de Runtime (#E3A008); verde #3fb27f / hondo #2e7d57; celeste, el de la familia (#1aa6df / hondo #0072a8)
- Answer: ok
- Answered: 2026-12-03

## Q-37
- Refs: T3
- Status: answered
- Asked: 2026-12-03
- Question: ¿Oscuro o claro? El Portal pone el claro por defecto y cuida el oscuro
- Recommendation: Sí: los dos se cuidan; el Tema de terminal sale en oscuro por defecto (fondo #0d171e, tinta #e6eef3) y trae el claro; el Instalador (Tauri) sigue al Portal: claro por defecto
- Answer: ok
- Answered: 2026-12-03

## Q-38
- Refs: T3
- Status: answered
- Asked: 2026-12-03
- Question: ¿Movimiento? El Portal prohíbe el movimiento automático
- Recommendation: Sí: GVTerm no anima nada (ni spinners ni parpadeo); «en marcha» es ● celeste fijo; el spinner propio de Claude Code no se toca
- Answer: ok
- Answered: 2026-12-03

## Q-39
- Refs: T3
- Status: answered
- Asked: 2026-12-03
- Question: ¿Voz de GVTerm? El Portal no fija trato ni prohibidos; solo «en llano, sin prometer lo que no existe»
- Recommendation: Sí: tuteo; frases cortas; en llano y sin prometer lo que no existe (regla del Portal); sin exclamaciones ni emojis, solo los iconos de Estado ✓ ● ◌ ✗; términos del glosario, en inglés con su texto de pantalla; cifras con su unidad
- Answer: ok
- Answered: 2026-12-03

## Q-40
- Refs: T3
- Status: answered
- Asked: 2026-12-03
- Question: ¿Tipografía? La familia usa Big Shoulders Display, Literata y JetBrains Mono; la terminal no elige fuente
- Recommendation: Sí: en la terminal, JetBrains Mono (la de datos de la familia), recomendada por el Tema sin imponerla; Big Shoulders Display y Literata solo en el Instalador, el README y la web
- Answer: ok
- Answered: 2026-12-03

## Q-41
- Refs: T3
- Status: answered
- Asked: 2026-12-03
- Question: ¿Fusiono el PR #3 (agent/T3-marca → version/0.0.0)?
- Recommendation: Sí: el CI está en verde sobre c8a12e1 y es un PR a version/0.0.0, no a main
- Answer: sí, fusionar el PR #3
- Answered: 2026-12-03

## Q-42
- Refs: T3
- Status: answered
- Asked: 2026-12-03
- Question: Tras fusionar, 0.0 queda completa y toca ir a main (gw-opt-tokens, retro, reviewed.sh, PR version/0.0.0 → main). ¿Con qué modelo de sesión?
- Recommendation: Sonnet medium: las tres fases y el PR a main son trabajo de proceso; la revisión de código va a un subagente limpio
- Answer: Sonnet medium
- Answered: 2026-12-03

## Q-43
- Refs: T3
- Status: answered
- Asked: 2026-12-04
- Question: Retro del cierre de la 0.0.0 (P1-P3, F1): ¿qué se aplica?
- Recommendation: Aprobar todo
- Answer: aprobar todo
- Answered: 2026-12-04

## Q-44
- Refs: T3
- Status: answered
- Asked: 2026-12-04
- Question: ¿Tag v0.0.0 sobre la fusión en main, aunque 0.0 no se publique?
- Recommendation: Sí
- Answer: sí, tag v0.0.0
- Answered: 2026-12-04

## Q-45
- Refs: T4
- Status: answered
- Asked: 2026-12-04
- Question: ¿Añadir ^(mod|installer|themes)/README\.md$ a content de .claude/gw.json? Hoy esos README cuentan como código y piden revisión.
- Recommendation: Sí, a los tres README (son solo texto); LICENSE y mod/LICENSE, igual
- Answer: sí
- Answered: 2026-12-04

## Q-46
- Refs: T5
- Status: answered
- Asked: 2026-12-04
- Question: ¿Qué color de la marca va en cada ranura ANSI de color? La hoja da cinco tonos (magenta, verde, ámbar, celeste, índigo) para seis ranuras, sin rojo
- Recommendation: Rojo=magenta (#e0559a / #a3135f), verde=verde, amarillo=ámbar, azul=índigo (#8f82ee / #5341c9), magenta=magenta (igual que rojo), cian=celeste (#1aa6df / #0072a8); oscuro / claro
- Answer: ok
- Answered: 2026-12-04

## Q-47
- Refs: T5
- Status: answered
- Asked: 2026-12-04
- Question: ¿Los 6 colores ANSI brillantes repiten el normal, o se añaden tonos nuevos a docs/marca.md?
- Recommendation: Los brillantes repiten el color normal (salvo negro y blanco): sin colores fuera de la hoja
- Answer: ok
- Answered: 2026-12-04

## Q-48
- Refs: T5
- Status: answered
- Asked: 2026-12-04
- Question: ¿Negro, blanco, cursor y selección de los Temas de terminal?
- Recommendation: Oscuro: negro=filete, negro brillante=alga, blanco y blanco brillante=tinta. Claro: negro=tinta, negro brillante, blanco y blanco brillante=alga. Cursor=índigo vivo #6C5CE7; selección=fondo filete con texto tinta
- Answer: ok
- Answered: 2026-12-04

## Q-49
- Refs: T5
- Status: answered
- Asked: 2026-12-04
- Question: ¿Qué color lleva el texto atenuado en Konsole y Alacritty? Hoy sale igual que el normal
- Recommendation: alga en los dos modos (ya está en la hoja y se distingue del texto normal)
- Answer: ok
- Answered: 2026-12-04

## Q-50
- Refs: T5
- Status: answered
- Asked: 2026-12-04
- Question: ¿Se aceptan estos límites: Konsole sin color de selección, Windows Terminal sin color del texto seleccionado, un .profile de Konsole por modo para el cursor, y el texto bajo el cursor en color de fondo?
- Recommendation: Sí: se aceptan como están; se confirman en T13
- Answer: ok
- Answered: 2026-12-04

## Q-51
- Refs: T6
- Status: answered
- Asked: 2026-12-04
- Question: El núcleo del Instalador va en Rust (ADR 0003) y aquí no hay cargo ni node. ¿Cómo los ponemos? a) rustup en la carpeta personal; b) contenedor distrobox/podman; c) solo compilar y probar en el CI
- Recommendation: a: rustup en la carpeta personal; sobrevive a las actualizaciones de SteamOS. La interfaz y sus librerías de sistema (T7) se deciden en T7
- Answer: a
- Answered: 2026-12-04

## Q-52
- Refs: T6
- Status: answered
- Asked: 2026-12-04
- Question: Q-51 no basta: aquí no hay compilador de C ni enlazador para Rust (cc/gcc) y falta webkit2gtk-4.1, que pide Tauri (T7). ¿Cómo? a) contenedor distrobox para compilar; b) pacman en SteamOS (hay que desactivar el modo solo lectura y se pierde en cada actualización); c) solo en el CI
- Recommendation: a: un contenedor distrobox de Arch con gcc, pkg-config, webkit2gtk-4.1 y Node 22. Comparte la carpeta personal, así que rustup (~/.cargo) sigue siendo el de Q-51, y T7 lo necesitará igualmente
- Answer: a
- Answered: 2026-12-04

## Q-53
- Refs: T6
- Status: answered
- Asked: 2026-12-04
- Question: ¿Qué significa «aplicar» un Tema de terminal? a) copiarlo a la carpeta del emulador y dejarlo activo (editar su configuración: include de Kitty, import de Alacritty, theme de Ghostty, perfil por defecto de Konsole, dconf de GNOME, esquema y colorScheme de Windows Terminal), con copia de seguridad antes; b) solo copiarlo y que la persona lo elija en el emulador
- Recommendation: a: copiar el tema y dejarlo activo, con una copia de seguridad de cada archivo que se toca
- Answer: a
- Answered: 2026-12-04

## Q-54
- Refs: T6
- Status: answered
- Asked: 2026-12-04
- Question: Oscuro o claro: a) una elección para todos los emuladores marcados; b) una por emulador
- Recommendation: a: una sola elección para todos; por emulador, más adelante si se pide
- Answer: a
- Answered: 2026-12-04

## Q-55
- Refs: T6
- Status: answered
- Asked: 2026-12-04
- Question: ¿De dónde sale la versión publicada del Mod? a) de la CLI de Claude Code (actualizar el marketplace y leer la lista de plugins disponibles); b) leer mod/.claude-plugin/plugin.json de GitHub directamente
- Recommendation: a: con la propia CLI (claude plugin marketplace update y claude plugin list --available --json), sin código de red propio
- Answer: a
- Answered: 2026-12-04

## Q-56
- Refs: T6
- Status: answered
- Asked: 2026-12-04
- Question: ¿Detectar también los emuladores instalados con flatpak (con su configuración en ~/.var/app/…)? a) sí; b) solo los del sistema
- Recommendation: a: sí, también flatpak; en SteamOS es la forma normal de instalar programas
- Answer: a
- Answered: 2026-12-04

## Q-57
- Refs: T6
- Status: answered
- Asked: 2026-12-04
- Question: ¿Quitar el Tema (restaurar la copia de seguridad) entra en T6? a) sí; b) más adelante
- Recommendation: a: sí; restaurar la copia es poco código y hace que aplicar sea seguro
- Answer: a
- Answered: 2026-12-04

## Q-58
- Refs: T7
- Status: answered
- Asked: 2026-12-04
- Question: ¿Cómo se organiza la ventana? a) una sola pantalla con dos bloques: Mod (versión instalada frente a publicada; Instalar o Actualizar) y Temas de terminal (los emuladores con casilla, oscuro o claro, Aplicar y Quitar); b) un asistente por pasos, como Tarkor
- Recommendation: a: una sola pantalla; son dos tareas independientes y cortas, un asistente obliga a pasar por las dos
- Answer: a
- Answered: 2026-12-04

## Q-59
- Refs: T7
- Status: answered
- Asked: 2026-12-04
- Question: ¿Qué emuladores se listan? a) los seis, cada uno con su estado: no encontrado (atenuado, sin casilla), encontrado, o con el Tema aplicado (✓ verde, leído de su copia de seguridad); b) solo los encontrados
- Recommendation: a: los seis listados; ves qué admite el Instalador y cuál tiene ya el Tema
- Answer: a
- Answered: 2026-12-04

## Q-60
- Refs: T7
- Status: answered
- Asked: 2026-12-04
- Question: ¿Qué color llevan el botón principal, los enlaces y el foco? a) el índigo de GVTerm (hondo #5341c9 en claro, claro #8f82ee en oscuro) y el celeste solo para «en marcha»; b) como el Portal: celeste para foco, enlaces y botón, e índigo solo en títulos y monograma
- Recommendation: a: índigo; en GVTerm el celeste es el Estado «en marcha», y usarlo para foco y enlaces le daría otro significado
- Answer: a
- Answered: 2026-12-04

## Q-61
- Refs: T7
- Status: answered
- Asked: 2026-12-04
- Question: ¿Claro u oscuro en el Instalador? a) sigue al sistema y, si no dice nada, claro; b) claro siempre, con un conmutador que se recuerda; c) los dos: sigue al sistema y hay conmutador
- Recommendation: a: sigue al sistema; nada que recordar y cumple «claro por defecto»
- Answer: a
- Answered: 2026-12-04

## Q-62
- Refs: T7
- Status: answered
- Asked: 2026-12-04
- Question: ¿Idioma de la interfaz (español e inglés)? a) el del sistema: español si empieza por es, si no inglés, sin selector; b) el del sistema, con un selector en la ventana
- Recommendation: a: idioma del sistema, sin selector; ui de .claude/gw.json ya fija español e inglés
- Answer: a
- Answered: 2026-12-04

## Q-63
- Refs: T7
- Status: answered
- Asked: 2026-12-04
- Question: ¿Entran los paquetes en T7? a) no: T7 deja la app que compila y corre, y AppImage, deb y NSIS van con la release en T14; b) sí: AppImage, deb y NSIS sin firma, con un workflow que los construye a petición (workflow_dispatch) y los deja como artefactos
- Recommendation: b: T13 prueba en máquinas reales y necesita algo que instalar; la release y su firma quedan en T14
- Answer: b
- Answered: 2026-12-04

## Q-64
- Refs: T7
- Status: answered
- Asked: 2026-12-04
- Question: No hay Node en la máquina ni en el contenedor gvterm-dev. a) instalo nodejs y npm dentro de gvterm-dev (pacman) y un guion installer/npm.sh como cargo.sh; b) lo instalas tú en la máquina (nvm, flatpak u otro)
- Recommendation: a: Node y npm dentro de gvterm-dev, con installer/npm.sh como cargo.sh; SteamOS tiene el sistema de solo lectura
- Answer: a
- Answered: 2026-12-04

## Q-65
- Refs: T7
- Status: answered
- Asked: 2026-12-04
- Question: ¿Qué comprueba el check en la interfaz? a) los tokens de la marca en front.tokens (formato DTCG) con front.py, que genera tokens.css y un Stylelint que solo deja usar tokens, más vitest con testing-library; b) lo mismo y además Playwright con capturas visuales; c) solo vitest
- Recommendation: a: tokens + Stylelint + vitest; la ventana real se mira en T13
- Answer: a
- Answered: 2026-12-04

## Q-66
- Refs: T7
- Status: answered
- Asked: 2026-12-04
- Question: Icono de la app: a) pides el monograma GVT a galivelop-image-generator en otra sesión y uso uno provisional hasta tenerlo; b) provisional hasta T14
- Recommendation: a: pedir el monograma GVT a galivelop-image-generator en otra sesión, y uno provisional (GVT en Big Shoulders sobre índigo, recto) hasta tenerlo
- Answer: a
- Answered: 2026-12-04

## Q-67
- Refs: T7, T14
- Status: answered
- Asked: 2026-12-04
- Question: ¿Cómo se descarga el Instalador? a) GitHub Releases con AppImage, deb, el .exe de NSIS y SHA256SUMS, y en el README enlaces fijos por sistema (releases/latest/download/<nombre sin versión>); b) lo mismo y una página en GitHub Pages; c) lo mismo y Flathub y winget
- Recommendation: a: Releases con enlaces fijos en el README; Pages, Flathub y winget después de la 1.0 (Flathub choca con el aislamiento: el Instalador escribe la configuración de otros programas y lanza claude)
- Answer: a
- Answered: 2026-12-04

## Q-68
- Refs: T7, T14
- Status: answered
- Asked: 2026-12-04
- Question: ¿Dónde entra? a) en el paso 5 de T7, nombres de archivo fijos y que el workflow publique los paquetes en una release al subir un tag v*; en T14, la sección «Descargar» del README y la v1.0.0; b) una tarea nueva
- Recommendation: a: en el paso 5 de T7 y en T14, que ya hacen eso
- Answer: a
- Answered: 2026-12-04

## Q-69
- Refs: T7, T14
- Status: answered
- Asked: 2026-12-04
- Question: ¿Qué se publica antes de la 1.0 para probar en T13? a) una pre-release v0.1.0 en GitHub con los paquetes; b) solo los artefactos del workflow en Actions
- Recommendation: a: pre-release v0.1.0; los artefactos de Actions piden sesión en GitHub y caducan a los 90 días
- Answer: a
- Answered: 2026-12-04

## Q-70
- Refs: T7
- Status: answered
- Asked: 2026-12-04
- Question: Composición de la ventana del Instalador, que salió genérica (solo tokens): a) banda índigo como la portada del Portal, b) hoja de pasos 01 Mod / 02 Temas, c) dos columnas
- Recommendation: a) Banda índigo: banda índigo hondo a sangre arriba con título y versiones del Mod en cifras grandes, Temas como fichas con chaflán debajo, sobre papel cuadriculado de 24 px
- Answer: a
- Answered: 2026-12-04

## Q-71
- Refs: T7
- Status: answered
- Asked: 2026-12-04
- Question: Selector ES/EN en la cabecera: Q-62 decía sin selector y la composición de Q-70 lo trae. ¿Se mantiene o se quita?
- Recommendation: Mantenerlo: no guarda nada, cambia el idioma solo mientras la ventana está abierta; arranca en el del sistema (Q-62)
- Answer: ok
- Answered: 2026-12-04

## Q-72
- Refs: T7
- Status: answered
- Asked: 2026-12-04
- Question: Titular de la banda índigo: ¿«Pon al día / tu Claude Code» u otro?
- Recommendation: «Pon al día / tu Claude Code» (en: «Keep up to date / your Claude Code»), ya aplicado
- Answer: ok
- Answered: 2026-12-04

## Q-73
- Refs: T7
- Status: answered
- Asked: 2026-12-04
- Question: Orden de los botones de Temas de terminal: ¿Quitar y luego Aplicar?
- Recommendation: Quitar a la izquierda y Aplicar a la derecha, la acción principal al final, ya aplicado
- Answer: ok
- Answered: 2026-12-04

## Q-74
- Refs: T7
- Status: answered
- Asked: 2026-12-04
- Question: Peor caso de la pantalla del Instalador a 960×720: con 6 emuladores sin errores cabe (692 px), pero con una ficha con error largo sube a 795 px y tras Aplicar con un resultado de error largo a 939 px. a) Recomendado: «sin scroll» vale para el estado normal (sin errores); un error puede pedir scroll. Se cambia marca.md y medir-pantalla.py mide sin scroll solo los casos sin error y da los otros como aviso. b) Compactar estilos para que también el peor caso quepa en 720 (otra ronda de diseño y revisión antes del PR).
- Recommendation: a
- Answer: a
- Answered: 2026-12-04

## Q-75
- Refs: T4
- Status: answered
- Asked: 2026-12-04
- Question: Retro 0.1.0, P1: ¿check_changelog.py exige (T<n>) de cada fila hecha de la versión? (en esta rama, con test)
- Recommendation: sí
- Answer: sí
- Answered: 2026-12-04

## Q-76
- Refs: T15
- Status: answered
- Asked: 2026-12-04
- Question: Retro 0.1.0, P2: ¿proponer al flujo review-scope.py --unreviewed para commits de código sin revisión?
- Recommendation: sí, al flujo
- Answer: sí, al flujo
- Answered: 2026-12-04

## Q-77
- Refs: T7
- Status: answered
- Asked: 2026-12-04
- Question: Retro 0.1.0, P3: ¿proponer al flujo que un cierre con diff trivial pida medium medium?
- Recommendation: sí, al flujo
- Answer: sí, al flujo
- Answered: 2026-12-04

## Q-78
- Refs: T7
- Status: answered
- Asked: 2026-12-04
- Question: Retro 0.1.0, P4: ¿fila T17 para la 0.2 que barra los 4 leves de medir-pantalla.py?
- Recommendation: sí, 0.2
- Answer: sí, 0.2
- Answered: 2026-12-04

## Q-79
- Refs: T7
- Status: answered
- Asked: 2026-12-04
- Question: ¿Llevar la 0.1.0 a main por PR (reviewed.sh, descripción con pr, PR y, fusionado con CI verde, tag v0.1.0)?
- Recommendation: sí, tras aplicar la retro
- Answer: sí, tras aplicar la retro
- Answered: 2026-12-04

## Q-80
- Refs: T9
- Status: answered
- Asked: 2026-12-04
- Question: T9, claro y oscuro: ¿qué paleta usa el Mod? a) la de la marca según el tema de Claude Code; b) solo la oscura; c) las claves de color del tema de Claude Code, que se adaptan solas pero no son la paleta Galivelop
- Recommendation: a: paleta de docs/marca.md en hex; claro si el valor de «theme» en /config empieza por «light», oscuro en cualquier otro caso (también «auto»), releído al cambiarlo desde /config
- Answer: a
- Answered: 2026-12-04

## Q-81
- Refs: T9
- Status: answered
- Asked: 2026-12-04
- Question: T9, Etiquetas de herramienta: hoy usan seis azules y morados fuera de la hoja de marca. a) todas en alga; b) todas en índigo (amplía el acento, que hoy marca solo títulos y modelo); c) añadir tonos por tipo a la hoja de marca
- Recommendation: a: todas en alga y en negrita (el tipo lo dice el texto); la que falla, en magenta con ✗
- Answer: a
- Answered: 2026-12-04

## Q-82
- Refs: T17
- Status: answered
- Asked: 2026-12-04
- Question: T17, hallazgo medio de la revisión: medir-pantalla.py solo se prueba con un doble de Playwright, y REVIEW.md pide una prueba de humo contra el real. a) Recomendado: instalar Playwright y Chromium en el CI (ciInstall) y añadir esa prueba, que en local se omite si faltan; cuesta alrededor de 1-2 minutos más por corrida (estimado). b) No tocar el CI: queda como pendiente y se corre a mano antes de publicar la 0.2.0.
- Recommendation: a
- Answer: a
- Answered: 2026-12-04

## Q-83
- Refs: T17
- Status: answered
- Asked: 2026-12-04
- Question: T17: el CI del PR #15 sale en rojo porque ubuntu-latest bloquea el sandbox de Chromium con AppArmor, y el modo automático me ha denegado quitar esa restricción en ciInstall. a) Recomendado: añadir a ciInstall, solo en GitHub Actions, 'sudo sysctl -w kernel.apparmor_restrict_unprivileged_userns=0'; quita esa protección de Ubuntu en la máquina desechable del CI durante todo el job; medir-pantalla.py no cambia. b) La prueba de humo arranca Chromium sin sandbox en GitHub Actions: no se toca la máquina, pero el CI no prueba el arranque con sandbox. c) Quitar el humo y Playwright del CI y correrlo a mano antes de publicar la 0.2.0.
- Recommendation: a
- Answer: a
- Answered: 2026-12-04

## Q-84
- Refs: T10
- Status: answered
- Asked: 2026-12-04
- Question: T10, columna «Tipo» de la Tabla de trabajo en segundo plano (hoy dice el tipo de agente, como gw-worker). a) Recomendado: dice el tipo de Trabajo: «shell», «monitor», «workflow», «programada»; en un subagente, su tipo de agente como hoy (gw-worker, Explore), que ya lo distingue. b) Siempre el tipo de Trabajo («subagente», «shell»…) y el tipo de agente pasa a la descripción.
- Recommendation: a
- Answer: a
- Answered: 2026-12-04

## Q-85
- Refs: T10
- Status: answered
- Asked: 2026-12-04
- Question: T10, celdas que un tipo no tiene (modelo, tokens y coste de un shell, un monitor, un workflow o una tarea programada). a) Recomendado: vacías, sin texto, para que la tabla no se llene de rayas. b) «—» en alga.
- Recommendation: a
- Answer: a
- Answered: 2026-12-04

## Q-86
- Refs: T10
- Status: answered
- Asked: 2026-12-04
- Question: T10, tareas programadas (CronCreate, ScheduleWakeup, /loop) en la tabla. a) Recomendado: Estado «◌ programada» en ámbar; Tiempo dice cuánto falta para que salte («en 12m»), con ↻ delante si se repite; la descripción es el principio de su prompt; desaparece al borrarla o, si no se repite, al saltar. b) No salen en la tabla: solo se cuentan en la Línea de estado (T11).
- Recommendation: a
- Answer: a
- Answered: 2026-12-04

## Q-87
- Refs: T10
- Status: answered
- Asked: 2026-12-04
- Question: T10, «desconocido» (ADR 0004: nunca se deduce). Casos: un aviso de fin de un trabajo que el registro no tiene (lanzado antes de cargar el mod) y un trabajo cuyo final no llega nunca. a) Recomendado: el primero sale como fila terminada con Tipo «desconocido» y lo que diga el aviso; el segundo sigue «● trabajando» hasta que llegue su aviso o empiece otra sesión (el registro vive en la sesión, sobrevive a recargar el mod y se vacía al reanudar otra). b) Además, un trabajo sin aviso tras 1 h pasa a «? desconocido».
- Recommendation: a
- Answer: a
- Answered: 2026-12-04

## Q-88
- Refs: T10
- Status: answered
- Asked: 2026-12-04
- Question: T10, Avisos al terminar (hoy solo los subagentes, 6 s si acaba bien y 15 s si falla o se detiene). a) Recomendado: igual para shells, monitores y workflows; las tareas programadas no avisan (al saltar ya empieza un turno). b) Solo avisan los que fallan o se detienen, y los workflows siempre.
- Recommendation: a
- Answer: a
- Answered: 2026-12-04

## Q-89
- Refs: T10
- Status: answered
- Asked: 2026-12-04
- Question: T10, título y cuenta. a) Recomendado: la cabecera de la tabla pasa de «SUBAGENTES» a «SEGUNDO PLANO» (BACKGROUND), y en la Línea de estado «● +2 subagentes» sigue igual hasta T11, que decide la Espera allí. b) Además, ya en T10, la Línea de estado cuenta todo el trabajo: «● +3 en 2.º plano».
- Recommendation: a
- Answer: a
- Answered: 2026-12-04

## Q-90
- Refs: T10
- Status: answered
- Asked: 2026-12-04
- Question: T10, trabajo que lanza un subagente (un shell en segundo plano de un gw-worker, por ejemplo). a) Recomendado: sale en la tabla como el de la sesión, con «↳» delante de la descripción. b) Solo sale el que lanza la sesión principal.
- Recommendation: a
- Answer: a
- Answered: 2026-12-04

## Q-91
- Refs: T21
- Status: answered
- Asked: 2026-12-04
- Question: T21, dónde se pone el Panel. La API de mods no deja elegir izquierda ni arriba: Claude Code lo pone a la derecha (pantalla completa y 110 columnas o más), si no encima del prompt, y el mod solo puede pedir «ventana entera» (placement full; Esc lo devuelve a su sitio) o dibujar una fila en la banda sobre el prompt. a) Recomendado: /gvterm sigue igual, /gvterm full lo abre a ventana entera y /gvterm mini pone un resumen de una fila sobre el prompt (Espera, contexto, coste, segundo plano). b) Solo /gvterm full. c) Nada: se explica en el README cómo cambia de sitio.
- Recommendation: a
- Answer: a
- Answered: 2026-12-04

## Q-92
- Refs: T21
- Status: answered
- Asked: 2026-12-04
- Question: T21, separación de columnas de la tabla de segundo plano (Tipo y Modelo se confunden). a) Recomendado: 2 espacios entre columnas, Tipo en alga atenuado y Modelo en acento, y las cifras (tokens, tiempo, coste) alineadas a la derecha. b) Un separador fino «│» entre columnas. c) Solo más espacio.
- Recommendation: a
- Answer: a
- Answered: 2026-12-04

## Q-93
- Refs: T21
- Status: answered
- Asked: 2026-12-04
- Question: T21, cómo se diseña. a) Recomendado: un prototipo (skill prototype) que pinta la tabla y las columnas del Panel en texto a 80, 96, 120 y 160 columnas con filas reales, eliges, y lo elegido queda como reglas en docs/tasks/T21.md con tests que comprueban anchos, huecos y alineación. b) Se cambia directamente y se mira en pantalla.
- Recommendation: a
- Answer: a
- Answered: 2026-12-04

## Q-94
- Refs: T21
- Status: answered
- Asked: 2026-12-04
- Question: T21, tabla de segundo plano (prototipo mod/prototype-T21-panel.py). a) Recomendado: A — 2 espacios entre columnas, cifras a la derecha, cada columna mide su texto más largo y la descripción se queda con el resto, así Coste acaba siempre en el borde derecho. b) B — igual, pero la descripción también mide su texto: la tabla queda junta a la izquierda y lo que sobra, vacío a la derecha (a 160 columnas se lee más fácil de un vistazo).
- Recommendation: a
- Answer: a
- Answered: 2026-12-04

## Q-95
- Refs: T21
- Status: answered
- Asked: 2026-12-04
- Question: T21, /gvterm mini (una fila sobre el prompt; debajo ya está la Línea de estado). a) Recomendado: M1 — Espera («◌ espera: permiso Bash»), segundo plano contado por tipo («● 2 subagentes ● 2 shells ● 1 monitor ◌ 1 programada»), contexto con barra y coste; si no cabe, se caen coste y luego contexto. b) M2 — Espera corta y el segundo plano por nombre con su tiempo («● gw-worker 4m10 ● test mod 1m05 …»), luego ctx y coste.
- Recommendation: a
- Answer: a
- Answered: 2026-12-04

## Q-96
- Refs: T11
- Status: answered
- Asked: 2026-12-04
- Question: T11, de dónde sale la Espera. a) Recomendado: del evento `session.state` de la API de mods (busy / waiting / idle y, en espera, `waitingFor`: permiso, pregunta, diálogo…), que el motor emite al cambiar; el nombre de la herramienta del permiso, de `classic.PermissionRequest` (`tool_name`). b) Deducirla de cuándo se dibujan los recuadros `Ask` y `AskUserQuestion` (solo se sabe mientras se dibujan; no dice cuándo se responden).
- Recommendation: a
- Answer: a
- Answered: 2026-12-04

## Q-97
- Refs: T11
- Status: answered
- Asked: 2026-12-04
- Question: T11, qué dice la Espera que pide algo a la persona (ámbar, ◌). a) Recomendado: una palabra por cada `waitingFor`: «◌ espera: permiso Bash» (waiting: Bash permission), «◌ espera: pregunta» (question), «◌ espera: diálogo» (dialog), «◌ espera: objetivo» (goal), «◌ espera: sandbox» (sandbox), «◌ espera: compañero» (teammate, un `worker request`). b) Solo permiso con su herramienta y pregunta; el resto, «◌ espera: tú» (waiting: you).
- Recommendation: a
- Answer: a
- Answered: 2026-12-04

## Q-98
- Refs: T11
- Status: answered
- Asked: 2026-12-04
- Question: T11, Espera por trabajo en segundo plano (el turno acabó, pero sigue corriendo algo que lanzó la sesión). a) Recomendado: en celeste, porque no pide nada a la persona: «● espera: 2.º plano (3)» (waiting: background (3)), en lugar de «✓ lista»; mientras el turno trabaja, «● trabajando +3»; y desaparece «● +2 subagentes» junto al modelo (Q-89), porque ese +N ya cuenta todo el segundo plano (subagentes, shells, monitores, workflows; las tareas programadas no cuentan). b) En ámbar ◌ como las demás esperas, y «● +N subagentes» se queda junto al modelo.
- Recommendation: a
- Answer: a
- Answered: 2026-12-04

## Q-99
- Refs: T11
- Status: answered
- Asked: 2026-12-04
- Question: T11, Espera por Límite de uso. La API no avisa de «límite alcanzado»: se sabe porque un Límite (5 h, semana o gasto) está al 100 % o más, o porque el último turno acabó con `StopFailure` `rate_limit`. a) Recomendado: «◌ espera: límite 5 h · 14:30» (hora de `resetsAt`, local) en ámbar; se va al pasar esa hora, al bajar del 100 % o al empezar otro turno. b) Lo mismo en magenta ✗ («✗ límite 5 h · 14:30»), como un fallo.
- Recommendation: a
- Answer: a
- Answered: 2026-12-04

## Q-100
- Refs: T11
- Status: answered
- Asked: 2026-12-04
- Question: T11, prioridad cuando hay varias a la vez. a) Recomendado: lo que pide a la persona (permiso, pregunta, diálogo…) > límite > trabajando (+N) > 2.º plano > lista; la misma Espera en la Línea de estado y en el primer trozo de `/gvterm mini`. b) Límite primero, porque mientras dura no sirve de nada responder.
- Recommendation: a
- Answer: a
- Answered: 2026-12-04

## Q-101
- Refs: T22
- Status: answered
- Asked: 2026-12-04
- Question: T22 (Related: T21), cómo descubrir los argumentos de /gvterm. a) Recomendado: argumentHint «[full|mini]» y además /gvterm-full y /gvterm-mini como comandos propios, que salen al autocompletar; /gvterm full y /gvterm mini siguen. b) Solo argumentHint. c) Dejarlo como está.
- Recommendation: a
- Answer: a
- Answered: 2026-12-04

## Q-102
- Refs: T22
- Status: answered
- Asked: 2026-12-04
- Question: T22, qué hacen full y mini cuando no pueden hacer lo suyo. a) Recomendado: fuera de la pantalla completa (presentation.isFullscreen falso), /gvterm full abre el Panel donde quepa y lo dice; /gvterm mini cierra el Panel si está abierto y /gvterm quita el mini (nunca los dos a la vez). b) Solo el aviso de full; mini y Panel conviven.
- Recommendation: a
- Answer: a
- Answered: 2026-12-04

## Q-103
- Refs: T12
- Status: answered
- Asked: 2026-12-05
- Question: ¿De dónde lee el Mod los datos de FLUJO?
- Recommendation: a) El Mod lee los archivos él mismo (docs/handoff.md, docs/questions.md, .claude/gw.json, docs/records/reviewed.txt, git log): rápido, sin Python (sirve en Windows). b) Llamar a los scripts del flujo: siguen sus cambios de formato, pero cuestan medio segundo por refresco y piden python3
- Answer: a
- Answered: 2026-12-05

## Q-104
- Refs: T12
- Status: answered
- Asked: 2026-12-05
- Question: ¿Qué es el «siguiente paso»?
- Recommendation: a) La fila «Siguiente paso» de la bitácora (con logRows, la fila de la rama); sin ella, el trailer «Siguiente:» del último commit. b) Solo el trailer del último commit
- Answer: a
- Answered: 2026-12-05

## Q-105
- Refs: T12
- Status: answered
- Asked: 2026-12-05
- Question: ¿Cómo se muestran las preguntas abiertas?
- Recommendation: a) Número de preguntas en estado open, en ámbar, con la más antigua: «◌ 2 · Q-103»; sin ninguna, «✓ 0» en verde. b) Solo el número
- Answer: a
- Answered: 2026-12-05

## Q-106
- Refs: T12
- Status: answered
- Asked: 2026-12-05
- Question: ¿Qué compactaciones y frente a qué presupuesto?
- Recommendation: a) Las compactaciones de esta sesión (las cuenta el Mod) frente a «Presupuesto de compactaciones: N» de la bitácora: «1/2», en ámbar al llegar al presupuesto y en magenta al pasarlo; sin presupuesto, solo el número. b) Contar desde que empezó la tarea, como recover.py, leyendo los transcripts
- Answer: a
- Answered: 2026-12-05

## Q-107
- Refs: T12
- Status: answered
- Asked: 2026-12-05
- Question: ¿Qué es «revisión pendiente»?
- Recommendation: a) Líneas cambiadas desde la última revisión de bloque (el último commit con «Findings:»), en ámbar al pasar changeSize.block, y «✓ marca» si docs/records/reviewed.txt es HEAD. b) Solo la marca de revisión: «✓» si es HEAD, «◌ sin marca» si no
- Answer: a
- Answered: 2026-12-05

## Q-108
- Refs: T12
- Status: answered
- Asked: 2026-12-05
- Question: ¿Cómo se muestran los modos?
- Recommendation: a) careful y questions como los dice mode.py line, en una línea: «careful · preguntas: guía»; un modo apagado no sale. b) Los dos siempre, con on/off
- Answer: a
- Answered: 2026-12-05

## Q-109
- Refs: T12
- Status: answered
- Asked: 2026-12-05
- Question: ¿Dónde va FLUJO en el Panel?
- Recommendation: a) FLUJO a todo el ancho debajo de las cuatro columnas, en dos filas: el siguiente paso cortado con «…» y, debajo, preguntas · compactaciones · revisión · modos. b) Quinta columna en la misma fila (con 120 o más; si no, baja de línea), con el siguiente paso cortado al ancho de la columna (unos 23 caracteres a 120)
- Answer: a
- Answered: 2026-12-05

## Q-110
- Refs: T12
- Status: answered
- Asked: 2026-12-05
- Question: ¿FLUJO sale en /gvterm mini?
- Recommendation: a) No sale en /gvterm mini: el mini se queda como lo dejó T21. b) Un trozo más al final del mini, con las preguntas abiertas
- Answer: a
- Answered: 2026-12-05

## Q-111
- Refs: T23
- Status: answered
- Asked: 2026-12-05
- Question: ¿Qué servidores de IA local se detectan?
- Recommendation: Ollama, llama.cpp (llama-server) y LM Studio, cada uno en su puerto por omisión (11434, 8080, 1234); vLLM y otros, más adelante
- Answer: ok
- Answered: 2026-12-05

## Q-112
- Refs: T23
- Status: answered
- Asked: 2026-12-05
- Question: ¿Cómo se sabe qué modelos están en marcha?
- Recommendation: a) Preguntar a la API HTTP local de cada servidor con curl por $.process.run (Ollama /api/ps; llama-server /props y /slots; LM Studio /api/v0/models), con 1 s de límite
- Answer: a
- Answered: 2026-12-05

## Q-113
- Refs: T23
- Status: answered
- Asked: 2026-12-05
- Question: ¿Cuántas filas salen por servidor?
- Recommendation: a) Una fila por modelo cargado; un servidor en marcha sin modelo cargado no sale
- Answer: a
- Answered: 2026-12-05

## Q-114
- Refs: T23
- Status: answered
- Asked: 2026-12-05
- Question: ¿Qué son en el glosario y cómo cuentan?
- Recommendation: a) Término nuevo «Modelo de IA local», que no es Trabajo en segundo plano: sale en la misma tabla, debajo, pero no cuenta como activo, ni como Espera, ni en «Agentes» de MÁQUINA
- Answer: a
- Answered: 2026-12-05

## Q-115
- Refs: T23
- Status: answered
- Asked: 2026-12-05
- Question: ¿Qué muestra cada columna de su fila?
- Recommendation: a) Tipo: el servidor (ollama, llama.cpp, lm studio); Modelo: el nombre del modelo; Estado: «● trabajando» si una llamada de la sesión lo está usando, si no «◌ reposo»; Tiempo: desde que la sesión lo usó por última vez, o vacío; Tokens y coste: vacíos
- Answer: a
- Answered: 2026-12-05

## Q-116
- Refs: T23
- Status: answered
- Asked: 2026-12-05
- Question: ¿Qué acción de la sesión se le asocia?
- Recommendation: a) Cuentan las llamadas Bash de la sesión o de sus subagentes cuyo comando usa ese servidor (ollama run/generate, curl a su puerto, llama-cli no); la Descripción muestra el prompt si se lee del comando, si no el comando, recortado, con «↳ » si vino de un subagente; sin llamada de la sesión, vacía
- Answer: a
- Answered: 2026-12-05

## Q-117
- Refs: T23
- Status: answered
- Asked: 2026-12-05
- Question: ¿Cada cuánto se pregunta a los servidores?
- Recommendation: a) Con el reloj de 10 s; un servidor que no contesta se vuelve a mirar cada 60 s, para no gastar con nada instalado
- Answer: a
- Answered: 2026-12-05

## Q-118
- Refs: T23
- Status: answered
- Asked: 2026-12-05
- Question: ¿Hay Aviso cuando cambia un modelo?
- Recommendation: a) Ninguno: los avisos de fin ya los da la fila del shell que lanzó la llamada
- Answer: a
- Answered: 2026-12-05

## Q-119
- Refs: T23
- Status: answered
- Asked: 2026-12-05
- Question: ¿Un shell en segundo plano que llama a Ollama sale dos veces?
- Recommendation: a) Las dos se quedan: la del shell sigue siendo el Trabajo en segundo plano (con su comando y sus avisos) y la del Modelo de IA local dice qué le pidió la sesión
- Answer: ok
- Answered: 2026-12-05

## Q-120
- Refs: T23
- Status: answered
- Asked: 2026-12-05
- Question: ¿Cómo se asocia una llamada a una fila de Modelo de IA local?
- Recommendation: a) Por el servidor (puerto o programa) y el nombre del modelo del comando (ollama run <m>, "model" del JSON); llama-server tiene uno solo, así que basta el puerto; si no se sabe el modelo, la llamada no se asocia a ninguna fila
- Answer: a
- Answered: 2026-12-05

## Q-121
- Refs: T23
- Status: answered
- Asked: 2026-12-05
- Question: ¿Cuándo está «trabajando» un Modelo de IA local?
- Recommendation: a) «● trabajando» mientras dura la llamada Bash en primer plano o mientras la fila del shell en segundo plano siga trabajando
- Answer: a
- Answered: 2026-12-05

## Q-122
- Refs: T23
- Status: answered
- Asked: 2026-12-05
- Question: ¿Y si el servidor no está en su puerto por omisión?
- Recommendation: a) Se lee OLLAMA_HOST si está; los demás, solo su puerto por omisión; puertos a medida, más adelante
- Answer: a
- Answered: 2026-12-05

## Q-123
- Refs: T23
- Status: answered
- Asked: 2026-12-05
- Question: ¿Cómo se detecta en Windows y macOS?
- Recommendation: a) Con curl en las tres plataformas (Windows 10+ lo trae); si falta curl, no sale nada; probarlo en Windows y macOS queda pendiente con T13
- Answer: a
- Answered: 2026-12-05

## Q-124
- Refs: T23
- Status: answered
- Asked: 2026-12-05
- Question: ¿Qué pasa con la fila cuando un modelo se descarga?
- Recommendation: a) Desaparecen en el siguiente sondeo que no los devuelve, sin los 30 s de lo terminado (no han terminado nada)
- Answer: a
- Answered: 2026-12-05

## Q-125
- Refs: T23
- Status: answered
- Asked: 2026-12-05
- Question: ¿Qué se guarda entre recargas del mod?
- Recommendation: a) La última acción de la sesión por modelo se guarda en $.state (sobrevive a recargar el mod, empieza vacía en cada sesión); lo detectado no se guarda
- Answer: a
- Answered: 2026-12-05

## Q-126
- Refs: T23
- Status: answered
- Asked: 2026-12-05
- Question: ¿Dónde más salen?
- Recommendation: a) No salen en /gvterm mini ni en la Línea de estado; solo en la tabla del Panel, que se muestra si hay alguna fila
- Answer: a
- Answered: 2026-12-05

## Q-127
- Refs: retro-0.3
- Status: answered
- Asked: 2026-12-05
- Question: P1 retro 0.3: ¿diseño e implementación en dos sesiones (al cerrar la spec, /clear y Sonnet para implementar)?
- Recommendation: aplicar: línea en .claude/gw/gw-selector.md
- Answer: ok
- Answered: 2026-12-05

## Q-128
- Refs: retro-0.3
- Status: answered
- Asked: 2026-12-05
- Question: P2 retro 0.3: ¿revisión de fase 1 con /code-review desde la sesión tras /clear, sin gw-reviewer?
- Recommendation: aplicar: línea en gw-opt-tokens.md
- Answer: ok
- Answered: 2026-12-05

## Q-129
- Refs: retro-0.3
- Status: answered
- Asked: 2026-12-05
- Question: P3 retro 0.3: ¿barrido T24 de usoIA/hostOllama/sondeo (6 leves de T23) para la 1.0?
- Recommendation: aplicar: fila T24 en la 1.0 del roadmap
- Answer: ok
- Answered: 2026-12-05

## Q-130
- Refs: retro-0.3
- Status: answered
- Asked: 2026-12-05
- Question: P4 retro 0.3: ¿proponer al flujo que ci-status.py --wait en primer plano avise o lo rechace un gancho?
- Recommendation: aplicar: queda en «For Galivelop-workflow»
- Answer: ok
- Answered: 2026-12-05

## Q-131
- Refs: T14
- Status: answered
- Asked: 2026-12-05
- Question: ¿Cuándo se rehace el Instalador en Freya? a) en la 1.1, tras publicar la 1.0.0 con Tauri; b) antes de la 1.0.0
- Recommendation: a: publicar la 1.0.0 con Tauri y rehacer el Instalador en Freya en la 1.1
- Answer: b: fuera Tauri; la 1.0.0 sale ya con el Instalador en Freya (lo decide la persona, 2026-12-05)
- Answered: 2026-12-05

## Q-132
- Refs: T25
- Status: answered
- Asked: 2026-12-05
- Question: T25, empaquetado: a) cargo-packager con los mismos tres paquetes que hoy (AppImage, .deb e instalador .exe NSIS), que mantiene paquetes.yml y los enlaces de T14; b) binarios sueltos (tar.gz y .exe portátil); c) los dos
- Recommendation: a
- Answer: a 133. a 134. a 135. a 136. a
- Answered: 2026-12-05

## Q-133
- Refs: T25
- Status: answered
- Asked: 2026-12-05
- Question: T25, tipografías: a) embebidas en el binario (OFL; Big Shoulders Display, Literata y JetBrains Mono), para que se vea igual en cualquier máquina, que fue el motivo del ADR 0003; b) pedidas por nombre, como galivelop-ade, con la de sistema si no están instaladas
- Recommendation: a
- Answer: a
- Answered: 2026-12-05

## Q-134
- Refs: T25
- Status: answered
- Asked: 2026-12-05
- Question: T25, máquina sin GPU utilizable: a) mensaje claro al fallar (en la terminal y, en Windows, un cuadro nativo) y aviso en el README; renderizado por software queda como idea; b) además, un modo texto del Instalador sobre installer/nucleo; c) buscar ya renderizado por software
- Recommendation: a
- Answer: a
- Answered: 2026-12-05

## Q-135
- Refs: T25
- Status: answered
- Asked: 2026-12-05
- Question: T25, alcance de la interfaz: a) las mismas pantallas y funciones que la de Tauri (Mod y Temas), sin nada nuevo; b) aprovechar para rediseñarla
- Recommendation: a
- Answer: a
- Answered: 2026-12-05

## Q-136
- Refs: T25
- Status: answered
- Asked: 2026-12-05
- Question: T25, Freya y tests: a) Freya =0.5.4 como galivelop-ade (una versión para toda la familia) y los tests de React pasados a Rust con freya-testing: textos, regla de marca (colores solo en theme.rs, como brand.rs de galivelop-ade) y disposición a varios tamaños; b) la última Freya, y tests solo del núcleo y los textos
- Recommendation: a
- Answer: a
- Answered: 2026-12-05

## Q-137
- Refs: T25
- Status: answered
- Asked: 2026-12-05
- Question: En Linux, Freya (winit 0.30) no informa del tema y el Instalador sale siempre en claro. ¿Se lee el tema del sistema con la biblioteca mundy (ya llega con freya-winit; sería dependencia directa nueva) o se queda en claro?
- Recommendation: Sí, como tarea corta antes de T13: la ficha pide oscuro si el sistema lo pide.
- Answer: a: se lee el tema del sistema en Linux con mundy, como tarea corta (T26) antes de T13
- Answered: 2026-12-05

## Q-138
- Refs: T25
- Status: answered
- Asked: 2026-12-05
- Question: T25: Freya 0.5.4 sí dibuja por software, al revés de lo que suponían Q-134 y el ADR 0006: a) corregir el ADR y mantener el aviso sin GPU y el del README (T14), con un texto que no prometa que la causa sea la GPU (también sale si no se puede abrir la ventana por otra cosa); b) corregir solo el ADR y dejar el texto del aviso como está
- Recommendation: a
- Answer: a
- Answered: 2026-12-05

## Q-139
- Refs: T25
- Status: answered
- Asked: 2026-12-05
- Question: T25: los fallos sin pánico (ventana en blanco al presentar, caída del controlador) no dan aviso: a) dejarlo apuntado en pendientes; b) añadir ahora un proceso vigilante o un plazo para cubrirlos
- Recommendation: a
- Answer: a
- Answered: 2026-12-05

## Q-140
- Refs: T13
- Status: answered
- Asked: 2026-12-06
- Question: ¿Qué hallazgos entran en 1.0.1?
- Recommendation: H5 (ya hecho), H1, H12, H13, H3, H10 y H11: arreglos acotados del Instalador y de la Línea de estado; H4, H8 y H9 (leves, de la tabla) a 1.1.0
- Answer: ok (recomendación)
- Answered: 2026-12-06

## Q-141
- Refs: T13
- Status: answered
- Asked: 2026-12-06
- Question: ¿Qué se hace con H6 (sin Línea de estado con diálogo abierto) y H7 (huecos en «espera: 2.º plano»)?
- Recommendation: Comprobar H7 en Konsole real primero (si no se repite, es de tmux y se cierra); H6 se cierra como límite de Claude Code, sin arreglo
- Answer: ok (recomendación)
- Answered: 2026-12-06

## Q-142
- Refs: T13
- Status: answered
- Asked: 2026-12-06
- Question: ¿Cuándo haces tus pruebas (B16, C3, C7-C10, C24-C26, D4-D5)?
- Recommendation: Hacer ahora C3/C7-C10/C24-C26 y B16 en una tanda tuya de 15 min con el AppImage nuevo de 1.0.1 (que lleva H5 y H13), no con el de 1.0.0; D4-D5 cuando tengas Windows/Ubuntu a mano
- Answer: ok (recomendación)
- Answered: 2026-12-06

## Q-143
- Refs: T32
- Status: answered
- Asked: 2026-12-07
- Question: T32: ¿qué leves de register.tsx entran en la 1.0.2? a) refrescarTemp con dos sensores (Math.max por tipo); b) test que ate las paletas a marca.md; c) forma del id de tarea escrita una sola vez; d) último commit con varios ids; e) /gvterm mini y el Panel reabierto tras el await; f) /gvterm mini si otro mod intercepta ui.close; g) texto de panelSinLleno; h) compactaciones a 0 tras /clear; i) trocear con heredoc dentro de $(...)
- Recommendation: todos (a-i): son leves pequeños, del mismo archivo y con test cada uno
- Answer: todos (a-j, incluida la j de 40 columnas)
- Answered: 2026-12-07

## Q-144
- Refs: T32
- Status: answered
- Asked: 2026-12-07
- Question: gw-opt-tokens de la 1.0.2, P1: añadir docs/questions.md (55 kB) a wholeReadDenyPaths con el puntero 'questions.py list --all --refs T<n>', porque la regla de la 0.0.0 se siguió rompiendo (3 lecturas, 110k arrastrados)
- Recommendation: sí
- Answer: sí
- Answered: 2026-12-07

## Q-145
- Refs: T32
- Status: answered
- Asked: 2026-12-07
- Question: gw-opt-tokens de la 1.0.2, P2: en .claude/gw/gw-opt-tokens.md, retirar la regla de no usar gw-reviewer en la fase 1 (ya no paga dos veces: 1 log, 23 llamadas, 1,39 M en Sonnet) y apuntar la referencia medida de la 1.0.2
- Recommendation: sí
- Answer: sí
- Answered: 2026-12-07

## Q-146
- Refs: T32
- Status: answered
- Asked: 2026-12-07
- Question: Retro 1.0.2, R1: regla en REVIEW.md: trocear/palabrasDe son una heurística; un caso solo es hallazgo si una orden real da un uso de IA visto mal en pantalla; $[1<<2], let x<<=2 y comillas inversas con heredoc se cierran como fuera de alcance
- Recommendation: sí
- Answer: sí
- Answered: 2026-12-07

## Q-147
- Refs: T32
- Status: answered
- Asked: 2026-12-07
- Question: Retro 1.0.2, R2: crear T33 en la 1.0.3, barrido de los leves de register.tsx que T32 no recogió; ¿cuáles entran?
- Recommendation: sí, con los 7 de T10 y los 3 de opciones de T24 (env -S, sudo -r/-t, --help/--version)
- Answer: sí
- Answered: 2026-12-07

## Q-148
- Refs: T32
- Status: answered
- Asked: 2026-12-07
- Question: Retro 1.0.2, R3: cada leve nuevo de pending.md empieza por la ruta del archivo (en el proyecto) y se propone al flujo que add-pending la pida
- Recommendation: sí
- Answer: sí
- Answered: 2026-12-07

## Q-149
- Refs: T34
- Status: answered
- Asked: 2026-12-07
- Question: Limpieza ya: borrar installer/target (7,7 GB; 3,2 GB son 11 binarios de test de ~270 MB, cada uno con Skia y su depuración). El siguiente cargo test recompila todo una vez
- Recommendation: sí
- Answer: sí
- Answered: 2026-12-07

## Q-150
- Refs: T34
- Status: answered
- Asked: 2026-12-07
- Question: Limpieza programada (T34, en la 1.0.3 delante de T33): un script del repo, scripts/limpiar.py, que vacía installer/target pasado un umbral (4 GB), borra /tmp/gw-* de más de un día, poda worktrees huérfanos y los scratchpads de Claude de más de 7 días. ¿Cómo se programa? a) temporizador diario de systemd --user (corre aunque no abras sesión; instala dos archivos en ~/.config/systemd/user); b) al empezar cada sesión, desde el gancho de inicio (nada fuera del repo; solo corre si abres sesión)
- Recommendation: a
- Answer: a
- Answered: 2026-12-07

## Q-151
- Refs: T34
- Status: answered
- Asked: 2026-12-07
- Question: Que T34 también ataje el crecimiento: depuración fuera para las dependencias ([profile.dev.package."*"] debug = false) y los 8 tests de integración del Instalador en un solo binario; target debería bajar a menos de la mitad
- Recommendation: sí
- Answer: sí
- Answered: 2026-12-07

## Q-152
- Refs: Q-66
- Status: answered
- Asked: 2026-12-08
- Question: Monograma (Q-66): a) lo pides ahora en otra sesión de galivelop-image-generator y la 1.0.5 espera a tenerlo; b) la 1.0.5 sale con el provisional «GVT» y el monograma pasa a una versión posterior
- Recommendation: b: el provisional «GVT» se queda en la 1.0.5; el monograma de verdad (pedido a galivelop-image-generator, que aún no lo tiene) entra en una versión posterior
- Answer: b
- Answered: 2026-12-08

## Q-153
- Refs: T32
- Status: answered
- Asked: 2026-12-08
- Question: Aviso miniNoPuesto: a) es «No se pudo cerrar el Panel de GVTerm (otro mod lo impide): el resumen no se ha puesto.» / en «Couldn't close the GVTerm panel (another mod is blocking it): summary not set.»; b) se quedan los de ahora («El Panel de GVTerm sigue abierto (algo impidió cerrarlo): resumen no puesto.»); c) los redactas tú
- Recommendation: a
- Answer: a
- Answered: 2026-12-08

## Q-154
- Refs:
- Status: answered
- Asked: 2026-12-08
- Question: ¿Dónde aplico la actualización del flujo 0.10.1 → 0.10.2? a) en version/1.0.5, en un commit propio; b) en una rama nueva desde main (chore/gw-0.10.2) con su propio PR
- Recommendation: a) en la propia version/1.0.5: va a main con la 1.0.5 y la revisión ya excluye lo copiado del flujo; evita otro PR y el lío del ledger sin commit
- Answer: a
- Answered: 2026-12-08

## Q-155
- Refs:
- Status: answered
- Asked: 2026-12-08
- Question: ¿Apruebas los cambios que pide la actualización? (1) apply.py --update: 85 archivos del flujo, 2 scripts nuevos (changelog.py, gvsd.py), 2 notas personales (gw-media-content*.md), merge de .claude/gw.json (versión) y de .claude/settings.json (gancho PreToolUse con el matcher ^mcp__.*github.*__|^Bash$, que el modo automático pide permiso para tocar); (2) en AGENTS.md la línea de branchCheck pasa a decir «el check completo» porque tu branchCheck es full (ahora dice, mal, «solo los tests relacionados»); resto de AGENTS.md, CLAUDE.md, REVIEW.md, GLOSSARY.md, bitácora y gw-opt-tokens.md: solo la marca v0.10.2; (3) git config core.hooksPath .githooks (hoy es una ruta absoluta y los worktrees corren los ganchos de otra rama); (4) .gitignore: añadir .claude/worktrees/
- Recommendation: ok a todo
- Answer: ok
- Answered: 2026-12-08

## Q-156
- Refs: T38
- Status: answered
- Asked: 2026-12-08
- Question: Retro 1.0.5, P1: ¿añado un test en scripts/ que falle si un scripts/test_*.py tiene código después de su bloque __main__?
- Recommendation: ok
- Answer: ok
- Answered: 2026-12-08

## Q-157
- Refs: T38
- Status: answered
- Asked: 2026-12-08
- Question: Retro 1.0.5, P2: ¿abro T39 en la 1.0.6 para barrer los 3 leves de scripts/check_changelog.py (HEAD separado en pre-push, Cargo.lock sin comparar, workspace_version duplicada)?
- Recommendation: ok
- Answer: ok
- Answered: 2026-12-08

## Q-158
- Refs: T38
- Status: answered
- Asked: 2026-12-08
- Question: Retro 1.0.5, P3: ¿dejo para Galivelop-workflow que gw-update resuma la actualización (o la lea un subagente) en vez de leer el CHANGELOG, el dry-run y los diffs en la sesión principal?
- Recommendation: ok
- Answer: ok
- Answered: 2026-12-08

## Q-159
- Refs: T40
- Status: answered
- Asked: 2026-12-08
- Question: Recursos de marca del Instalador: ¿qué piezas lleva la nueva sección de docs/marca.md?
- Recommendation: a) Monograma GVT (el 59 aprobado el 2026-12-05) en dos SVG: una tinta con currentColor para la cabecera y la banda, y cuadrado índigo vivo #6C5CE7 con chaflán 28/128 para el icono; PNG 16, 24, 32, 48, 64, 128, 256 y 512; .ico de 16 a 256; BMP de 24 bits para el NSIS (cabecera 150×57 y lateral 164×314); imagen social de GitHub 1280×640. Las capturas las hace este repo.
- Answer: ok
- Answered: 2026-12-08

## Q-160
- Refs: T40
- Status: answered
- Asked: 2026-12-08
- Question: ¿El Instalador (o el Mod) lleva voces o sonidos?
- Recommendation: b) Sin audio: el Instalador no suena (carácter sereno, nada se mueve) y voice-generator no tiene sonidos de interfaz hasta su F7. Se apunta «sin audio» en la marca y se reabre si hay vídeo de presentación con locución.
- Answer: ok
- Answered: 2026-12-08

## Q-161
- Refs: T40
- Status: answered
- Asked: 2026-12-08
- Question: ¿A qué repos se piden los recursos con gvsd?
- Recommendation: c) Una sola Petición, tipo activo, a galivelop-image-generator con todo el paquete. Portal no: ya tiene el monograma y la OG de Terminal. Voice-generator no, por la 2.
- Answer: ok
- Answered: 2026-12-08

## Q-162
- Refs: P-wttvg0
- Status: answered
- Asked: 2026-12-08
- Question: Petición P-wttvg0 de galivelop-runtime: que la Tabla de trabajo lea también `grun status --json` (quién tiene GPU/CPU, quién espera, aviso `ollama_without_gpu`) para decir por qué espera un modelo de IA local. Dice que T23 está «hecha como diseño», pero T23 ya está implementada (0.3). a) aceptar con una fila nueva en la 1.1.0; b) aceptar y hacerlo en la 1.0.6; c) rechazar
- Recommendation: a) aceptar y entregar solo una fila nueva del roadmap en la 1.1.0 (evolutivo, no arreglo); cuesta un commit de docs ahora y la implementación después, en mod/hooks/register.tsx
- Answer: a
- Answered: 2026-12-08

## Q-163
- Refs: T40
- Status: answered
- Asked: 2026-12-08
- Question: P-pjh5mp sigue solo con ack de galivelop-image-generator. ¿a) T40 a la 1.0.7 y cerrar la 1.0.6 ya, o b) esperar la Entrega con la 1.0.6 abierta?
- Recommendation: a) pasar T40 a la 1.0.7 y cerrar ya la 1.0.6 (revisión, retro, PR); la 1.0.6 solo trae T39 y la Entrega sigue en ack
- Answer: a
- Answered: 2026-12-08

## Q-164
- Refs: T40
- Status: answered
- Asked: 2026-12-08
- Question: T40 está bloqueada: P-pjh5mp solo tiene el acuse de recibo, sin Entrega, y es la única tarea abierta de la 1.0.7. ¿Qué hacemos? a) esperar a la Entrega; b) cerrar la 1.0.7 solo con T42 (a main) y pasar T40 a la 1.0.8; c) empezar la 1.1 (T27, T28 o T41) en una rama aparte mientras llega
- Recommendation: a) esperar: galivelop-image-generator está con su PR #39 (nota-090) y la Petición es de hoy; mientras, nada en la rama
- Answer: a
- Answered: 2026-12-08

## Q-165
- Refs:
- Status: answered
- Asked: 2026-12-08
- Question: ¿Dónde van «¿Qué es?», el Manual y las preguntas frecuentes? a) una vista «Ayuda» en el Instalador (qué es, qué toca en tu equipo, preguntas frecuentes, privacidad y licencias) y el manual completo del Mod en el README, enlazado desde ella; b) el manual completo también dentro del Instalador, en español e inglés
- Recommendation: a) una vista «Ayuda» corta en el Instalador y el manual completo en el README, enlazado desde ella
- Answer: a
- Answered: 2026-12-08

## Q-166
- Refs:
- Status: answered
- Asked: 2026-12-08
- Question: ¿Aviso legal y política de privacidad formales en el Instalador? a) no: una nota de privacidad corta (no recoge ni envía datos; la instalación descarga el Mod de GitHub con Claude Code; el Mod solo consulta servidores de IA en 127.0.0.1) y «no afiliado a Anthropic»; b) sí, textos legales completos
- Recommendation: a) sin aviso legal: no es una web ni recoge datos; basta una nota de privacidad dentro de «Ayuda»
- Answer: a
- Answered: 2026-12-08

## Q-167
- Refs:
- Status: answered
- Asked: 2026-12-08
- Question: ¿En qué versión? Hoy los paquetes no incluyen las licencias de las fuentes incrustadas (OFL: Literata, JetBrains Mono, Big Shoulders Display) ni las de las crates (MIT/Apache), y esas licencias lo exigen. a) los avisos de licencias en la 1.0.7 como arreglo, y la vista «Ayuda» en la 1.1; b) todo en la 1.1
- Recommendation: a) los avisos de licencias en la 1.0.7, como arreglo, y la vista «Ayuda» en la 1.1 (es un evolutivo)
- Answer: a
- Answered: 2026-12-08

## Q-168
- Refs: T43
- Status: answered
- Asked: 2026-12-08
- Question: El pre-push rechaza Terceros-crates.txt (T43) por las 122 direcciones de correo de los avisos de copyright de terceros (expat y otros), que no se pueden quitar. ¿Cómo seguimos? a) no guardarlo en el repo: paquetes.yml instala cargo-about y lo genera antes de empaquetar (sin test de huella); b) añadir esas direcciones a privateCheck.allowEmails de .claude/gw.json y mantenerlas al regenerar. En los dos casos se rehacen los 6 commits sin subir (reset --soft a 08e1e8f y 3 commits nuevos)
- Recommendation: a) generarlo al empaquetar: ninguna dirección en el repo y nunca desfasado
- Answer: a
- Answered: 2026-12-08

## Q-169
- Refs:
- Status: answered
- Asked: 2026-12-10
- Question: ¿Qué toca ahora: la 1.1.0 (T27, T28, T41, T44) o la 1.0.13 con lo que salga de tus pruebas?
- Recommendation: 1.1.0 empezando por T44 (vista Ayuda), salvo que tus pruebas hayan sacado fallos: entonces 1.0.13 primero
- Answer: a, empezando por T44
- Answered: 2026-12-10

## Q-170
- Refs: T44
- Status: answered
- Asked: 2026-12-10
- Question: La nota de privacidad decidida en Q-166 dice que el Mod solo consulta servidores de IA en 127.0.0.1, pero para Ollama usa OLLAMA_HOST, que puede ser otro equipo. a) La vista dice eso (como está hecha); b) cambiar el Mod para que solo consulte esta máquina
- Recommendation: a) mantener la frase que dice lo que hace el código y corregir el contrato de T44
- Answer: a
- Answered: 2026-12-11

## Q-171
- Refs: T41
- Status: answered
- Asked: 2026-12-11
- Question: T41: ¿cómo salen en la Tabla de trabajo en segundo plano los titulares y las esperas de GPU/CPU de grun, que no dicen para qué modelo son? a) filas propias (tipo grun, recurso, app, estado trabaja/espera, desde cuándo), solo cuando hay titular o espera, sin contar como activas; b) solo un texto en la Descripción de las filas de modelos de Ollama
- Recommendation: a) filas propias solo cuando hay titular o espera
- Answer: a
- Answered: 2026-12-11

## Q-172
- Refs: T41
- Status: answered
- Asked: 2026-12-11
- Question: T41: el aviso status.ollama_without_gpu (modelos de Ollama cargados sin que nadie tenga la GPU), ¿dónde sale? a) en la Descripción de esas filas de modelo, si la sesión no tiene otra que poner; b) además un toast la primera vez
- Recommendation: a) en las filas de Ollama
- Answer: a
- Answered: 2026-12-11

## Q-173
- Refs: T54
- Status: answered
- Asked: 2026-12-11
- Question: ¿Apruebas la retro de la 1.1.1?
- Recommendation: sí: aprobarla sin cambios (P1 no abrir barrido, P2 nada que aplicar)
- Answer: sí, aprobada sin cambios
- Answered: 2026-12-11

## Q-174
- Refs: T54
- Status: answered
- Asked: 2026-12-11
- Question: ¿Envío las tres notas «For Galivelop-workflow» de la retro como Petición de gvsd a ese repo?
- Recommendation: sí: como una sola Petición con las tres notas
- Answer: sí, una sola Petición
- Answered: 2026-12-11

## Q-175
- Refs: T54
- Status: answered
- Asked: 2026-12-11
- Question: ¿Llevo la 1.1.1 a main por pull request y la fusiono?
- Recommendation: sí, tras la fase 3 y con el CI del PR en verde
- Answer: sí
- Answered: 2026-12-11

## Q-176
- Refs: T54
- Status: answered
- Asked: 2026-12-11
- Question: ¿Creo y subo el tag v1.1.1, que publica la release con los paquetes?
- Recommendation: sí: como en la 1.1.0, el tag dispara paquetes.yml y publica la release
- Answer: sí
- Answered: 2026-12-11

## Q-177
- Refs:
- Status: answered
- Asked: 2026-12-11
- Question: Petición P-ws75p0 de galivelop-marketplace: añadir galivelop-product.json y publicarlo en una release estable. ¿a) aceptar, en una 1.1.2 ahora; b) aceptar, dentro de la 1.2.0; c) rechazar?
- Recommendation: a) aceptar y publicarla ya como 1.1.2 (solo el manifiesto y la release), antes de abrir la 1.2.0
- Answer: a
- Answered: 2026-12-11

## Q-178
- Refs: T55
- Status: answered
- Asked: 2026-12-11
- Question: Retro 1.1.2, P1: ¿pongo la carpeta del pre-push fuera de /tmp (worktreeDir en .claude/gw.json)?
- Recommendation: Sí
- Answer: a
- Answered: 2026-12-11

## Q-179
- Refs: T55
- Status: answered
- Asked: 2026-12-11
- Question: Retro 1.1.2, P2: ¿corrijo en esta rama que el test del manifiesto lea la subida real y falle sin platforms?
- Recommendation: Sí
- Answer: a
- Answered: 2026-12-11

## Q-180
- Refs: T55
- Status: answered
- Asked: 2026-12-11
- Question: Retro 1.1.2, P3: ¿abro el barrido T56 en la 1.2.0 con los leves de plugin.rs?
- Recommendation: Sí
- Answer: a
- Answered: 2026-12-11

## Q-181
- Refs: T55
- Status: answered
- Asked: 2026-12-11
- Question: 1.1.2: ¿confirmas PR a main, fusión con CI en verde, tag v1.1.2 y entrega de P-ws75p0?
- Recommendation: Sí
- Answer: a
- Answered: 2026-12-11

## Q-182
- Refs: T28
- Status: answered
- Asked: 2026-12-11
- Question: Plan 2.0: ¿el Panel crece con varias vistas (Sesión, Máquina, Procesos, Ecosistema) en vez de una sola pantalla? Se decide en T57.
- Recommendation: Sí, vistas
- Answer: sí, con vistas: la mini (/gvterm) comprimida, la completa muestra todo lo que quepa y cada vista específica el detalle de sus procesos
- Answered: 2026-12-11

## Q-183
- Refs: T28
- Status: answered
- Asked: 2026-12-11
- Question: Plan 2.0: ¿los procesos en segundo plano solo se muestran, o también se pueden parar desde el Panel?
- Recommendation: Solo mostrar hasta la 2.0
- Answer: solo mostrar hasta la 2.0 (recomendación)
- Answered: 2026-12-11

## Q-184
- Refs: T28
- Status: answered
- Asked: 2026-12-11
- Question: Plan 2.0: ¿se guarda un historial de muestras por sesión en disco (con tope, nunca subido) para gráficas y para el flujo?
- Recommendation: Sí
- Answer: sí
- Answered: 2026-12-11

## Q-185
- Refs: T28
- Status: answered
- Asked: 2026-12-11
- Question: Plan 2.0: ¿tienes un Mac para probar? Si no, macOS sigue en Ideas y la 2.0.0 es el contrato JSON más Windows a la par.
- Recommendation: Depende de ti
- Answer: no: macOS sigue en Ideas
- Answered: 2026-12-11

## Q-186
- Refs: T28
- Status: answered
- Asked: 2026-12-11
- Question: Plan 2.0: ¿apruebas docs/records/plan-hasta-2.0.0.md (1.2.0 a 2.0.0) para pasarlo al roadmap?
- Recommendation: Sí, con los cambios que digas
- Answer: sí
- Answered: 2026-12-11

## Q-187
- Refs: T57
- Status: answered
- Asked: 2026-12-11
- Question: T57: ¿la vista que «muestra todo lo que quepa» es la General, la que abre /gvterm por defecto, la misma en el Panel y en pantalla completa (/gvterm full)?
- Recommendation: Sí: General por defecto, igual en el Panel y en pantalla completa; la pantalla completa solo deja caber más
- Answer: ok
- Answered: 2026-12-11

## Q-188
- Refs: T57
- Status: answered
- Asked: 2026-12-11
- Question: T57: ¿se cambia de vista con una fila de botones dentro del Panel (teclas 1 a 5 con el Panel enfocado, o clic) y con /gvterm <vista>, en vez de un Panel por vista con las pestañas de Claude Code?
- Recommendation: Un solo Panel con una fila de botones de vista (teclas 1 a 5 y clic) y /gvterm <vista>
- Answer: ok
- Answered: 2026-12-11

## Q-189
- Refs: T57
- Status: answered
- Asked: 2026-12-11
- Question: T57: ¿el reparto de datos por vista es el propuesto?
- Recommendation: Sí, el reparto propuesto (Sesión: SESIÓN, USO, LÍMITES, FLUJO; Máquina: medidas y modelos locales; Procesos: Tabla de trabajo en segundo plano con RAM y CPU, servicios conocidos y el check; Ecosistema: gvsd, grun, gimg, gvoice, watch)
- Answer: ok
- Answered: 2026-12-11

## Q-190
- Refs: T57
- Status: answered
- Asked: 2026-12-11
- Question: T57: ¿la General pone un bloque resumido por vista, en orden Sesión, Procesos, Máquina, Ecosistema, omitiendo los vacíos y quitando bloques del final si no caben?
- Recommendation: Sí: un bloque por vista en orden Sesión, Procesos, Máquina, Ecosistema; se omite el bloque sin nada que decir y, si no cabe, se quitan bloques enteros desde el final y su botón lo marca
- Answer: ok
- Answered: 2026-12-11

## Q-191
- Refs: T57
- Status: answered
- Asked: 2026-12-11
- Question: T57: ¿la mini (/gvterm mini) sigue en una fila y solo gana trozos de Atención?
- Recommendation: Sí: la mini sigue en una fila y solo gana trozos de Atención (RAM o disco bajos, Buzón con algo, grun esperando), con la prioridad más baja salvo la Atención
- Answer: ok
- Answered: 2026-12-11

## Q-192
- Refs: T57
- Status: answered
- Asked: 2026-12-11
- Question: T57: ¿la Línea de estado se queda como está en T57?
- Recommendation: Sí: T57 no cambia la Línea de estado
- Answer: ok
- Answered: 2026-12-11

## Q-193
- Refs: T57
- Status: answered
- Asked: 2026-12-11
- Question: T57: ¿/gvterm reabre la última vista usada en la sesión?
- Recommendation: Sí: /gvterm reabre la última vista usada en la sesión; /gvterm general vuelve a la General
- Answer: ok
- Answered: 2026-12-11

## Q-194
- Refs: T57
- Status: answered
- Asked: 2026-12-11
- Question: T57: ¿los nombres de pantalla son General, Sesión, Máquina, Procesos y Ecosistema, con Proceso como término nuevo del glosario?
- Recommendation: Sí: vistas General, Sesión, Máquina, Procesos y Ecosistema (Overview, Session, Machine, Processes, Ecosystem); Proceso = proceso del sistema con RAM y CPU, distinto del Trabajo en segundo plano
- Answer: ok
- Answered: 2026-12-11

## Q-195
- Refs: T57
- Status: answered
- Asked: 2026-12-11
- Question: T57: ¿T57 monta ya en la 1.2.0 las vistas con los datos que hay, y las tareas siguientes las llenan?
- Recommendation: Sí: T57 cierra la spec y monta en la 1.2.0 las vistas y sus botones con los datos que ya hay (Máquina: temperaturas y Modelos de IA local; Procesos: la Tabla; Ecosistema: grun); T28 y las versiones siguientes las llenan
- Answer: ok
- Answered: 2026-12-11

## Q-196
- Refs: T57
- Status: answered
- Asked: 2026-12-11
- Question: T57: ¿los cinco botones salen siempre y una vista vacía dice qué falta?
- Recommendation: Sí: los cinco botones salen siempre, con número fijo; una vista sin datos dice qué falta y cómo tenerlo (por ejemplo, que grun no está instalado)
- Answer: ok
- Answered: 2026-12-11

## Q-197
- Refs: T57
- Status: answered
- Asked: 2026-12-11
- Question: T57: ¿cada botón lleva el peor Estado de su vista y «…» si su bloque no cupo en la General?
- Recommendation: Sí: cada botón lleva el peor Estado de su vista (✗ magenta fallo, ◌ ámbar atención) y «…» si en la General su bloque no cupo
- Answer: ok
- Answered: 2026-12-11

## Q-198
- Refs: T57
- Status: answered
- Asked: 2026-12-11
- Question: T57: ¿en un Panel estrecho (menos de 62 columnas) los botones se acortan a número e inicial salvo el activo?
- Recommendation: Sí: por debajo de 62 columnas los botones se quedan en número e inicial (1 G, 2 S…), salvo el de la vista activa, que guarda su nombre
- Answer: ok
- Answered: 2026-12-11

## Q-199
- Refs: T57
- Status: answered
- Asked: 2026-12-11
- Question: T57: ¿/gvterm <vista> deja el teclado en el prompt?
- Recommendation: Sí: /gvterm <vista> no quita el teclado al prompt; las teclas 1 a 5 valen tras ctrl+x tab o un clic en el Panel
- Answer: ok
- Answered: 2026-12-11

## Q-200
- Refs: T57
- Status: answered
- Asked: 2026-12-11
- Question: T57: ¿cada vista pide su altura y el Panel cambia de alto al cambiar de vista?
- Recommendation: Sí: cada vista pide su altura, como hoy el Panel, y cambiar de vista cambia la altura
- Answer: ok
- Answered: 2026-12-11

## Q-201
- Refs: T57
- Status: answered
- Asked: 2026-12-11
- Question: T57: ¿a pantalla completa la General da más detalle por bloque mientras quepa?
- Recommendation: Sí: a pantalla completa la General da más detalle en cada bloque (por ejemplo, todas las filas de Procesos y no solo las activas), en el mismo orden, mientras quepa
- Answer: ok
- Answered: 2026-12-11

## Q-202
- Refs: T57
- Status: answered
- Asked: 2026-12-11
- Question: T57: ¿/gvterm acepta los nombres de vista en español sin tilde y en inglés, sin órdenes nuevas?
- Recommendation: Sí: /gvterm acepta los nombres en español sin tilde y en inglés (general/overview, sesion/session, maquina/machine, procesos/processes, ecosistema/ecosystem); sin órdenes /gvterm-<vista> nuevas
- Answer: ok
- Answered: 2026-12-11

## Q-203
- Refs: T75
- Status: answered
- Asked: 2026-12-13
- Question: ¿Confirmas el cambio de T75: con contexto o límite ≥85 % el botón de Sesión da ✗ (antes ◌)? a) sí · b) volver a ◌
- Recommendation: a: el botón de Sesión pasa a ✗ (Error) con contexto o límite ≥85 %, igual que el magenta de la barra
- Answer: a
- Answered: 2026-12-13

## Q-204
- Refs: T75
- Status: answered
- Asked: 2026-12-13
- Question: El comentario de los 2 s de grun (T41) pide leer grun/status.py de galivelop-runtime. a) leerlo ahora con un subagente y cerrar T75 en la 1.2.1 · b) pasarlo a T76
- Recommendation: a: un subagente haiku lee grun/status.py (TIMEOUT_S) de galivelop-runtime y el comentario se cierra en la 1.2.1; así T75 queda hecha entera
- Answer: a
- Answered: 2026-12-13

## Q-205
- Refs: T75
- Status: answered
- Asked: 2026-12-13
- Question: Barrido de leves para la siguiente versión: T76 con los 3 leves de panel.test.ts (/gvterm-full con isFullscreen falso; filas de grun fuera de /gvterm mini y la Línea de estado; peorEstado por botón con ◌ y ✗ de Máquina). a) sí, en la 1.2.2 · b) otra selección · c) no
- Recommendation: a: T76 en la 1.2.2 con los 3 leves de mod/hooks/panel.test.ts (líneas 65, 137 y 139 de pending.md)
- Answer: a
- Answered: 2026-12-13

## Q-206
- Refs: T75
- Status: answered
- Asked: 2026-12-13
- Question: Gasto: roadmap.md se leyó 7 veces con sed -n por rangos (61k arrastrados) porque wholeReadDenyPaths solo para lecturas enteras. a) proponer al flujo que whole-read.py avise también de rangos con sed/head/tail sobre una ruta denegada · b) no
- Recommendation: a: se apunta en la retro, «Para Galivelop-workflow»; no se toca la copia local del guarda
- Answer: a
- Answered: 2026-12-13

## Q-207
- Refs: T76
- Status: answered
- Asked: 2026-12-13
- Question: Retro 1.2.2, P1: ¿añado a .claude/gw/gw-orchestrate-dealer.md que el encargo de un worker que cierra tarea pide la línea de CHANGELOG.md bajo ## X.Y.Z?
- Recommendation: aplicar
- Answer: aplicar
- Answered: 2026-12-13

## Q-208
- Refs: T76
- Status: answered
- Asked: 2026-12-13
- Question: Retro 1.2.2, P2: ¿pongo checkLockWait: 1800 en .claude/gw.json para que un push espere al check en marcha en vez de fallar?
- Recommendation: aplicar
- Answer: aplicar
- Answered: 2026-12-13

## Q-209
- Refs: T76
- Status: answered
- Asked: 2026-12-13
- Question: Retro 1.2.2, P3: ¿abro T77 (barrido de los 3 leves de mod/hooks/panel.test.ts) para la 1.2.3, solo ese archivo o junto a pane/palette/ia-local.test.ts?
- Recommendation: aplicar: T77 en 1.2.3 con los 3 leves de panel.test.ts
- Answer: T77 en 1.2.3 solo panel.test.ts
- Answered: 2026-12-13

## Q-210
- Refs: T76
- Status: answered
- Asked: 2026-12-13
- Question: Retro 1.2.2, P4: ¿dejo para Galivelop-workflow las mejoras de push.sh (avisar del candado del check) y red-without-fix.sh (--mutate)?
- Recommendation: aplicar: dejarlo en la retro para el flujo
- Answer: dejarlo en la retro para el flujo
- Answered: 2026-12-13

## Q-211
- Refs: T77
- Status: answered
- Asked: 2026-12-13
- Question: Retro 1.2.3, P1: ¿un barrido que solo toca tests deja de abrir versión propia?
- Recommendation: Sí
- Answer: sí
- Answered: 2026-12-13

## Q-212
- Refs: T77
- Status: answered
- Asked: 2026-12-13
- Question: Retro 1.2.3, P2: ¿dejar en gw-opt-tokens.md solo las 3 últimas referencias medidas?
- Recommendation: Sí
- Answer: sí
- Answered: 2026-12-13

## Q-213
- Refs: T77
- Status: answered
- Asked: 2026-12-13
- Question: Retro 1.2.3, P3: ¿hacer T78 (3 leves de ejecutor.rs) en la 1.2.4?
- Recommendation: Sí
- Answer: sí
- Answered: 2026-12-13

## Q-214
- Refs: T58
- Status: answered
- Asked: 2026-12-13
- Question: Siguiente cambio de producto: a) 1.3.0 con T58 (RAM, swap, disco, batería, red, GPU) y T80; b) 1.3.0 con T59 (modelos locales) y T80; c) otra cosa
- Recommendation: a: abrir la 1.3.0 con T58 (la máquina) y T80 en la misma rama
- Answer: a
- Answered: 2026-12-14

## Q-215
- Refs: T58
- Status: answered
- Asked: 2026-12-13
- Question: Publicación: a) tag y release v1.2.5; b) v1.2.4 y v1.2.5; c) nada por ahora
- Recommendation: a: publicar solo v1.2.5, que ya incluye la 1.2.4
- Answer: a
- Answered: 2026-12-14

## Q-216
- Refs: T59
- Status: answered
- Asked: 2026-12-14
- Question: T59 (G1): ¿qué datos de cada Modelo de IA local se leen y de dónde?
- Recommendation: Sí: de la misma petición de cada 10 s, sin procesos nuevos. Ollama: RAM y VRAM (size y size_vram) y cuándo se descarga (expires_at); llama.cpp y LM Studio no lo dan: celdas vacías. Tokens por segundo, fuera
- Answer: ok
- Answered: 2026-12-14

## Q-217
- Refs: T59
- Status: answered
- Asked: 2026-12-14
- Question: T59 (G1): «desde cuándo está cargado» no lo da ningún servidor: a) hora en que el Mod lo vio aparecer, vacía si ya estaba; b) primera vez que lo vio, aunque ya estuviera; c) fuera
- Recommendation: a) la hora en que el Mod lo vio aparecer (±10 s); vacía si ya estaba cargado en el primer sondeo o tras recargar el Mod
- Answer: a
- Answered: 2026-12-14

## Q-218
- Refs: T59
- Status: answered
- Asked: 2026-12-14
- Question: T59 (G2): ¿los Modelos de IA locales cuentan como Agentes?
- Recommendation: No cuentan: «Agentes» sigue contando solo subagentes; la columna Máquina gana una fila «IA local» con «n cargados» y, si alguno trabaja, «m trabaja»
- Answer: ok
- Answered: 2026-12-14

## Q-219
- Refs: T59
- Status: answered
- Asked: 2026-12-14
- Question: T59 (G3): ¿qué gana la Línea de estado con los modelos locales y el segundo plano?
- Recommendation: Sí: un trozo «IA n» en el grupo de las temperaturas (celeste con ● si alguno trabaja; alga en reposo), de los primeros en quitarse (quita 1); el segundo plano sigue en la Espera (trabajando +n, espera: 2.º plano (n)) sin trozo propio
- Answer: ok
- Answered: 2026-12-14

## Q-220
- Refs: T59
- Status: answered
- Asked: 2026-12-14
- Question: T59 (G1): ¿la tabla de modelos de la Vista Máquina usa estas columnas?
- Recommendation: Sí: en la Vista Máquina la tabla de modelos cambia tres cabeceras: Tokens → Memoria («VRAM 4,8 GiB · RAM 1,2 GiB», solo las partes que no son 0), Tiempo → Cargado (hh:mm), Coste → Descarga («en 4 min» bajo 1 h, hh:mm si no, «nunca» con keep_alive -1); el tiempo desde la última acción pasa a la descripción («di hola · 2 min»)
- Answer: ok
- Answered: 2026-12-14

## Q-221
- Refs: T59
- Status: answered
- Asked: 2026-12-14
- Question: T59 (G1): ¿un modelo cargado en parte en RAM (size_vram < size) lleva Estado?
- Recommendation: No: sin Estado; la columna Memoria ya enseña la RAM y en la Deck Ollama puede ir entero en RAM (estaría siempre en ámbar); el aviso «sin turno» de grun sigue como está
- Answer: ok
- Answered: 2026-12-14

## Q-222
- Refs: T59
- Status: answered
- Asked: 2026-12-14
- Question: T59: ¿la General y la mini se quedan como están?
- Recommendation: Sí: la pieza «IA local: n» de la General se queda como está y la mini no cambia (Q-191)
- Answer: ok
- Answered: 2026-12-14

## Q-223
- Refs: T59
- Status: answered
- Asked: 2026-12-14
- Question: La Memoria de un modelo sale como VRAM 4.8 GiB (punto, como el resto de la Vista Máquina) y la ficha pone 4,8: ¿punto o coma?
- Recommendation: Dejar el punto y corregir el ejemplo de la ficha
- Answer: ok
- Answered: 2026-12-14

## Q-224
- Refs: T59
- Status: answered
- Asked: 2026-12-14
- Question: La fila «IA local» dice «1 cargado» y «2 trabajan» (con plural); la ficha escribe n cargados y m trabaja: ¿vale el plural?
- Recommendation: Dejar el plural
- Answer: ok
- Answered: 2026-12-14

## Q-225
- Refs: T59
- Status: answered
- Asked: 2026-12-14
- Question: Con algún modelo trabajando, toda la fila «IA local» va en celeste con ●, no solo «· m trabaja»: ¿vale?
- Recommendation: Dejar la fila entera en celeste
- Answer: ok
- Answered: 2026-12-14

## Q-226
- Refs: T61
- Status: answered
- Asked: 2026-12-16
- Question: T61: ¿cómo se calcula el pico de memoria de una tarea en segundo plano?
- Recommendation: El mayor de dos valores: la suma de RAM del árbol en cada lectura (cada 10 s) y el pico propio (VmHWM) de su proceso más grande; una tarea que acaba antes de la primera lectura enseña —
- Answer: ok
- Answered: 2026-12-16

## Q-227
- Refs: T61
- Status: answered
- Asked: 2026-12-16
- Question: T61: lo que corre en un contenedor (el cargo del check, vía distrobox) no cuelga de Claude Code y T60 no lo enseña: ¿se cuenta como de la sesión?
- Recommendation: Sí: los procesos con CLAUDE_PID de esta sesión cuentan como suyos, también en la lista de T60; del entorno solo se lee si esa línea está, nunca su contenido
- Answer: ok
- Answered: 2026-12-16

## Q-228
- Refs: T61
- Status: answered
- Asked: 2026-12-16
- Question: T61: ¿dónde salen la memoria y el pico de una tarea?
- Recommendation: En la celda Tokens, vacía en esas filas: la RAM de ahora mientras corre y «pico 1.2 GiB» al terminar; y en el aviso de fin, «· 3m12 · pico 1.2 GiB»
- Answer: ok
- Answered: 2026-12-16

## Q-229
- Refs: T61
- Status: answered
- Asked: 2026-12-16
- Question: T61: ¿se guarda el pico después de que la fila desaparezca?
- Recommendation: No: se va con la fila a los 30 s; el historial es T67 (1.6)
- Answer: ok
- Answered: 2026-12-16

## Q-230
- Refs: T61
- Status: answered
- Asked: 2026-12-16
- Question: T61: ¿qué check se enseña como «en curso»?
- Recommendation: Cualquier check de este repo, lo lance quien lo lance (otra sesión, un terminal o el pre-push); en un repo sin Galivelop-workflow no sale nada
- Answer: ok
- Answered: 2026-12-16

## Q-231
- Refs: T61
- Status: answered
- Asked: 2026-12-16
- Question: T61: ¿qué enseña el check en curso y en qué Vistas?
- Recommendation: Una fila «Check 9/11 · cargo clippy · 40s de 2m10 · 3.6 GiB» en la Vista Procesos y en la General; en el mini, no
- Answer: ok
- Answered: 2026-12-16

## Q-232
- Refs: T61
- Status: answered
- Asked: 2026-12-16
- Question: T61: ¿qué carpeta se mide y cada cuánto?
- Recommendation: La carpeta entera donde corre el paso (raíz del repo o worktree temporal), con lo ignorado por git; se mide al cambiar de paso y como mucho una vez por minuto, con tope de 5 s
- Answer: ok
- Answered: 2026-12-16

## Q-233
- Refs: T61
- Status: answered
- Asked: 2026-12-16
- Question: T61: ¿se barren aquí los 7 leves de T60 que están en pending.md?
- Recommendation: Sí: T61 cambia esas mismas funciones; entran los 7 en su primer trozo
- Answer: ok
- Answered: 2026-12-16

## Q-234
- Refs: T64
- Status: answered
- Asked: 2026-12-19
- Question: ¿T64 sabe si gimg corre solo con 'gimg --json serve --status' (la CLI no dice modelo cargado; /api/health solo da engine, worker y paused)?
- Recommendation: Sí: solo la CLI, 'gimg --json serve --status' (running, url, pid, startedAt), con tope de 5 s y solo con la Vista Ecosistema o la General a la vista; nada de HTTP desde el Mod
- Answer: ok
- Answered: 2026-12-19

## Q-235
- Refs: T64
- Status: answered
- Asked: 2026-12-19
- Question: ¿Se envían ya dos Peticiones con gvsd send: a gimg, estado ampliado en JSON (modelo cargado, trabajo en curso, schema); a gvoice, que no tiene status ni lanzador instalado, un 'gvoice --json status'?
- Recommendation: Sí, las dos ahora con la skill gvsd-send: a galivelop-image-generator, que 'serve --status --json' lleve schema, engine, worker, paused, modelo cargado y trabajo en curso; a galivelop-voice-generator, un 'gvoice --json status' con lo mismo y un lanzador 'gvoice' en ~/.local/bin
- Answer: ok
- Answered: 2026-12-19

## Q-236
- Refs: T64
- Status: answered
- Asked: 2026-12-19
- Question: ¿Qué enseña T64 mientras no llegan las Entregas?
- Recommendation: Solo gimg con lo de hoy: 'gimg · en marcha · :8737 · 2h' (puerto y tiempo desde startedAt); gvoice no sale hasta su Entrega (su proceso ya lo enseña la Vista Procesos de T60)
- Answer: ok
- Answered: 2026-12-19

## Q-237
- Refs: T64
- Status: answered
- Asked: 2026-12-19
- Question: ¿Dónde salen los servicios en el Panel?
- Recommendation: Vista Ecosistema: un bloque Servicios tras Buzón, grun y cola, con 'parado' si gimg está instalado pero no corre y sin fila si no está instalado; en la General, solo si alguno corre
- Answer: ok
- Answered: 2026-12-19

## Q-238
- Refs: T64
- Status: answered
- Asked: 2026-12-19
- Question: ¿Se parte T64: se cierra con lo que hay hoy y lo cargado va a una fila nueva que espera a las Entregas?
- Recommendation: Sí: T64 se cierra con gimg y las dos Peticiones enviadas; una fila nueva en 1.5 (T85, 'qué tienen cargado gimg y gvoice') espera a las Entregas
- Answer: ok
- Answered: 2026-12-19

## Q-239
- Refs: T65
- Status: answered
- Asked: 2026-12-19
- Question: T65, fuente: galivelop-watch (gvwatch) no escribe registros, solo leerá (sin implementar, H2-H7) los watch/*.jsonl que escribe gvc (galivelop-developer) en ~/.local/state/galivelop-code/watch/ (start, sample cada 5 s, cooldown, cut, end; sin schema). ¿El Mod lee esos JSONL directamente (a), espera a gvwatch --json, gvwatch.report/0, que es un informe a posteriori y no en vivo (b), o pide a gvc una orden de estado (c)?
- Recommendation: a) leer en el Mod los watch/*.jsonl de gvc (el bloque abierto y el último cerrado); gvwatch sigue siendo el informe de después
- Answer: a
- Answered: 2026-12-19

## Q-240
- Refs: T65
- Status: answered
- Asked: 2026-12-19
- Question: T65, alcance: galivelop-forge no tiene CLI, ni ejecuciones, ni métricas (TrainingRun solo diseñado, bloqueado por grun). ¿Se rehace T65 como «Vigilancia de gvc: el bloque vigilado en curso y el último» y lo de forge pasa a una fila nueva para cuando forge lance entrenamientos?
- Recommendation: sí: T65 pasa a ser la Vigilancia de gvc; los fine-tunes de forge, a una fila nueva de 1.8+ cuando exista TrainingRun y grun
- Answer: sí
- Answered: 2026-12-19

## Q-241
- Refs: T65
- Status: answered
- Asked: 2026-12-19
- Question: T65, qué muestra: ¿la fila del bloque abierto dice motor/modelo, tiempo, temperatura máxima del bloque y swap máximo, más el estado (enfriando, cortado), y la del último bloque cerrado dice duración, máxima, cómo acabó y hace cuánto, solo si acabó hace menos de 24 h?
- Recommendation: abierto: 'gvc · qwen3.5:9b · 12 min · máx 86 °C · swap 1,2 GiB' y, si toca, 'enfriando 2:10' o 'cortado: <motivo>'; cerrado: 'último: qwen3.5:9b · 8 min · máx 86 °C · acabó bien|cortado: <motivo> · hace 3 h', solo si acabó hace menos de 24 h; la temperatura actual no se repite (ya está en Máquina)
- Answer: ok
- Answered: 2026-12-19

## Q-242
- Refs: T65
- Status: answered
- Asked: 2026-12-19
- Question: T65, vivo o no: el registro no dice si el proceso sigue vivo (un bloque sin end puede ser un gvc muerto). ¿Se da por vivo solo si el boot_id del start es el del arranque actual y su pid existe, y si no se muestra como 'interrumpido'?
- Recommendation: sí: abierto y vivo si boot_id es el de ahora y el pid existe; si no, se trata como cerrado 'interrumpido' (sin end), con la hora de su última línea
- Answer: ok
- Answered: 2026-12-19

## Q-243
- Refs: T65
- Status: answered
- Asked: 2026-12-19
- Question: T65, dónde: ¿como gimg en T64, un bloque «Vigilancia» en la Vista Ecosistema (abierto y último) y en la General solo mientras hay un bloque vivo?
- Recommendation: sí: bloque «Vigilancia» en la Vista Ecosistema tras Servicios; en la General, solo la fila del bloque abierto y vivo
- Answer: ok
- Answered: 2026-12-19

## Q-244
- Refs: T65
- Status: answered
- Asked: 2026-12-19
- Question: T65, contrato: el formato de watch/*.jsonl no lleva versión. ¿Se envía con gvsd una Petición a galivelop-developer para versionarlo ('schema': 'gvc.watch/1') y un Aviso a galivelop-watch de que el Mod lo lee en vivo? El Mod tolera que falte el campo.
- Recommendation: sí: Petición a developer (campo schema 'gvc.watch/1' en cada línea o en start, y que el formato es contrato) y Aviso a watch (el Panel lee en vivo; gvwatch, el informe)
- Answer: ok
- Answered: 2026-12-19

## Q-245
- Refs: T65
- Status: answered
- Asked: 2026-12-19
- Question: T65, vocabulario y forge: ¿entran en el glosario «Vigilancia» y «Bloque vigilado», y lo de forge va a una fila T86 en «Más adelante», bloqueada?
- Recommendation: sí: Vigilancia (watch log de gvc) y Bloque vigilado (de start a end) en GLOSSARY.md; los fine-tunes de forge, fila nueva T86 en una sección «Más adelante», bloqueada por TrainingRun y grun
- Answer: ok
- Answered: 2026-12-19

## Q-246
- Refs: T65
- Status: answered
- Asked: 2026-12-20
- Question: El gancho avisa de revisión de bloque atrasada: 1101 líneas en 18 commits desde origin/main (T62, T63, T84, T64) sin commit Findings:. ¿a) revisar ese bloque ahora, en esta sesión Opus, antes de T65; o b) /model sonnet y empezar T65 ya, dejando la revisión para después?
- Recommendation: a) Revisar ahora el bloque en esta sesión Opus (contexto limpio, no escribió ese código), commit con Findings, y luego /clear + /model sonnet para T65
- Answer: a
- Answered: 2026-12-20

## Q-247
- Refs: T66
- Status: answered
- Asked: 2026-12-20
- Question: T66, próxima ejecución de una tarea que se repite, pasado su primer salto (hoy solo «↻»). a) Recomendado: el Mod calcula el siguiente encaje de su `cron` (5 campos, hora local) más el desfase fijo de esa tarea (lo que separa el `nextFireAt` del alta del encaje exacto); cada `CronList` lo corrige con su `nextFireAt`. b) Solo se sabe tras un `CronList`; entre tanto, «↻» sin hora como hoy.
- Recommendation: a
- Answer: a
- Answered: 2026-12-20

## Q-248
- Refs: T66
- Status: answered
- Asked: 2026-12-20
- Question: T66, formato de la columna Tiempo de una programada. a) Recomendado: hasta 24 h, relativo como hoy («↻ en 12m», «↻ en 3h05»); desde 24 h, día y hora local («↻ lun 09:03»). b) Siempre la hora local («↻ 09:03», con el día si no es hoy). c) Las dos: «↻ en 12m · 09:03».
- Recommendation: a
- Answer: a
- Answered: 2026-12-20

## Q-249
- Refs: T66
- Status: answered
- Asked: 2026-12-20
- Question: T66, conciliar con `session_crons` de cada Stop (la lista entera de la sesión, sin hora). a) Recomendado: sí: una fila de CronCreate que no sale ya no está (saltó, caducó o la cerró un /loop), y una que sale sin fila (creada antes de cargar el Mod) entra con su `schedule` y su prompt; los despertares (ScheduleWakeup) no se concilian así porque su id no casa, siguen saliendo al pasar su hora. b) No: como hoy, solo CronList, CronDelete y la hora.
- Recommendation: a
- Answer: a
- Answered: 2026-12-20

## Q-250
- Refs: T66
- Status: answered
- Asked: 2026-12-20
- Question: T66, el mini y la Línea de estado (hoy «◌ 2 programadas»). a) Recomendado: sumar cuándo salta la más cercana: «◌ 2 programadas · en 12m». b) No cambian; la hora solo en la tabla.
- Recommendation: a
- Answer: a
- Answered: 2026-12-20

## Q-251
- Refs: T66
- Status: answered
- Asked: 2026-12-20
- Question: Retro 1.5.0, P1: ¿regla en el encargo y en REVIEW.md para que un test reescrito para mostrar menos contenido se devuelva como pregunta o cuente como hallazgo medio?
- Recommendation: sí
- Answer: sí
- Answered: 2026-12-20

## Q-252
- Refs: T66
- Status: answered
- Asked: 2026-12-20
- Question: Retro 1.5.0, P2: ¿proponer al flujo que commit-msg complete Refs: a partir de tipo(<id>): en vez de rechazar el commit?
- Recommendation: sí, a «For Galivelop-workflow»
- Answer: sí, a For Galivelop-workflow
- Answered: 2026-12-20

## Q-253
- Refs: T66
- Status: answered
- Asked: 2026-12-20
- Question: Retro 1.5.0, P3: ¿nota en gw-opt-tokens.md para leer mod/README.md con grep -n y una sola lectura por rangos?
- Recommendation: sí
- Answer: sí
- Answered: 2026-12-20

## Q-254
- Refs: T66
- Status: answered
- Asked: 2026-12-20
- Question: Retro 1.5.0, P4: ¿nota en gw-opt-tokens.md para lanzar siempre en segundo plano ci-status.py --wait?
- Recommendation: sí
- Answer: sí
- Answered: 2026-12-20

## Q-255
- Refs: T66
- Status: answered
- Asked: 2026-12-20
- Question: Retro 1.5.0, P5: ¿barrido T86 para la 1.5.1 con los leves de register.tsx? ¿Cuáles entran?
- Recommendation: sí, con los leves de T65 y T66
- Answer: sí, con los leves de T65 y T66
- Answered: 2026-12-20

## Q-256
- Refs: T66
- Status: answered
- Asked: 2026-12-20
- Question: Buzón (T62): ¿dejas poner un gvsd falso en ~/.local/bin unos minutos para ver cómo se pintan una Petición y un Aviso?
- Recommendation: sí, unos minutos y se restaura el real
- Answer: sí
- Answered: 2026-12-20

## Q-257
- Refs: T66
- Status: answered
- Asked: 2026-12-20
- Question: Vigilancia (T65): a 140 columnas la descripción de gvc se trunca en «último: mode…» (a 80 se lee más). ¿Se arregla en la 1.5.0?
- Recommendation: arreglarlo en la 1.5.0 antes del PR
- Answer: sí, arreglar en la 1.5.0
- Answered: 2026-12-20

## Q-258
- Refs: T66
- Status: answered
- Asked: 2026-12-20
- Question: Mini (T66): a 80 columnas pierde «· en 4m» de las programadas. ¿Se arregla ahora o va a T86?
- Recommendation: a T86 (1.5.1)
- Answer: sí, a T86
- Answered: 2026-12-20

## Q-259
- Refs: T65
- Status: answered
- Asked: 2026-12-20
- Question: Q-257 partía de una lectura errónea: a 140 columnas el Panel va a la derecha con ~62 columnas y a 80 ocupa las 78, así que a 140 hay menos sitio (el Buzón se corta igual). El worker limitó la columna Modelo a un tercio (43f8183, rama worktree-agent-a55f5547d25f0dd8a) sin reproducir un fallo. ¿Lo descartamos?
- Recommendation: descartarlo y dar T65 por bien en pantalla
- Answer: sí, descartarlo
- Answered: 2026-12-20

## Q-260
- Refs: T86
- Status: answered
- Asked: 2026-12-20
- Question: gw-opt-tokens 1.5.1, P1: un hallazgo de revisión sin arreglo obvio (aquí, el test de otoño que se saltaba en UTC) se reparte solo con el enfoque decidido en la sesión principal o por ti; el gw-worker Sonnet lo recibió abierto, investigó 20 llamadas (533k) y volvió con opciones, y el Opus con el enfoque cerrado lo hizo en 10 (290k). Ahorro: ~0,5 M por hallazgo así. Riesgo de calidad: ninguno; sigue el test rojo sin el arreglo. ¿Lo apunto?
- Recommendation: Sí: una línea en «Ajustes en vigor» de .claude/gw/gw-opt-tokens.md y, para el flujo, en «For Galivelop-workflow» de la retro
- Answer: ok
- Answered: 2026-12-20

## Q-261
- Refs: T86
- Status: answered
- Asked: 2026-12-20
- Question: gw-opt-tokens 1.5.1, P2: referencia medida del cierre de la 1.5.1: principal 34 llamadas (32 en Opus), contexto medio 73k, 2,47 M; subagentes 3 (47 llamadas), 1,79 M; total 4,26 M. ¿La apunto en «Referencias medidas»?
- Recommendation: Sí: sustituye la referencia más antigua (T77 de la 1.2.3)
- Answer: ok
- Answered: 2026-12-20

## Q-262
- Refs: T86
- Status: answered
- Asked: 2026-12-20
- Question: Retro 1.5.1, P1: regla en REVIEW.md («Tests»): un test que se salta o vuelve antes según la máquina (zona, idioma, sistema) es un hallazgo medio y la dependencia se inyecta; también propuesta al flujo. ¿La aplico?
- Recommendation: Sí
- Answer: ok
- Answered: 2026-12-20

## Q-263
- Refs: T86
- Status: answered
- Asked: 2026-12-20
- Question: Retro 1.5.1, P2: T87 en la 1.6, barrido de los 6 leves abiertos de register.tsx (esLectura, grunResumen, proximoVig, anchosTabla del mini, bytesVig, grep gvc|gdev del pid). ¿La creo, y con cuáles?
- Recommendation: Sí, con los 6
- Answer: ok
- Answered: 2026-12-20

## Q-264
- Refs: T86
- Status: answered
- Asked: 2026-12-20
- Question: Retro 1.5.1, P3: línea en gw-opt-tokens.md: el commit de un arreglo que subió de peldaño lleva Retries: <n> (d6b618e no lo lleva). ¿La aplico?
- Recommendation: Sí
- Answer: ok
- Answered: 2026-12-20

## Q-265
- Refs: T67
- Status: answered
- Asked: 2026-12-20
- Question: T67: ¿dónde se guarda el historial de muestras por sesión?
- Recommendation: En ${XDG_STATE_HOME:-~/.local/state}/gvterm/muestras/<id de sesión>.jsonl: fuera del repo, así nunca se sube
- Answer: ok
- Answered: 2026-12-20

## Q-266
- Refs: T67
- Status: answered
- Asked: 2026-12-20
- Question: T67: ¿cada cuánto se guarda una muestra?
- Recommendation: Una muestra cada 30 s (el refresco sigue a 10 s): unas 960 líneas en 8 h
- Answer: ok
- Answered: 2026-12-20

## Q-267
- Refs: T67
- Status: answered
- Asked: 2026-12-20
- Question: T67: ¿qué lleva cada muestra?
- Recommendation: Máquina (RAM, swap, disco de home y /tmp, temperatura CPU y GPU, batería, VRAM y uso de GPU, red) y los 5 procesos de más RAM (nombre, RAM, CPU), más el contexto de la sesión en tokens
- Answer: ok
- Answered: 2026-12-20

## Q-268
- Refs: T67
- Status: answered
- Asked: 2026-12-20
- Question: T67: ¿qué topes de tamaño?
- Recommendation: Tope de 2 MiB por archivo (al pasarlo se queda la mitad más reciente) y de 50 MiB en la carpeta (se borran las sesiones más viejas)
- Answer: ok
- Answered: 2026-12-20

## Q-269
- Refs: T67
- Status: answered
- Asked: 2026-12-20
- Question: T67: ¿qué gráficas pequeñas y dónde?
- Recommendation: En la vista Máquina, una línea de barras (▁▂▃▅▇) por RAM, temperatura de CPU y red, con lo que quepa del ancho (a 30 s, 60 columnas son 30 min); en pantalla completa también CPU y contexto
- Answer: ok
- Answered: 2026-12-20

## Q-270
- Refs: T68
- Status: answered
- Asked: 2026-12-21
- Question: T68 alcance: ¿el aviso de contexto que ya existe cubre «contexto cerca del tope» y no se cambia su lógica?
- Recommendation: Sí: el aviso del contexto (80 % del tope de compactación, se rearma bajo 50 %) ya cumple «contexto cerca del tope»; T68 solo lo pasa al mismo mecanismo que los nuevos
- Answer: ok
- Answered: 2026-12-21

## Q-271
- Refs: T68
- Status: answered
- Asked: 2026-12-21
- Question: T68 umbral: ¿se avisa solo al pasar a magenta (fallo), con los umbrales de T58, y no en ámbar?
- Recommendation: Solo en magenta, con los umbrales de T58 tal cual: RAM ≥95 %, disco (home o /tmp) ≥97 % o libre <512 MiB, batería ≤10 % sin cargar, CPU o GPU ≥85 °C; constantes fijas, sin configuración
- Answer: ok
- Answered: 2026-12-21

## Q-272
- Refs: T68
- Status: answered
- Asked: 2026-12-21
- Question: T68 picos: ¿hace falta que la condición dure dos lecturas seguidas antes de avisar?
- Recommendation: Sí: dos lecturas seguidas (20 s) en magenta antes de avisar, para que un pico suelto no avise
- Answer: ok
- Answered: 2026-12-21

## Q-273
- Refs: T68
- Status: answered
- Asked: 2026-12-21
- Question: T68 repetición: ¿un aviso por cruce, rearmado al volver a verde?
- Recommendation: Una vez por cruce: se rearma al volver a verde (por debajo del umbral ámbar), como el contexto
- Answer: ok
- Answered: 2026-12-21

## Q-274
- Refs: T68
- Status: answered
- Asked: 2026-12-21
- Question: T68 forma: ¿aviso de 15 s y sin cambios en la banda?
- Recommendation: Aviso de 15 s (AVISO_MAL_MS, el de los fallos); nada nuevo en la banda, que ya lleva el color de Estado
- Answer: ok
- Answered: 2026-12-21

## Q-275
- Refs: T68
- Status: answered
- Asked: 2026-12-21
- Question: T68 varias sesiones: ¿cada sesión avisa por su cuenta, sin quitar repetidos entre sesiones?
- Recommendation: No: cada sesión avisa en su terminal, sin archivo compartido
- Answer: ok
- Answered: 2026-12-21

## Q-276
- Refs: T68
- Status: answered
- Asked: 2026-12-21
- Question: T68 historial: ¿T68 no lee el historial de T67 ni avisa por tendencias?
- Recommendation: No: los avisos usan las lecturas en vivo (10 s); las tendencias ("el disco se llena en 1 h") quedan para otra tarea; se corrige T67.md
- Answer: ok
- Answered: 2026-12-21

## Q-277
- Refs: T68
- Status: answered
- Asked: 2026-12-21
- Question: T68 texto: ¿el aviso dice qué, cuánto y una pista (proceso que más RAM usa, disco, sensor)?
- Recommendation: Sí: qué, cuánto y una pista: RAM con el proceso que más usa; disco con cuál y cuánto libre; temperatura con CPU o GPU y °C; batería con % y «sin cargar»; textos en t(), en los dos idiomas
- Answer: ok
- Answered: 2026-12-21

## Q-278
- Refs: T68
- Status: answered
- Asked: 2026-12-21
- Question: T68 temperatura: en esta Deck la CPU está a 85 °C o más en el 47 % de las 1840 muestras (mediana 84,75 °C, máx. 95,9); ¿el aviso de temperatura va a 95 °C con rearme bajo 85 °C?
- Recommendation: Sí: el aviso de temperatura salta a 95 °C (CPU o GPU) y se rearma por debajo de 85 °C, no al volver a verde
- Answer: ok
- Answered: 2026-12-21

## Q-279
- Refs: T68
- Status: answered
- Asked: 2026-12-21
- Question: T68 colores de temperatura: ¿se suben también los umbrales de color de temperatura a 85/95 °C?
- Recommendation: Sí: los colores de temperatura pasan a ámbar desde 85 °C y magenta desde 95 °C, para que color y aviso usen el mismo umbral; los porcentajes (contexto, límites) siguen en 60/85
- Answer: ok
- Answered: 2026-12-21

## Q-280
- Refs: T68
- Status: answered
- Asked: 2026-12-21
- Question: T68 claves: ¿cada disco y cada sensor avisa y se rearma por separado?
- Recommendation: Sí: un aviso y un rearme por cada disco (home y /tmp) y por cada sensor (CPU y GPU)
- Answer: ok
- Answered: 2026-12-21

## Q-281
- Refs: T69
- Status: answered
- Asked: 2026-12-21
- Question: T69 alcance: ¿este repo escribe el resumen por sesión y enseña el gasto en el Panel, y el flujo (Petición) hace que metrics.py y /gw-opt-ai lo lean?
- Recommendation: Sí: aquí, el mod escribe el Resumen de sesión y el Panel enseña el gasto del día; al Galivelop-workflow le llega una Petición (gvsd) con el formato y lo que debe leer metrics.py y /gw-opt-ai. T69 se cierra al mandarla, no al llegar su Entrega
- Answer: ok
- Answered: 2026-12-21

## Q-282
- Refs: T69
- Status: answered
- Asked: 2026-12-21
- Question: T69 dónde vive el resumen: ¿un JSON por sesión en ~/.local/state/gvterm/resumenes/, reescrito cada 30 s y al cerrar, aparte de las muestras de T67 (que se recortan y se borran)?
- Recommendation: Una carpeta de resúmenes, ${XDG_STATE_HOME:-~/.local/state}/gvterm/resumenes/<id>.json, uno por sesión (mismo <id> que las muestras de T67 y que session del ledger), reescrito en cada muestra (30 s) y al cerrar; fuera del repo; se borran los de más de 365 días
- Answer: ok
- Answered: 2026-12-21

## Q-283
- Refs: T69
- Status: answered
- Asked: 2026-12-21
- Question: T69 duración del check: ¿la apunta check.sh (Petición al flujo) en vez de cronometrarla el mod?
- Recommendation: Que la mida el propio check: la Petición pide a check.sh que apunte cada pasada (hora, sha, segundos por orden, ok) en un JSONL; el mod no cronometra llamadas a Bash
- Answer: ok
- Answered: 2026-12-21

## Q-284
- Refs: T69
- Status: answered
- Asked: 2026-12-21
- Question: T69 gasto del día: ¿sale del coste de sesión que ya ve el mod, guardado por día en cada resumen, y no del ledger de métricas?
- Recommendation: El coste que el mod ya conoce de la sesión (el de la banda), apuntado por día en el resumen; el día suma todos los resúmenes de todos los repos. No se lee el ledger
- Answer: ok
- Answered: 2026-12-21

## Q-285
- Refs: T69
- Status: answered
- Asked: 2026-12-21
- Question: T69 contenido del resumen: ¿estos campos?
- Recommendation: v:1, id, inicio y fin (ms), número de muestras; RAM y swap: pico usado y total; VRAM: pico; temperatura de CPU y GPU: máxima y minutos a 85 °C o más; disco de home y /tmp: mínimo libre; batería: mínima; contexto: pico de tokens; compactaciones; gasto por día en USD (gasto: {"AAAA-MM-DD": usd}). Lo que no se sepa, fuera
- Answer: ok
- Answered: 2026-12-21

## Q-286
- Refs: T69
- Status: answered
- Asked: 2026-12-21
- Question: T69 máquina: ¿el resumen guarda el modelo de máquina (DMI product_name) para que /gw-opt-ai separe por perfil, sin hostname ni usuario?
- Recommendation: Sí: maquina = /sys/class/dmi/id/product_name (en la Deck, Jupiter o Galileo), y nada del hostname ni del usuario
- Answer: ok
- Answered: 2026-12-21

## Q-287
- Refs: T69
- Status: answered
- Asked: 2026-12-21
- Question: T69 sesión reanudada (mismo id tras --resume o al recargar el mod): ¿sigue el mismo resumen y el gasto se suma por incrementos?
- Recommendation: Se continúa el mismo archivo: al arrancar se lee y se sigue con sus picos y mínimos; el gasto se suma por incrementos del coste de la sesión (si el coste baja, se toma como reinicio y cuenta entero)
- Answer: ok
- Answered: 2026-12-21

## Q-288
- Refs: T69
- Status: answered
- Asked: 2026-12-21
- Question: T69 media del gasto: ¿la de los 7 días anteriores con gasto, y sin media con menos de 3?
- Recommendation: La media de los 7 días anteriores con gasto, sin contar hoy ni los días sin gasto; con menos de 3 días con gasto no hay media y solo se enseña hoy
- Answer: ok
- Answered: 2026-12-21

## Q-289
- Refs: T69
- Status: answered
- Asked: 2026-12-21
- Question: T69 dónde se ve el gasto del día: ¿una fila Hoy en USO de la Vista Sesión, ámbar a más de 1,5 veces la media?
- Recommendation: Una fila Hoy en la columna USO de la Vista Sesión: «hoy $12,40 · media $9,10»; en ámbar si hoy pasa de 1,5 veces la media. Ni en la General ni en el mini ni en la Línea de estado
- Answer: ok
- Answered: 2026-12-21

## Q-290
- Refs: T69
- Status: answered
- Asked: 2026-12-21
- Question: T69 otras sesiones: ¿el gasto de hoy incluye las otras sesiones abiertas, releyendo la carpeta cada 60 s?
- Recommendation: Sí: el gasto de hoy suma también las otras sesiones abiertas; la carpeta se relee cada 60 s, solo los archivos que cambiaron desde la última lectura
- Answer: ok
- Answered: 2026-12-21

## Q-291
- Refs: T69
- Status: answered
- Asked: 2026-12-21
- Question: T69 Petición: ¿pide necesidades y deja a Galivelop-workflow cómo hacerlas?
- Recommendation: Sí: la Petición dice qué hace falta y remite al formato del resumen; dónde se guarda la duración del check y cómo lo enseña metrics.py lo decide Galivelop-workflow
- Answer: ok
- Answered: 2026-12-21

## Q-292
- Refs: T69
- Status: answered
- Asked: 2026-12-21
- Question: T69 Petición: ¿pide estas lecturas a metrics.py y /gw-opt-ai?
- Recommendation: Sí: metrics.py, por sesión, junto a tokens y USD: pico de RAM, temperatura máxima de CPU, minutos a 85 °C o más, cuántos checks y su tiempo total; /gw-opt-ai cruza la latencia con la temperatura y la RAM (calentón o swap) y usa maquina como perfil si falta app.machine_profile; si no hay resúmenes, ambos siguen como hoy
- Answer: ok
- Answered: 2026-12-21

## Q-293
- Refs: T69
- Status: answered
- Asked: 2026-12-21
- Question: T69 formato: ¿un docs/resumen-de-sesion.md en este repo que la Petición enlaza, con v que sube en un cambio incompatible?
- Recommendation: Sí: el formato del resumen se describe en docs/resumen-de-sesion.md de este repo (campos, unidades, ruta, cuándo se escribe); la Petición enlaza ahí y un cambio incompatible sube v; Resumen de sesión entra en GLOSSARY.md
- Answer: ok
- Answered: 2026-12-21

## Q-294
- Refs:
- Status: answered
- Asked: 2026-12-21
- Question: ¿Aceptas la Petición P-pead95 (galivelop-social-manage): el AppImage vive en ~/Desktop/galivelop-apps/? a) aceptar; b) rechazar
- Recommendation: Aceptar: aquí no hay entrada de menú ni actualizador que mover (no hay .desktop en installer/); basta anotar la regla en el README y entregar con ese commit, unos 2 minutos míos
- Answer: a
- Answered: 2026-12-21

## Q-295
- Refs: T69
- Status: answered
- Asked: 2026-12-21
- Question: Sesión reanudada sin resumen previo (anterior a T69 o ya borrado): si Claude Code restaura su coste guardado, todo se apunta a hoy. a) Se acepta; b) la primera muestra solo fija el punto de partida y no suma
- Recommendation: a) Se acepta: es un caso puntual, sobre todo al estrenar el resumen, y es lo que dice el formato
- Answer: a
- Answered: 2026-12-21

## Q-296
- Refs: T69
- Status: answered
- Asked: 2026-12-21
- Question: La ficha de T69 escribe $12,40 con coma y la fila Hoy pinta $12.40 como el resto del Mod. a) Se deja el punto; b) coma decimal en español en todo el Mod (tarea aparte)
- Recommendation: Dejar el punto ($12.40): todo el Mod usa punto en los dos idiomas y una coma solo en la fila Hoy quedaría mezclado
- Answer: a
- Answered: 2026-12-21

## Q-297
- Refs: T85
- Status: answered
- Asked: 2026-12-21
- Question: gimg pasa a llamarse gvig (su repo ya solo tiene el paquete gvig y la orden gimg instalada en la Deck falla): el Mod sigue llamando a gimg y no enseña la fila del servicio. ¿a) el Mod llama a gvig y, si no está, a gimg, ahora en la 1.6.0; b) se deja para T85
- Recommendation: a) Ahora: es un cambio pequeño con su test, y sin él T64 deja de verse en cuanto gvig se instale
- Answer: a
- Answered: 2026-12-21

## Q-298
- Refs:
- Status: answered
- Asked: 2026-12-21
- Question: Aviso A-b7j4xv de galivelop-runtime: grun pasa a gvrun (0.10, sin alias). El Mod lo usa en register.tsx, sus tests y los README. a) cambiarlo ya en la 1.6.0; b) fila nueva en la 1.7.0 al llegar gvrun a main; c) solo apuntarlo como pendiente
- Recommendation: b) fila nueva en la 1.7.0, hecha cuando gvrun esté en main: la grun instalada en la Deck sigue siendo la vieja y cambiarlo antes rompería la fila de grun del Mod
- Answer: b
- Answered: 2026-12-22

## Q-299
- Refs:
- Status: answered
- Asked: 2026-12-21
- Question: Petición de la persona: «separar en Máquina un poco la RAM de la VRAM para que entren bien los diagramas». ¿Qué se separa? a) las filas RAM y VRAM de la Vista Máquina, hoy RAM arriba y VRAM al final tras Uso GPU; b) las columnas VRAM y RAM de cada modelo local (T59), que van juntas con «·»; c) otra cosa (¿qué diagramas?)
- Recommendation: a) dímelo con tu dibujo o captura: separar RAM y VRAM puede ser una línea en blanco entre ellas en la Vista Máquina, ponerlas juntas en un bloque aparte, o ensanchar las columnas de los modelos (VRAM x · RAM y) en el mini
- Answer: a
- Answered: 2026-12-22

## Q-300
- Refs:
- Status: answered
- Asked: 2026-12-22
- Question: Retro de la 1.6.0, P1: que check_changelog.py rechace una tarea hecha cuya entrada diga «in progress». a) sí; b) no
- Recommendation: a
- Answer: a
- Answered: 2026-12-22

## Q-301
- Refs:
- Status: answered
- Asked: 2026-12-22
- Question: Retro de la 1.6.0, P2: regla en REVIEW.md, lo que se guarda en disco fuera del repo lleva un test con entrada sucia. a) sí; b) no
- Recommendation: a
- Answer: a
- Answered: 2026-12-22

## Q-302
- Refs:
- Status: answered
- Asked: 2026-12-22
- Question: Retro de la 1.6.0, P3 y P4: barrido T91 en la 1.7 con los 9 leves de register.tsx y el margen de tiempo de dos tests. a) sí, entero; b) sin alguno (di cuál); c) no
- Recommendation: a
- Answer: a
- Answered: 2026-12-22

## Q-303
- Refs:
- Status: answered
- Asked: 2026-12-22
- Question: Retro de la 1.6.0, P5: nota de ahorro sobre capturas de pantalla y referencia medida de la 1.6. a) sí; b) no
- Recommendation: a
- Answer: a
- Answered: 2026-12-22

## Q-304
- Refs: T88
- Status: answered
- Asked: 2026-12-22
- Question: Cerrar la 1.6.0: marca de revisión, PR a main, fusión con el CI en verde y tag v1.6.0. a) sí; b) no
- Recommendation: a
- Answer: a
- Answered: 2026-12-22

## Q-305
- Refs: T92
- Status: answered
- Asked: 2026-12-22
- Question: Petición P-f1rq4g (galivelop-social-manage): montar la skill gw-media-video 0.3.1 y el apartado Motivo de docs/marca.md. a) aceptarla, en la 1.7; b) en la 1.6; c) rechazarla
- Recommendation: a
- Answer: a
- Answered: 2026-12-22

## Q-306
- Refs: T91
- Status: answered
- Asked: 2026-12-22
- Question: T91, punto 10: con la Deck cargada, cada vez agotan los 5 s tests distintos del Mod. ¿Margen común de 30 s para todos (a) o solo en los dos tests de la ficha (b)?
- Recommendation: a) Sí: medir por qué tardan y poner un margen común de 30 s a todos los tests del Mod.
- Answer: a
- Answered: 2026-12-22
