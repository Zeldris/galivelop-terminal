<!-- galivelop-workflow v0.10.1 -->
# Glosario

Vocabulario de galivelop-terminal. Primero van los términos del flujo; el proyecto añade debajo los de su dominio y los
mantiene al día (skill `domain-modeling`). El flujo nunca sobrescribe este archivo una vez creado.

## Términos del flujo

- **Bitácora**: `docs/handoff.md`, el estado del trabajo para la siguiente sesión: rama, tarea en curso, siguiente paso,
  check.
- **Relevo**: una sesión que se acaba y otra que sigue desde la bitácora, sin preguntar por dónde iba.
- **Punto estable**: un estado con el check en verde, con commit y subido.
- **Check**: las órdenes del proyecto que tienen que pasar en cada commit que se sube: `claude plugin validate .`, `claude plugin test .`.
- **Commit `WIP:`**: un commit subido con algo a medias o en rojo; la bitácora dice qué falla y por qué.
- **Rama protegida**: `main`, lo publicado; solo recibe trabajo revisado, con confirmación
  de la persona.
- **Marca de revisión**: `docs/records/reviewed.txt`, el archivo versionado con el sha del último commit revisado; los ganchos
  aceptan código hasta él.
- **Contenido frente a código**: el contenido (lo que casa con `content` de `.claude/gw.json`) no necesita revisión
  de código; todo lo demás es código.
- **Encargo a un subagente**: lo que recibe un subagente: objetivo, rutas, restricciones, el check que debe pasar y
  qué tiene que devolver.
- **Retro**: la retrospectiva de la sesión antes de ir a la rama protegida; sus propuestas se presentan a la persona y
  lo que confirme se aplica en la rama.
- **Propuesta (`.gw-new`)**: un archivo del flujo que la actualización no pudo aplicar sin perder cambios locales;
  se fusiona a mano y luego se borra.

## Términos del proyecto

GVTerm da a quien desarrolla con agentes de IA, desde la terminal, el control de lo que pasa en su sesión de Claude Code:
qué hace cada agente, qué se espera y cuánto se gasta. Entre paréntesis, el texto en inglés de la pantalla.

### Producto

- **GVTerm**: el mod de Galivelop para Claude Code (Galivelop Terminal).
  _Evitar_: GVT, la terminal.
- **Mod**: código que corre dentro de una sesión de Claude Code y cambia su interfaz; GVTerm es uno.
  _Evitar_: extensión, plugin (para el producto).
- **Plugin**: el paquete en que se distribuye el mod y que instalan las órdenes `claude plugin`; solo se usa al hablar
  del empaquetado.

### Superficies

- **Línea de estado** (status line): la línea bajo el prompt con el resumen de la sesión.
  _Evitar_: pie, barra.
- **Panel**: la vista que abre `/gvterm`, con cuatro columnas, SESIÓN, USO, LÍMITES y MÁQUINA (SESSION, USAGE, LIMITS,
  MACHINE), y debajo la Tabla de subagentes.
  _Evitar_: pane.
- **Tabla de subagentes** (subagents): la tabla del Panel con una fila por subagente.
- **Etiqueta de herramienta**: la marca de color delante de cada herramienta que usa el agente, con su tipo (leer,
  editar, shell, agente, web, skill, mcp, otra).
- **Recuadro**: el marco que destaca lo que pide una respuesta de la persona; es **de confirmación** (un permiso) o
  **de pregunta** (una pregunta del agente).
- **Aviso**: un mensaje breve que aparece y se va solo, como el de un subagente que termina o un límite que se acerca.
  _Evitar_: toast, notificación.

### Lo que se muestra

- **Sesión**: la conversación de Claude Code en la que corre el mod; está **trabajando** (working) o **lista** (ready).
- **Subagente**: un agente que lanza la sesión; está **en cola** (queued), **en espera** (waiting), **trabajando**
  (working), **terminado** (done), **falló** (failed) o **detenido** (stopped).
  _Evitar_: agente (es el tipo de su etiqueta de herramienta), tarea.
- **Tarea en curso**: la tarea del flujo en la que se trabaja, nombrada por su id (letras y número, como `T2`).
  _Evitar_: ámbito, scope.
- **Uso de contexto** (Context): cuánto de la conversación cabe aún, en porcentaje del Tope de compactación o, si no
  se conoce, de la ventana entera.
- **Tope de compactación**: el punto en que Claude Code resume la conversación para seguir.
- **Límite de uso**: lo que la cuenta permite gastar en una ventana: las **5 h**, la **semana** y el **Límite de
  gasto** de la cuenta.
- **Coste** (Cost): los dólares que lleva gastados la sesión o un subagente.
  _Evitar_: gasto (es el Límite de gasto).
- **Caché del prompt**: el tiempo que le queda a la parte guardada de la conversación; **fría** (cold) si ya caducó.
- **Sin subir** (unpushed): commits de la rama que no están en el remoto.
- **Sin commit**: cambios del árbol de trabajo que aún no están en un commit.
- **Estado del CI**: el resultado de la integración continua del último commit de la rama que la tenga; **de otro
  commit** si no es el que hay en local.
- **Máquina** (machine): el equipo en que corre la sesión, con la temperatura de la CPU y la GPU.
  _Evitar_: equipo.

### Colores

- **Estado**: un color con su icono que dice cómo está algo: verde ✓ bien o terminado, celeste ● en marcha, amarillo ◌
  atención (en cola, en espera o pendiente de la persona), rojo ✗ fallo o peligro.
- **Nivel**: un color sin icono que dice lo cerca que está una cifra de su límite (verde, amarillo, rojo); el amarillo
  es atención, igual que en el Estado.
- **Atención**: lo que la persona debe mirar pronto sin que sea un fallo; siempre en amarillo.
- Los colores que no son Estado ni Nivel (títulos, modelo, datos, etiquetas y Etiquetas de herramienta) no significan nada.
