# Las versiones empiezan en 0.0.0, aunque hubo una 0.3.0

Galivelop Terminal se versiona como los demás repos Galivelop: desde `0.0.0`, con el MVP en la `1.0.0`. Las `0.2.0`,
`0.2.1` y `0.3.0` anteriores solo existieron en `plugin.json` y en zips de `dist/`, sin tag, release ni CHANGELOG; salen
de `dist/` (quedan en el historial de git) para que no haya dos versiones con el mismo número y distinto contenido.

## Consecuencias

- Quien tenga instalada la `0.3.0` no recibe la `0.1.0` como actualización, porque es un número menor: reinstala con el
  Instalador, igual que exige el cambio de ruta de [ADR 0001](0001-repo-en-mod-installer-themes.md).
