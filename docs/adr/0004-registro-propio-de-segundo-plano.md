# GVTerm lleva su propio registro del Trabajo en segundo plano

La API de mods lista los subagentes y dice qué espera la sesión, pero no tiene una lista de shells, monitores,
workflows ni tareas programadas en curso: solo avisa cuando se lanzan (la llamada a la herramienta) y cuando terminan
(la notificación), y da una foto al parar el turno. GVTerm los apunta en un registro propio con esos eventos. Lo que el
registro no puede saber, como un shell lanzado antes de recargar el mod, se muestra como **desconocido** y nunca se
deduce.

## Consecuencias

- Si Claude Code publica una API que liste ese trabajo, el registro se sustituye por ella.
