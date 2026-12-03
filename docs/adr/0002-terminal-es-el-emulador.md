# El Instalador entiende «terminal» como emulador de terminal, y el Mod no toca sus colores

Un mod de Claude Code se instala una vez por usuario y carga en todas sus sesiones, y no puede distinguir en qué
emulador de terminal corre ni cambiar sus colores: solo pinta lo que dibuja él. Por eso, cuando el Instalador deja
elegir «terminales», elige Emuladores de terminal (Konsole, Kitty, Windows Terminal…) para aplicarles un Tema de
terminal Galivelop; el Mod se instala siempre una sola vez, sea cual sea la elección.

## Opciones descartadas

- Elegir superficies de Claude Code (CLI, escritorio, VS Code): el Mod ya carga en todas y solo dibuja en la terminal.
- Que el Mod cambie el tema del emulador: la API de mods no lo permite (`$.theme` solo se dibuja en escritorio y móvil).
