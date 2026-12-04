# Marca de Galivelop Terminal

La marca canónica de la familia es `Portal-Galivelop/docs/marca.md`: tipografía, paleta, retícula, carácter (técnico,
sereno, atlántico, artesano, abierto) y lo prohibido. Esta hoja solo recoge lo propio de Galivelop Terminal y cómo se
lleva la familia a una terminal. Lo que no esté aquí se toma del Portal. Decisiones: Q-19 a Q-22 y Q-34 a Q-40 y Q-46 a Q-48 de
[`questions.md`](questions.md).

## Nombre y monograma

- **Galivelop Terminal** es el producto. **GVTerm** es su nombre corto: el de sus órdenes (`/gvterm`) y su paquete.
- El monograma es **GVT**, dibujado con el mismo trazo (12/128) que el GV de la familia. La imagen se hace desde
  `galivelop-image-generator`, no desde este repo.

## Acento: índigo

El acento marca títulos y modelo, y no significa nada (ver «Colores» en [`GLOSSARY.md`](../GLOSSARY.md)). Como en el
Portal, el vivo va en barras y puntos, y el texto lleva un tono que llega a 4,5:1.

| Tono | Valor | Uso | Contraste |
|---|---|---|---|
| vivo | `#6C5CE7` | barras, puntos, el monograma | 3,7:1 sobre oscuro, 4,7:1 sobre claro |
| claro | `#8f82ee` | texto sobre fondo oscuro | 5,7:1 |
| hondo | `#5341c9` | texto sobre fondo claro | 6,9:1 |

## Paleta de terminal

Los tonos base son los de la familia. Contrastes medidos sobre su fondo.

| Token | Oscuro | Claro | Uso |
|---|---|---|---|
| fondo | `#0d171e` | `#fbfcfd` | fondo del Tema |
| tinta | `#e6eef3` | `#13212b` | texto |
| alga | `#8fb09e` | `#5d7a6a` | texto secundario: etiquetas, datos de apoyo |
| filete | `#2b3d49` | `#b9cbd6` | bordes y recuadros; nunca texto |

### Estado y Nivel

El Estado lleva siempre color e icono; el Nivel, solo color. El verde y el ámbar son la excepción de terminal: la
familia no los tiene. El celeste y el magenta (su peligro) son de la familia.

| Color | Icono | Oscuro | Claro | Qué dice |
|---|---|---|---|---|
| verde | ✓ | `#3fb27f` (6,8:1) | `#2e7d57` (4,9:1) | bien o terminado |
| celeste | ● | `#1aa6df` (6,5:1) | `#0072a8` (5,2:1) | en marcha |
| ámbar | ◌ | `#e0a526` (8,3:1) | `#8a5a00` (5,8:1) | atención: en cola, en espera o pendiente de la persona |
| magenta | ✗ | `#e0559a` (5,1:1) | `#a3135f` (7,3:1) | fallo o peligro |

El ámbar es distinto del acento de Galivelop Runtime (`#E3A008`) a propósito. El tono del magenta sobre oscuro es
propio de GVTerm.

### Los 16 colores ANSI

| ANSI | Normal y brillante, oscuro / claro |
|---|---|
| rojo | magenta |
| verde | verde |
| amarillo | ámbar |
| azul | índigo: claro `#8f82ee` / hondo `#5341c9` |
| magenta | magenta, igual que el rojo |
| cian | celeste |

Cada color brillante repite el normal: no hay tonos fuera de esta hoja. Los neutros:

| ANSI | Oscuro | Claro |
|---|---|---|
| negro | filete | tinta |
| negro brillante | alga | alga |
| blanco | tinta | alga |
| blanco brillante | tinta | alga |

Fondo y texto son fondo y tinta. El texto atenuado es alga en los dos modos, donde el emulador deja fijarlo (Konsole
y Alacritty); los colores ANSI atenuados repiten el normal. El cursor es índigo vivo `#6C5CE7` y la selección, fondo
filete con texto tinta, en los dos modos. En un Tema de terminal estos colores no significan nada por sí mismos: son los que pide cada programa.

