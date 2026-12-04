// Textos de pantalla del Instalador, en español e inglés. Los términos son los de GLOSSARY.md (en inglés, su texto de
// pantalla) y la voz la de docs/marca.md: tuteo, frases cortas, sin exclamaciones ni emojis; solo los iconos ✓ ● ◌ ✗.
// Los huecos se escriben {nombre} y se rellenan con rellenar.

export type Idioma = 'es' | 'en'

const es = {
  cabecera: {
    titulo: 'Galivelop Terminal',
    monograma: 'Monograma de Galivelop Terminal',
    idioma: 'Idioma',
    idiomaEs: 'Español',
    idiomaEn: 'English',
  },
  mod: {
    titulo: 'Mod de Claude Code',
    titular: 'Instala y pon al día',
    titularDestacado: 'tu terminal',
    instalada: 'Instalada',
    publicada: 'Publicada',
    sinVersion: 'sin dato',
    instalar: 'Instalar',
    actualizar: 'Actualizar',
    alDia: 'al día',
    sinInstalar: 'sin instalar',
    conActualizacion: 'Hay una versión nueva.',
    detalle: 'Detalle',
    sinClaude: 'Instala Claude Code, abre una terminal nueva y pulsa Reintentar.',
  },
  temas: {
    titulo: 'Temas de terminal',
    lista: 'Emuladores de terminal',
    sinEmuladores: 'No hay emuladores en este sistema.',
    sinMarcar: 'Marca al menos un emulador.',
    noEncontrado: 'no encontrado',
    encontrado: 'encontrado',
    aplicado: 'aplicado',
    flatpak: 'flatpak',
    preview: 'Preview',
    modo: 'Modo del Tema',
    oscuro: 'oscuro',
    claro: 'claro',
    aplicar: 'Aplicar',
    quitar: 'Quitar',
    confirmarQuitar: 'Quitar el Tema',
    avisoQuitar:
      'Quitar el Tema devuelve la copia de seguridad: pierdes lo que hayas editado en la configuración después de aplicarlo.',
    confirmar: 'Confirmar',
    afectados: 'Se quitará en: {nombres}.',
    resultados: 'Resultado',
    cancelar: 'Cancelar',
    notas: {
      windowsTerminal: 'En Windows Terminal, el colorScheme propio de un perfil manda sobre el Tema.',
      konsole: 'En Konsole, el Tema no fija el color de la selección.',
      ventanasNuevas: 'El Tema se ve en las ventanas nuevas del emulador.',
    },
  },
  marcha: {
    instalando: 'Instalando el Mod…',
    actualizando: 'Actualizando el Mod…',
    aplicando: 'Aplicando el Tema…',
    quitando: 'Quitando el Tema…',
    comprobando: 'Comprobando el estado…',
  },
  resultado: {
    ok: 'Hecho',
    error: 'No se pudo',
    okEmulador: '{nombre}: hecho',
    errorEmulador: '{nombre}: {mensaje}',
    sinCambio: '{nombre}: no había nada que quitar',
  },
  global: {
    reintentar: 'Reintentar',
    estadoMod: 'No se pudo leer el estado del Mod.',
    emuladores: 'No se pudo leer la lista de emuladores.',
  },
  errores: {
    sin_claude: 'No encuentro claude.',
    emulador_no_encontrado: 'Este emulador ya no está en el sistema.',
    emulador_desconocido: 'No conozco este emulador.',
    orden_fallida: 'La orden falló.',
    json_invalido: 'La respuesta de claude no se entiende.',
    io: 'No se pudo leer o escribir un archivo.',
    version_invalida: 'La versión no es válida.',
    sin_version_publicada: 'No hay versión publicada.',
    config_ilegible: 'No se puede leer la configuración del emulador.',
    no_soportado: 'Este emulador no se admite en este sistema.',
    falta_programa: 'Falta un programa que hace falta.',
    sin_carpeta_personal: 'No encuentro tu carpeta personal.',
    tarea_interrumpida: 'La tarea se interrumpió antes de terminar.',
    desconocido: 'Error desconocido.',
  },
}

export type Textos = typeof es

