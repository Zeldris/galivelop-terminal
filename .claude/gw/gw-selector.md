# gw-selector — notas del proyecto

Las lee la skill `gw-selector` antes de clasificar la tarea.

- **Una tarea con diseño cambia de fila al cerrar su spec.** El commit de la spec (`docs/tasks/T<n>.md`) cierra el
  diseño y lleva `Siguiente: /clear y /model sonnet para implementar T<n>`; tras el `/clear`, el selector vuelve a
  pasar y la implementación se orquesta en Sonnet `medium` (retro de la 0.3.0, P1; T23 hizo diseño e implementación
  en una sesión en Opus: 88 llamadas a 113k de contexto medio).
- **Código de un solo uso para tomar una decisión** (medida, prueba): va en `spike/<tema>`, sin revisión ni arreglos; las
  cifras se contrastan con una segunda fuente antes de darlas. Si se queda en el repo, entra entonces con ficha, test y
  revisión (retro de la 1.0.9, P2).
