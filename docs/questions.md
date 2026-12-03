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