const en: Textos = {
  cabecera: {
    titulo: 'Galivelop Terminal',
    monograma: 'Galivelop Terminal monogram',
    idioma: 'Language',
    idiomaEs: 'Español',
    idiomaEn: 'English',
  },
  mod: {
    titulo: 'Claude Code Mod',
    titular: 'Install and update',
    titularDestacado: 'your terminal',
    instalada: 'Installed',
    publicada: 'Published',
    sinVersion: 'unknown',
    instalar: 'Install',
    actualizar: 'Update',
    alDia: 'up to date',
    sinInstalar: 'not installed',
    conActualizacion: 'A new version is available.',
    detalle: 'Detail',
    sinClaude: 'Install Claude Code, open a new terminal and press Retry.',
  },
  temas: {
    titulo: 'Terminal themes',
    lista: 'Terminal emulators',
    sinEmuladores: 'There are no emulators on this system.',
    sinMarcar: 'Mark at least one emulator.',
    noEncontrado: 'not found',
    encontrado: 'found',
    aplicado: 'applied',
    flatpak: 'flatpak',
    preview: 'Preview',
    modo: 'Theme mode',
    oscuro: 'dark',
    claro: 'light',
    aplicar: 'Apply',
    quitar: 'Remove',
    confirmarQuitar: 'Remove the Theme',
    avisoQuitar:
      'Removing the Theme restores the backup: you lose whatever you edited in the configuration after applying it.',
    confirmar: 'Confirm',
    afectados: 'It will be removed from: {nombres}.',
    resultados: 'Result',
    cancelar: 'Cancel',
    notas: {
      windowsTerminal: "In Windows Terminal, a profile's own colorScheme wins over the Theme.",
      konsole: 'In Konsole, the Theme does not set the selection colour.',
      ventanasNuevas: 'The Theme shows in new windows of the emulator.',
    },
  },
  marcha: {
    instalando: 'Installing the Mod…',
    actualizando: 'Updating the Mod…',
    aplicando: 'Applying the Theme…',
    quitando: 'Removing the Theme…',
    comprobando: 'Checking the status…',
  },
  resultado: {
    ok: 'Done',
    error: 'Failed',
    okEmulador: '{nombre}: done',
    errorEmulador: '{nombre}: {mensaje}',
    sinCambio: '{nombre}: nothing to remove',
  },
  global: {
    reintentar: 'Retry',
    estadoMod: 'The status of the Mod could not be read.',
    emuladores: 'The list of emulators could not be read.',
  },
  errores: {
    sin_claude: 'I cannot find claude.',
    emulador_no_encontrado: 'This emulator is no longer on the system.',
    emulador_desconocido: 'I do not know this emulator.',
    orden_fallida: 'The command failed.',
    json_invalido: 'The reply from claude is not understood.',
    io: 'A file could not be read or written.',
    version_invalida: 'The version is not valid.',
    sin_version_publicada: 'There is no published version.',
    config_ilegible: "The emulator's configuration cannot be read.",
    no_soportado: 'This emulator is not supported on this system.',
    falta_programa: 'A required program is missing.',
    sin_carpeta_personal: 'I cannot find your home folder.',
    tarea_interrumpida: 'The task was interrupted before it finished.',
    desconocido: 'Unknown error.',
  },
}

export const diccionarios: Record<Idioma, Textos> = { es, en }

/** es* → español; cualquier otro valor, vacío o ausente → inglés (Q-62). */
export function elegirIdioma(lengua: string | undefined | null): Idioma {
  return /^es(?![a-z])/i.test((lengua ?? '').trim()) ? 'es' : 'en'
}

export function textosDelSistema(): Textos {
  const lengua = typeof navigator === 'undefined' ? undefined : navigator.language
  return diccionarios[elegirIdioma(lengua)]
}

/** Rellena los {hueco} de un texto; un hueco sin valor se queda como está. */
export function rellenar(texto: string, valores: Record<string, string>): string {
  return texto.replace(/\{(\w+)\}/g, (hueco, nombre: string) => valores[nombre] ?? hueco)
}

/** Texto del error por su tipo estable; uno que no conoce cae en desconocido. */
export function textoDeError(t: Textos, tipo: string): string {
  const errores: Record<string, string> = t.errores
  return errores[tipo] ?? t.errores.desconocido
}
