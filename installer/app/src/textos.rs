//! Textos de pantalla del Instalador, en español e inglés. Los términos son los de GLOSSARY.md (en inglés, su texto de
//! pantalla) y la voz la de docs/marca.md: tuteo, frases cortas, sin exclamaciones ni emojis; solo los iconos
//! ✓ ● ◌ ✗. Los huecos se escriben `{nombre}` y se rellenan con [`rellenar`].
//!
//! Cada idioma llena el mismo [`Textos`]: si a uno le falta un texto, no compila.

/// El nombre del producto, igual en los dos idiomas.
pub const PRODUCTO: &str = "Galivelop Terminal";

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Idioma {
    Es,
    En,
}

impl Idioma {
    /// `es…` (`es`, `es-ES`, `es_ES.UTF-8`) → español; cualquier otro valor, vacío o ausente → inglés (Q-62).
    pub fn de(lengua: Option<&str>) -> Idioma {
        let lengua = lengua.unwrap_or_default().trim().as_bytes();
        let es = lengua.len() >= 2
            && lengua[..2].eq_ignore_ascii_case(b"es")
            && !lengua.get(2).is_some_and(u8::is_ascii_alphabetic);
        if es { Idioma::Es } else { Idioma::En }
    }

    /// El idioma preferido del sistema: en Linux, de `LANGUAGE`, `LC_ALL`, `LC_MESSAGES` y `LANG`; en Windows, de la
    /// lista de idiomas de la persona.
    pub fn del_sistema() -> Idioma {
        Idioma::de(sys_locale::get_locale().as_deref())
    }

    /// Lo que lleva su botón en la cabecera.
    pub fn sigla(self) -> &'static str {
        match self {
            Idioma::Es => "ES",
            Idioma::En => "EN",
        }
    }

    pub fn textos(self) -> &'static Textos {
        match self {
            Idioma::Es => &ES,
            Idioma::En => &EN,
        }
    }
}

