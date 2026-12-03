# El repo se parte en `mod/`, `installer/` y `themes/`

Galivelop Terminal tiene tres piezas que se distribuyen por separado: el Mod (un plugin de Claude Code), el Instalador
(una aplicación de escritorio) y los Temas de terminal. El marketplace del repo apunta a `./mod`, para que instalar el
Mod copie solo el Mod y no el Instalador, los temas ni el flujo de trabajo (`.claude/`, `docs/`), que con
`source: "./"` iban a la caché de cada usuario.

## Consecuencias

- La ruta del plugin cambia: quien lo instaló con la raíz como fuente lo reinstala, con el Instalador o con
  `claude plugin install`.
- Sustituye a la decisión de Q-12 (2026-12-03), «la raíz del repo es el mod», que se tomó antes de que hubiera
  Instalador.
