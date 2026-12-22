<!-- galivelop-workflow v0.11.0 -->
# Glosario

Vocabulario de galivelop-terminal. Primero van los términos del flujo; el proyecto añade debajo los de su dominio y los
mantiene al día (skill `domain-modeling`). El flujo nunca sobrescribe este archivo una vez creado.

## Términos del flujo

- **Bitácora**: `docs/handoff.md`, el estado del trabajo para la siguiente sesión: rama, tarea en curso, siguiente paso,
  check.
- **Relevo**: una sesión que se acaba y otra que sigue desde la bitácora, sin preguntar por dónde iba.
- **Punto estable**: un estado con el check en verde, con commit y subido.
- **Check**: las órdenes del proyecto que tienen que pasar en cada commit que se sube: `claude plugin validate .`, `claude plugin validate mod`, `claude plugin test mod`, `python3 .claude/gw/scripts/ci-local.py --validate`, `python3 scripts/check_changelog.py`, `python3 -m unittest discover -s scripts`.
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

- **Galivelop Terminal**: el producto: el Mod, el Instalador y los Temas de terminal; su monograma es GVT.
- **GVTerm**: el nombre corto de Galivelop Terminal, el que llevan sus órdenes (`/gvterm`) y su paquete; GVT es solo
  el monograma.
  _Evitar_: la terminal.
- **Instalador**: la aplicación de escritorio que instala y actualiza el Mod y aplica un Tema de terminal en los
  Emuladores de terminal que marque la persona.
  _Evitar_: setup, asistente.
- **Emulador de terminal**: el programa en que corre Claude Code en modo texto (Konsole, Kitty, Windows Terminal…); es
  lo que el Instalador llama «terminal».
  _Evitar_: superficie (es de Claude Code), consola.
- **Tema de terminal**: los colores Galivelop para un Emulador de terminal concreto; el Mod no los puede cambiar, solo
  el Instalador.
- **Mod**: código que corre dentro de una sesión de Claude Code y cambia su interfaz; GVTerm es uno.
  _Evitar_: extensión, plugin (para el producto).
- **Plugin**: el paquete en que se distribuye el mod y que instalan las órdenes `claude plugin`; solo se usa al hablar
  del empaquetado.

### Superficies

- **Línea de estado** (status line): la línea bajo el prompt con el resumen de la sesión.
  _Evitar_: pie, barra.
- **Panel**: el recuadro que abre `/gvterm` junto a la conversación; enseña una Vista cada vez y, arriba, un botón por
  Vista. Puede ocupar la ventana entera (**pantalla completa**) o quedarse en una fila sobre el prompt (**mini**).
  _Evitar_: pane.
- **Vista** (view): lo que enseña el Panel en un momento: la General, Sesión, Máquina, Procesos o Ecosistema
  (Overview, Session, Machine, Processes, Ecosystem). El botón de cada Vista lleva el peor Estado que hay en ella.
  _Evitar_: pestaña (las pestañas son de Claude Code, una por panel abierto).
- **General** (Overview): la Vista que resume las otras cuatro, un bloque por cada una, con todo lo que quepa.
  _Evitar_: completa (se confunde con pantalla completa), resumen.
- **Vista Sesión**: las columnas SESIÓN, USO, LÍMITES y, si el repo usa el flujo, FLUJO (SESSION, USAGE, LIMITS,
  WORKFLOW).
- **Vista Máquina**: la Máquina y los Modelos de IA local que corren en ella.
- **Vista Procesos**: la Tabla de trabajo en segundo plano y los Procesos de la máquina que importan a la Sesión.
- **Pico** (peak): lo mayor que ha llegado a usar de RAM un shell en segundo plano: el mayor entre la suma de su árbol de procesos
  en una lectura y el `VmHWM` de uno de ellos. Sale en su fila al terminar y en el aviso de fin.
- **Resumen de sesión** (session summary): un JSON por Sesión fuera del repo con sus picos y mínimos de la Máquina
  (RAM, temperatura, disco…), su contexto y su gasto por día; lo escribe el Mod y lo leen otras herramientas
  ([`docs/resumen-de-sesion.md`](docs/resumen-de-sesion.md)). No confundir con las muestras de T67, que se recortan.