/// Un grupo de textos; `campos` los da todos con su nombre, y no compila si se deja alguno.
macro_rules! grupo {
    ($(#[$doc:meta])* $nombre:ident { $($campo:ident),+ $(,)? }) => {
        $(#[$doc])*
        pub struct $nombre {
            $(pub $campo: &'static str,)+
        }

        impl $nombre {
            pub fn campos(&self) -> Vec<(&'static str, &'static str)> {
                let Self { $($campo),+ } = self;
                vec![$((stringify!($campo), *$campo)),+]
            }
        }
    };
}

grupo!(TextosCabecera {
    titulo,
    idioma,
    idioma_es,
    idioma_en,
});

grupo!(
    /// La banda del Mod.
    TextosMod {
        titulo,
        titular,
        titular_destacado,
        instalada,
        publicada,
        sin_version,
        instalar,
        actualizar,
        al_dia,
        sin_instalar,
        a_mano,
        puesto_a_mano,
        con_actualizacion,
        aviso_carpeta,
        aviso_omitidas,
        aviso_sin_respuesta,
        sin_respuesta,
        sin_leer,
        detalle,
        sin_claude,
    }
);

grupo!(TextosTemas {
    titulo,
    lista,
    sin_emuladores,
    sin_marcar,
    no_encontrado,
    encontrado,
    aplicado,
    flatpak,
    preview,
    modo,
    oscuro,
    claro,
    aplicar,
    quitar,
    confirmar_quitar,
    aviso_quitar,
    confirmar,
    afectados,
    resultados,
    cancelar,
});

grupo!(
    /// Los avisos fijos bajo los Temas.
    TextosNotas {
        windows_terminal,
        konsole,
        ventanas_nuevas,
    }
);

grupo!(
    /// Lo que se ve mientras corre una orden.
    TextosMarcha {
        instalando,
        actualizando,
        aplicando,
        quitando,
        comprobando,
    }
);

grupo!(TextosResultado {
    ok,
    error,
    ok_emulador,
    error_emulador,
    sin_cambio,
});

grupo!(TextosGlobal {
    reintentar,
    estado_mod,
    emuladores,
});

grupo!(
    /// Lo que dice el Instalador cuando la ventana no llega a pintarse (`sin_gpu.rs`).
    TextosSinGpu { causa, a_mano }
);

// Cada campo se llama como el `tipo` de error que explica (`gvterm_nucleo::acciones`).
grupo!(TextosErrores {
    sin_claude,
    emulador_no_encontrado,
    emulador_desconocido,
    orden_fallida,
    json_invalido,
    io,
    version_invalida,
    sin_version_publicada,
    sin_git,
    plazo_agotado,
    config_ilegible,
    no_soportado,
    falta_programa,
    sin_carpeta_personal,
    estado_desconocido,
    tarea_interrumpida,
    desconocido,
});

/// Todos los textos de la pantalla en un idioma.
pub struct Textos {
    pub cabecera: TextosCabecera,
    pub bloque_mod: TextosMod,
    pub temas: TextosTemas,
    pub notas: TextosNotas,
    pub marcha: TextosMarcha,
    pub resultado: TextosResultado,
    pub global: TextosGlobal,
    pub errores: TextosErrores,
    pub sin_gpu: TextosSinGpu,
}

impl Textos {
    /// Cada texto como `(grupo.campo, texto)`.
    pub fn todos(&self) -> Vec<(String, &'static str)> {
        let Textos {
            cabecera,
            bloque_mod,
            temas,
            notas,
            marcha,
            resultado,
            global,
            errores,
            sin_gpu,
        } = self;
        [
            ("cabecera", cabecera.campos()),
            ("bloque_mod", bloque_mod.campos()),
            ("temas", temas.campos()),
            ("notas", notas.campos()),
            ("marcha", marcha.campos()),
            ("resultado", resultado.campos()),
            ("global", global.campos()),
            ("errores", errores.campos()),
            ("sin_gpu", sin_gpu.campos()),
        ]
        .into_iter()
        .flat_map(|(grupo, campos)| {
            campos
                .into_iter()
                .map(move |(campo, texto)| (format!("{grupo}.{campo}"), texto))
        })
        .collect()
    }

    /// El texto de un error por su `tipo` estable; uno que no conoce cae en `desconocido`.
    pub fn de_error(&self, tipo: &str) -> &'static str {
        self.errores
            .campos()
            .into_iter()
            .find(|(campo, _)| *campo == tipo)
            .map_or(self.errores.desconocido, |(_, texto)| texto)
    }
}

/// Rellena los `{hueco}` de un texto; un hueco sin valor se queda como está. Un valor no se vuelve a rellenar.
pub fn rellenar(texto: &str, valores: &[(&str, &str)]) -> String {
    let mut salida = String::new();
    let mut resto = texto;
    while let Some(abre) = resto.find('{') {
        salida.push_str(&resto[..abre]);
        resto = &resto[abre..];
        let hallado = valores.iter().find_map(|(nombre, valor)| {
            let sigue = resto[1..].strip_prefix(*nombre)?.strip_prefix('}')?;
            Some((*valor, sigue))
        });
        match hallado {
            Some((valor, sigue)) => {
                salida.push_str(valor);
                resto = sigue;
            }
            None => {
                salida.push('{');
                resto = &resto[1..];
            }
        }
    }
    salida.push_str(resto);
    salida
}

pub const ES: Textos = Textos {
    cabecera: TextosCabecera {
        titulo: PRODUCTO,
        idioma: "Idioma",
        idioma_es: "Español",
        idioma_en: "English",
    },
    bloque_mod: TextosMod {
        titulo: "Mod de Claude Code",
        titular: "Pon al día",
        titular_destacado: "tu Claude Code",
        instalada: "Instalada",
        publicada: "Publicada",
        sin_version: "sin dato",
        instalar: "Instalar",
        actualizar: "Actualizar",
        al_dia: "al día",
        sin_instalar: "sin instalar",
        a_mano: "a mano",
        puesto_a_mano: "Puesto a mano en ~/.claude/mods/gvterm: no hace falta instalarlo.",
        con_actualizacion: "Hay una versión nueva.",
        aviso_carpeta: "El Mod viene de {ruta}. Si pulsas {accion}, pasa a venir de GitHub.",
        aviso_omitidas: "El Mod no se ha repuesto ni actualizado en estas carpetas porque no existen (borradas o sin montar):",
        aviso_sin_respuesta: "Estas carpetas no contestaron a tiempo y su versión no cuenta aquí:",
        sin_respuesta: "error de entrada y salida: {carpeta}: la carpeta no contestó en {segundos} s; el Mod no se ha \
                        repuesto ni actualizado en ella",
        sin_leer: "estas carpetas no contestaron en {segundos} s:",
        detalle: "Detalle",
        sin_claude: "Instala Claude Code, abre una terminal nueva y pulsa Reintentar.",
    },
    temas: TextosTemas {
        titulo: "Temas de terminal",
        lista: "Emuladores de terminal",
        sin_emuladores: "No hay emuladores en este sistema.",
        sin_marcar: "Marca al menos un emulador.",
        no_encontrado: "no encontrado",
        encontrado: "encontrado",
        aplicado: "aplicado",
        flatpak: "flatpak",
        preview: "Preview",
        modo: "Modo del Tema",
        oscuro: "oscuro",
        claro: "claro",
        aplicar: "Aplicar",
        quitar: "Quitar",
        confirmar_quitar: "Quitar el Tema",
        aviso_quitar: "Quitar el Tema devuelve la copia de seguridad: pierdes lo que hayas editado en la configuración \
                       después de aplicarlo.",
        confirmar: "Confirmar",
        afectados: "Se quitará en: {nombres}.",
        resultados: "Resultado",
        cancelar: "Cancelar",
    },
    notas: TextosNotas {
        windows_terminal: "En Windows Terminal, el colorScheme propio de un perfil manda sobre el Tema.",
        konsole: "En Konsole, el Tema no fija el color de la selección.",
        ventanas_nuevas: "El Tema se ve en las ventanas nuevas del emulador.",
    },
    marcha: TextosMarcha {
        instalando: "Instalando el Mod…",
        actualizando: "Actualizando el Mod…",
        aplicando: "Aplicando el Tema…",
        quitando: "Quitando el Tema…",
        comprobando: "Comprobando el estado…",
    },
    resultado: TextosResultado {
        ok: "Hecho",
        error: "No se pudo",
        ok_emulador: "{nombre}: hecho",
        error_emulador: "{nombre}: {mensaje}",
        sin_cambio: "{nombre}: no había nada que quitar",
    },
    global: TextosGlobal {
        reintentar: "Reintentar",
        estado_mod: "No se pudo leer el estado del Mod.",
        emuladores: "No se pudo leer la lista de emuladores.",
    },
    errores: TextosErrores {
        sin_claude: "No encuentro claude.",
        emulador_no_encontrado: "Este emulador ya no está en el sistema.",
        emulador_desconocido: "No conozco este emulador.",
        orden_fallida: "La orden falló.",
        json_invalido: "La respuesta de claude no se entiende.",
        io: "No se pudo leer o escribir un archivo.",
        version_invalida: "La versión no es válida.",
        sin_version_publicada: "No hay versión publicada.",
        sin_git: "Falta `git`: instálalo y vuelve a intentarlo.",
        plazo_agotado: "Claude Code no respondió a tiempo y se paró la orden.",
        config_ilegible: "No se puede leer la configuración del emulador.",
        no_soportado: "Este emulador no se admite en este sistema.",
        falta_programa: "Falta un programa que hace falta.",
        sin_carpeta_personal: "No encuentro tu carpeta personal.",
        estado_desconocido: "No se sabe si el Mod está instalado.",
        tarea_interrumpida: "La tarea se interrumpió antes de terminar.",
        desconocido: "Error desconocido.",
    },
    sin_gpu: TextosSinGpu {
        causa: "La ventana no se puede abrir. Puede que no haya una GPU utilizable, que su controlador falle o que el sistema no permita crear la ventana.",
        a_mano: "Puedes instalar los Temas de terminal y el Mod a mano: {enlace}",
    },
};

pub const EN: Textos = Textos {
    cabecera: TextosCabecera {
        titulo: PRODUCTO,
        idioma: "Language",
        idioma_es: "Español",
        idioma_en: "English",
    },
    bloque_mod: TextosMod {
        titulo: "Claude Code Mod",
        titular: "Keep up to date",
        titular_destacado: "your Claude Code",
        instalada: "Installed",
        publicada: "Published",
        sin_version: "unknown",
        instalar: "Install",
        actualizar: "Update",
        al_dia: "up to date",
        sin_instalar: "not installed",
        a_mano: "by hand",
        puesto_a_mano: "Added by hand in ~/.claude/mods/gvterm: no need to install it.",
        con_actualizacion: "A new version is available.",
        aviso_carpeta: "The Mod comes from {ruta}. If you press {accion}, it will come from GitHub instead.",
        aviso_omitidas: "The Mod was not put back or updated in these folders because they do not exist (deleted or not mounted):",
        aviso_sin_respuesta: "These folders did not answer in time, so their version is not counted here:",
        sin_respuesta: "input/output error: {carpeta}: the folder did not answer in {segundos} s; the Mod was not put \
                        back or updated in it",
        sin_leer: "these folders did not answer in {segundos} s:",
        detalle: "Detail",
        sin_claude: "Install Claude Code, open a new terminal and press Retry.",
    },
    temas: TextosTemas {
        titulo: "Terminal themes",
        lista: "Terminal emulators",
        sin_emuladores: "There are no emulators on this system.",
        sin_marcar: "Mark at least one emulator.",
        no_encontrado: "not found",
        encontrado: "found",
        aplicado: "applied",
        flatpak: "flatpak",
        preview: "Preview",
        modo: "Theme mode",
        oscuro: "dark",
        claro: "light",
        aplicar: "Apply",
        quitar: "Remove",
        confirmar_quitar: "Remove the Theme",
        aviso_quitar: "Removing the Theme restores the backup: you lose whatever you edited in the configuration after \
                       applying it.",
        confirmar: "Confirm",
        afectados: "It will be removed from: {nombres}.",
        resultados: "Result",
        cancelar: "Cancel",
    },
    notas: TextosNotas {
        windows_terminal: "In Windows Terminal, a profile's own colorScheme wins over the Theme.",
        konsole: "In Konsole, the Theme does not set the selection colour.",
        ventanas_nuevas: "The Theme shows in new windows of the emulator.",
    },
    marcha: TextosMarcha {
        instalando: "Installing the Mod…",
        actualizando: "Updating the Mod…",
        aplicando: "Applying the Theme…",
        quitando: "Removing the Theme…",
        comprobando: "Checking the status…",
    },
    resultado: TextosResultado {
        ok: "Done",
        error: "Failed",
        ok_emulador: "{nombre}: done",
        error_emulador: "{nombre}: {mensaje}",
        sin_cambio: "{nombre}: nothing to remove",
    },
    global: TextosGlobal {
        reintentar: "Retry",
        estado_mod: "The status of the Mod could not be read.",
        emuladores: "The list of emulators could not be read.",
    },
    errores: TextosErrores {
        sin_claude: "I cannot find claude.",
        emulador_no_encontrado: "This emulator is no longer on the system.",
        emulador_desconocido: "I do not know this emulator.",
        orden_fallida: "The command failed.",
        json_invalido: "The reply from claude is not understood.",
        io: "A file could not be read or written.",
        version_invalida: "The version is not valid.",
        sin_version_publicada: "There is no published version.",
        sin_git: "`git` is missing: install it and try again.",
        plazo_agotado: "Claude Code did not answer in time, so the command was stopped.",
        config_ilegible: "The emulator's configuration cannot be read.",
        no_soportado: "This emulator is not supported on this system.",
        falta_programa: "A required program is missing.",
        sin_carpeta_personal: "I cannot find your home folder.",
        estado_desconocido: "It is not known whether the Mod is installed.",
        tarea_interrumpida: "The task was interrupted before it finished.",
        desconocido: "Unknown error.",
    },
    sin_gpu: TextosSinGpu {
        causa: "The window cannot open. There may be no usable GPU, its driver may be failing, or the system may not allow creating the window.",
        a_mano: "You can install the Terminal themes and the Mod by hand: {enlace}",
    },
};
