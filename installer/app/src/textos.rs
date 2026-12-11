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

grupo!(
    /// La vista Ayuda (T44). Lo que dice de lo que toca el Instalador sale del código de `nucleo`.
    TextosAyuda {
        abrir,
        volver,
        que_es_titulo,
        que_es,
        toca_titulo,
        toca_mod,
        toca_cambio,
        toca_temas,
        toca_copias,
        toca_lee,
        preguntas_titulo,
        pregunta_ver,
        respuesta_ver,
        pregunta_colores,
        respuesta_colores,
        pregunta_quitar,
        respuesta_quitar,
        pregunta_claude,
        respuesta_claude,
        privacidad_titulo,
        privacidad_datos,
        privacidad_descarga,
        privacidad_mod,
        privacidad_afiliacion,
        licencias_titulo,
        licencias_propia,
        licencias_terceros,
        manual_titulo,
        manual,
        manual_boton,
        manual_enlace,
    }
);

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
    pub ayuda: TextosAyuda,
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
            ayuda,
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
            ("ayuda", ayuda.campos()),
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
    ayuda: TextosAyuda {
        abrir: "Ayuda",
        volver: "Volver",
        que_es_titulo: "Qué es Galivelop Terminal",
        que_es: "Te da, desde la terminal, el control de lo que pasa en tu sesión de Claude Code: qué hace cada agente, \
                 qué se espera y cuánto se gasta. Son un Mod, que cambia la interfaz de Claude Code; unos Temas de \
                 terminal, con los colores Galivelop; y este Instalador, que pone los dos.",
        toca_titulo: "Qué toca en tu equipo",
        toca_mod: "El Mod se instala con las órdenes claude plugin de Claude Code. Al abrirse, el Instalador añade el \
                   marketplace gvterm de GitHub si no tienes ninguno con ese nombre, y lo actualiza para saber la \
                   versión publicada.",
        toca_cambio: "Al pulsar Instalar o Actualizar, un marketplace gvterm de otra fuente se cambia por el de GitHub, \
                      y el Mod se repone donde estaba, desactivado si lo estaba.",
        toca_temas: "Un Tema solo toca los emuladores que marques, y solo al pulsar Aplicar: añade sus archivos y \
                     cambia la configuración del emulador (kitty.conf, la de Ghostty, konsolerc, alacritty.toml o el \
                     settings.json de Windows Terminal). En GNOME Terminal crea un perfil con dconf y lo deja por \
                     defecto.",
        toca_copias: "Antes de cambiar nada, guarda una copia en ~/.local/share/gvterm/copias (en Windows, \
                      %APPDATA%\\GVTerm\\copias). Quitar el Tema la devuelve.",
        toca_lee: "Para saber qué hay instalado, mira el PATH y las carpetas de flatpak (en Windows, las de Windows \
                   Terminal) y lee los ajustes de Claude Code de los proyectos que tienen el Mod. Al pulsar Actualizar, \
                   actualiza también el Mod de esos proyectos, ejecutando claude plugin update en la carpeta de \
                   cada uno.",
        preguntas_titulo: "Preguntas frecuentes",
        pregunta_ver: "¿Cómo veo el Mod después de instalarlo?",
        respuesta_ver: "Abre una sesión nueva de Claude Code. La orden /gvterm abre el Panel.",
        pregunta_colores: "He aplicado el Tema y los colores no cambian.",
        respuesta_colores: "El Tema se ve en las ventanas nuevas del emulador.",
        pregunta_quitar: "¿Cómo lo quito?",
        respuesta_quitar: "El Tema, con Quitar. El Mod, con claude plugin uninstall gvterm@gvterm (si está puesto en un \
                           proyecto, desde su carpeta y con --scope project o --scope local) y después claude \
                           plugin marketplace remove gvterm.",
        pregunta_claude: "El Instalador no encuentra claude.",
        respuesta_claude: "Instala Claude Code, abre una terminal nueva y pulsa Reintentar.",
        privacidad_titulo: "Privacidad",
        privacidad_datos: "Galivelop Terminal no recoge datos tuyos ni los envía a Galivelop.",
        privacidad_descarga: "La instalación descarga el Mod de GitHub con Claude Code.",
        privacidad_mod: "El Mod consulta servidores de IA en 127.0.0.1 (para Ollama, en la dirección de OLLAMA_HOST si \
                         la tienes puesta) y, con gh instalado, pregunta a GitHub por el CI de tu rama.",
        privacidad_afiliacion: "Galivelop Terminal no está afiliado a Anthropic.",
        licencias_titulo: "Licencias",
        licencias_propia: "Galivelop Terminal tiene licencia MIT.",
        licencias_terceros: "Las fuentes Big Shoulders Display, JetBrains Mono y Literata tienen licencia OFL 1.1; Skia \
                             y las demás bibliotecas, las suyas. Los paquetes del Instalador llevan los textos en su \
                             carpeta licencias.",
        manual_titulo: "Manual del Mod",
        manual: "El manual completo del Mod está en el repositorio.",
        manual_boton: "Abrir el manual",
        manual_enlace: "https://github.com/Zeldris/galivelop-terminal#el-mod",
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
    ayuda: TextosAyuda {
        abrir: "Help",
        volver: "Back",
        que_es_titulo: "What Galivelop Terminal is",
        que_es: "It gives you, from the terminal, control of what happens in your Claude Code session: what each agent \
                 is doing, what it is waiting for and how much it is spending. It is a Mod, which changes the \
                 interface of Claude Code; some Terminal themes, with the Galivelop colours; and this Installer, which \
                 sets up both.",
        toca_titulo: "What it touches on your computer",
        toca_mod: "The Mod is installed with the claude plugin commands of Claude Code. When it opens, the Installer \
                   adds the gvterm marketplace from GitHub if you have none with that name, and updates it to know the \
                   published version.",
        toca_cambio: "When you press Install or Update, a gvterm marketplace from another source is replaced with the \
                      GitHub one, and the Mod is put back where it was, disabled if it was.",
        toca_temas: "A Theme only touches the emulators you mark, and only when you press Apply: it adds its files and \
                     changes the emulator's configuration (kitty.conf, the Ghostty one, konsolerc, alacritty.toml or \
                     the settings.json of Windows Terminal). In GNOME Terminal it creates a profile with dconf and \
                     makes it the default.",
        toca_copias: "Before changing anything, it keeps a copy in ~/.local/share/gvterm/copias (on Windows, \
                      %APPDATA%\\GVTerm\\copias). Removing the Theme restores it.",
        toca_lee: "To know what is installed, it looks at the PATH and the flatpak folders (on Windows, those of \
                   Windows Terminal) and reads the Claude Code settings of the projects that have the Mod. When you press \
                   Update, it also updates the Mod of those projects, running claude plugin update in the folder \
                   of each one.",
        preguntas_titulo: "Frequently asked questions",
        pregunta_ver: "How do I see the Mod after installing it?",
        respuesta_ver: "Open a new Claude Code session. The /gvterm command opens the Panel.",
        pregunta_colores: "I applied the Theme and the colours do not change.",
        respuesta_colores: "The Theme shows in new windows of the emulator.",
        pregunta_quitar: "How do I remove it?",
        respuesta_quitar: "The Theme, with Remove. The Mod, with claude plugin uninstall gvterm@gvterm (if it is installed in \
                           a project, from its folder and with --scope project or --scope local) and then claude \
                           plugin marketplace remove gvterm.",
        pregunta_claude: "The Installer cannot find claude.",
        respuesta_claude: "Install Claude Code, open a new terminal and press Retry.",
        privacidad_titulo: "Privacy",
        privacidad_datos: "Galivelop Terminal does not collect your data or send it to Galivelop.",
        privacidad_descarga: "Installing downloads the Mod from GitHub with Claude Code.",
        privacidad_mod: "The Mod queries AI servers on 127.0.0.1 (for Ollama, at the OLLAMA_HOST address if you have \
                         set one) and, with gh installed, asks GitHub about the CI of your branch.",
        privacidad_afiliacion: "Galivelop Terminal is not affiliated with Anthropic.",
        licencias_titulo: "Licences",
        licencias_propia: "Galivelop Terminal is under the MIT licence.",
        licencias_terceros: "The Big Shoulders Display, JetBrains Mono and Literata fonts are under the OFL 1.1 \
                             licence; Skia and the other libraries, under their own. The Installer packages carry the \
                             texts in their licencias folder.",
        manual_titulo: "Mod manual",
        manual: "The full manual of the Mod is in the repository.",
        manual_boton: "Open the manual",
        manual_enlace: "https://github.com/Zeldris/galivelop-terminal#the-mod",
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

#[cfg(test)]
mod tests {
    use super::*;
    use gvterm_nucleo::plugin::ErrorMod;
    use std::path::PathBuf;

    /// Las frases de la carpeta que no contesta están dos veces en español: aquí (`ES.bloque_mod`) y en el `Display`
    /// del núcleo (`frase_es`). Tienen que decir lo mismo.
    #[test]
    fn las_frases_de_la_carpeta_que_no_contesta_son_las_del_nucleo() {
        let t = &ES.bloque_mod;
        let carpeta = PathBuf::from("/proyecto/colgado");
        let sin_respuesta = ErrorMod::SinRespuesta {
            carpeta: carpeta.clone(),
            segundos: 5,
        };
        assert_eq!(
            rellenar(
                t.sin_respuesta,
                &[
                    ("carpeta", &carpeta.display().to_string()),
                    ("segundos", "5")
                ]
            ),
            sin_respuesta.to_string()
        );
        let carpetas = vec![carpeta, PathBuf::from("/otro/colgado")];
        let sin_leer = ErrorMod::SinLeer {
            carpetas: carpetas.clone(),
            segundos: 5,
        };
        let mut esperado = rellenar(t.sin_leer, &[("segundos", "5")]);
        for c in &carpetas {
            esperado.push_str(&format!("\n{}", c.display()));
        }
        assert_eq!(esperado, sin_leer.to_string());
    }
}