## Oscuro y claro

Los dos se cuidan. El Tema de terminal sale en oscuro por defecto y trae el claro. El Instalador sigue al Portal: claro
por defecto.

## Composición del Instalador

Una pantalla de GVTerm no es solo tokens: lleva retícula, chaflán, antetítulo y banda. Un h1 y dos cajas con borde
sería «una interfaz hecha por una IA». La composición sigue la portada del Portal (Q-70) con el índigo en lugar del celeste.

- **De arriba abajo (960×720, sin scroll con 6 emuladores y sin errores; un error largo en una ficha o en un resultado
  puede pedir scroll, Q-74):** cabecera con monograma, nombre y cambio de idioma
  (ES/EN, cuadrados con filete, el activo relleno de tinta); banda índigo a sangre; bloque de Temas sobre papel
  cuadriculado, con título y filete de tinta de 2 px, fichas en rejilla (`auto-fill`, una columna en ventanas estrechas),
  modo y botones en una fila y avisos fijos en mono de 12 px.
- **Banda:** índigo hondo `#5341c9` en claro y oscuro, chaflán de 28 px; antetítulo, titular con rótulo de tinta
  invertido (`.destacado`), filete blanco y las cifras de versión en mono de 32 px con su etiqueta debajo. Sobre ella solo
  va blanco (7,08:1); el Estado va en un chip con fondo de panel y el botón principal es blanco con texto índigo.
- **Rasgos de firma:** retícula de 24 px (`#eef3f6` claro, `#121e27` oscuro; la única excepción a «sin degradados»,
  en una regla con nombre que el test de marca acepta con ese texto exacto); chaflán solo arriba a la derecha, cerrado
  con un `::before` girado 45° (fichas 14 px, botones 10 px, banda 28 px); antetítulo mono de 12 px, `.06em`, con
  filete de 28×1 px; títulos Big Shoulders 800 en mayúsculas, interlineado 1,02; datos en JetBrains Mono en versalitas.
- **Monograma:** cuadrado índigo vivo con la esquina cortada del Portal, sin texto, hasta que llegue el GVT (Q-66).
- **Lo que no se hace:** centrar todo, cajas iguales con borde y nada más, un solo plano sin banda ni retícula.

## Tipografía

- En la terminal, **JetBrains Mono** (la de datos de la familia): el Tema la recomienda y no la impone.
- **Big Shoulders Display** y **Literata** solo fuera de la terminal: el Instalador, el README y la web.

## Voz

- Tuteo y frases cortas, en llano y sin prometer lo que no existe.
- Los términos son los del glosario; en inglés, su texto de pantalla.
- Cifras siempre con su unidad: «12 k tokens», «3 min», «45 %».
- Sin exclamaciones ni emojis. Los únicos símbolos son los iconos de Estado: ✓ ● ◌ ✗.

Así sí: «2 subagentes en marcha». Así no: «¡Todo listo! 🎉».

## Lo prohibido

Además de lo que prohíbe el Portal (resplandores, degradados, desenfoques, sombras difusas, esquinas redondeadas,
texto blanco sobre celeste…, que rigen tal cual en el Instalador):

- **Movimiento:** GVTerm no anima nada, ni spinners ni parpadeo. «En marcha» es un ● celeste fijo. El spinner propio
  de Claude Code no se toca.
- **Colores fuera de esta hoja**, y un color de Estado sin su icono.
- **Dar significado al acento** o a cualquier color que no sea de Estado ni de Nivel.
- **Usar el rojo:** el fallo y el peligro van en magenta.
- **Emojis y exclamaciones** en la pantalla.

## Dónde se aplica

- T5, Temas de terminal: los 16 colores ANSI salen de esta paleta (ver «Los 16 colores ANSI»; Q-46 a Q-49).
- T7, interfaz del Instalador: la familia entera, en claro por defecto.
- T9, paleta Galivelop en el mod: sustituye la paleta actual de `mod/hooks/register.tsx` y pone al día la tabla de colores
  del README, que hoy describe el mod tal como es (con amarillo y rojo).