- **Gasto del día** (today's spend): la suma del gasto de hoy de todos los Resúmenes de sesión, de todos los repos;
  sale en la fila Hoy de USO frente a la **media**: la de los 7 días anteriores con gasto.
- **Check en curso** (running check): el check de `check.sh` o del `pre-push` mientras corre, que se sabe por el cerrojo
  `<git common dir>/gw/check.lock`. Sale como una fila (paso `n/N`, nombre, tiempo del paso y del total, tamaño de la carpeta
  del paso) en la Vista Procesos y en la General; sin cerrojo vivo no hay fila.
- **Servicio** (service): programa Galivelop que queda en marcha y se consulta (hoy `gvig`, antes `gimg`, con `serve --status`); sale en la Vista
  Ecosistema como «en marcha» (puerto y tiempo) o «parado»; en la General, solo si corre.
- **Vigilancia** (watch): los `watch/*.jsonl` que escribe `gvc` (galivelop-developer) mientras un modelo local carga o
  responde: muestras de temperatura y memoria cada 5 s, enfriamientos y cortes. El Panel la lee en vivo (bloque
  «Vigilancia» de la Vista Ecosistema); `gvwatch` (galivelop-watch) la resume después.
- **Bloque vigilado** (watched block): de una línea `start` a su `end` en la Vigilancia. Abierto si no tiene `end`; vivo si
  además es del arranque actual (`boot_id`) y su `pid` existe; si no, interrumpido.
- **Vista Ecosistema**: lo que dicen de este repo y de la máquina las otras herramientas Galivelop (el Buzón de gvsd,
  grun, gvig, gvoice, galivelop-watch).
- **Ritmo** (pace): bajo cada Límite con duración conocida (5 h, semana), si al uso actual y al tiempo ya pasado de la
  ventana se llega al 100 % antes del reinicio («ritmo: 100% en 1h20, antes del reinicio») o no («ritmo: no llegas»).
  Fórmula: uso / tiempo transcurrido × duración de la ventana.
- **Faltan** (Left): fila de USO con los tokens que faltan hasta la compactación (tope de compactación − Tokens).
- **Atrás de origin** (behind origin) y **sin rama remota** (no remote branch): lo que la fila Repo añade además de
  «sin subir»; sale de `@{upstream}`.
- **Pregunta más antigua**: de las Preguntas abiertas, la de fecha `Asked` más lejana; el trozo Preguntas de FLUJO dice
  su número y desde cuándo está abierta.
- **Tabla de trabajo en segundo plano**: la tabla del Panel con una fila por cada Trabajo en segundo plano.
  _Evitar_: tabla de subagentes (era su nombre cuando solo listaba subagentes).
- **Columna FLUJO**: la del Panel con el estado de Galivelop-workflow en el repo: siguiente paso, preguntas abiertas,
  compactaciones frente a su presupuesto, revisión pendiente y modos.
- **Etiqueta de herramienta**: la marca delante de cada herramienta que usa el agente, con su tipo escrito (leer,
  editar, shell, agente, web, skill, mcp, otra); su color no distingue tipos.
- **Recuadro**: el marco que destaca lo que pide una respuesta de la persona; es **de confirmación** (un permiso) o
  **de pregunta** (una pregunta del agente).
- **Aviso**: un mensaje breve que aparece y se va solo, como el de un subagente que termina o un límite que se acerca.
  _Evitar_: toast, notificación.

### Lo que se muestra

- **Sesión**: la conversación de Claude Code en la que corre el mod; está **trabajando** (working), **en espera**
  de algo (waiting) o **lista** (ready) si no espera nada.
- **Espera**: lo que impide a la Sesión seguir sin la persona o sin otro trabajo: un permiso, una pregunta, Trabajo en
  segundo plano o un Límite de uso.
- **Trabajo en segundo plano**: lo que la sesión lanzó y sigue corriendo sin ella: un subagente, un shell, un monitor,
  un workflow o una tarea programada (cron, despertar). Un shell, un monitor o un workflow está **trabajando**,
  **terminado**, **falló** o **detenido**, como un Subagente; una tarea programada está **programada** (scheduled)
  hasta que salta. Lo que GVTerm no sabe de él sale como **desconocido** (unknown).
  _Evitar_: tarea (es la del flujo), job, proceso (es el del sistema).
- **Proceso** (process): un programa que corre en la Máquina, con su RAM y su CPU. Un shell en segundo plano es Trabajo
  en segundo plano y también Proceso; un Subagente no es Proceso; un servicio como Ollama es Proceso sin ser Trabajo en
  segundo plano.
- **Subagente**: un agente que lanza la sesión, un tipo de Trabajo en segundo plano; está **en cola** (queued), **en espera** (waiting), **trabajando**
  (working), **terminado** (done), **falló** (failed) o **detenido** (stopped).
  _Evitar_: agente (es el tipo de su etiqueta de herramienta), tarea.
- **Modelo de IA local**: un modelo cargado en un servidor de IA de la máquina (Ollama, llama.cpp, LM Studio). Sale en la
  Tabla de trabajo en segundo plano, con lo que le pidió la sesión si lo usó, pero no es Trabajo en segundo plano (no lo
  lanzó la sesión): no cuenta como activo ni como Espera, ni como Agente. Está **trabajando** mientras la sesión lo usa o
  **en reposo**. Su **Memoria** (Memory) es la que ocupa en VRAM y en RAM; **Cargado** (Loaded), la hora en que el Mod lo
  vio aparecer; **Descarga** (Unloads), cuándo lo descargará su servidor si no se usa.
  _Evitar_: IA local a secas, LLM.
- **Fila de grun**: quién tiene la GPU, la CPU u otro recurso de la máquina (**trabaja**) y quién espera por él
  (**en espera**), según `grun status` de galivelop-runtime. Sale en la Tabla de trabajo en segundo plano, pero no es
  Trabajo en segundo plano: no cuenta como activa, y su «espera» no es una Espera de la Sesión.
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
- **Máquina** (machine): el equipo en que corre la sesión y lo que se lee de él: temperatura de la CPU y la GPU, RAM,
  swap, disco libre, batería, red y uso de GPU y VRAM. La RAM, el disco, la batería y la red pueden llevar Estado,
  y con él salen también en la fila sobre el prompt (mini).
  _Evitar_: equipo.

### Colores

- **Estado**: un color con su icono que dice cómo está algo: verde ✓ bien o terminado, celeste ● en marcha, ámbar ◌
  atención (en cola, en espera o pendiente de la persona), magenta ✗ fallo o peligro. Sin rojo: el peligro de la
  familia es magenta. Valores en [`docs/marca.md`](docs/marca.md).
- **Nivel**: un color sin icono que dice lo cerca que está una cifra de su límite (verde, ámbar, magenta); el ámbar
  es atención, igual que en el Estado.
- **Atención**: lo que la persona debe mirar pronto sin que sea un fallo; siempre en ámbar.
- **Acento**: el color propio de Galivelop Terminal dentro de la familia Galivelop, índigo; marca títulos y modelo.
- Los colores que no son Estado ni Nivel (títulos, modelo, datos, etiquetas y Etiquetas de herramienta) no significan nada.
