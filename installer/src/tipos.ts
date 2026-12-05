// Espejo de lo que serializan los comandos de `src-tauri/src/lib.rs` (tipos en `src-tauri/src/dto.rs`).
// Convención: los campos se llaman igual que en Rust (minúsculas con guion bajo, sin conversión) y los valores de
// los enums van en snake_case. Si cambia uno, cambia el otro.

/** Estado del Mod frente al marketplace (`EstadoMod` del núcleo; `src-tauri/src/dto.rs` lo etiqueta con `estado`). */
export type EstadoMod =
  | { estado: 'sin_instalar'; publicada: string | null }
  | { estado: 'al_dia'; instalada: string; publicada: string }
  | { estado: 'con_actualizacion'; instalada: string; publicada: string }

export type EstadoEmulador = 'no_encontrado' | 'encontrado' | 'aplicado'

export interface InfoEmulador {
  /** Clave estable: distingue flatpak y Preview de la instalación normal. */
  id: string
  nombre: string
  estado: EstadoEmulador
  flatpak: boolean
  /** Windows Terminal Preview. */
  preview: boolean
  /** Su copia de seguridad no se pudo leer; el estado queda en `encontrado` y los demás Emuladores siguen. */
  error: ErrorComandoDatos | null
}

/** Oscuro o claro, una sola elección para todos los Emuladores. */
export type ModoTema = 'oscuro' | 'claro'

/** Lo que rechaza un comando. `tipo` es estable y se puede comparar; `mensaje` es solo para mostrar. */
export interface ErrorComandoDatos {
  tipo: string
  mensaje: string
}

export interface ResultadoEmulador {
  id: string
  ok: boolean
  /** Al quitar: `false` si no había copia y no se cambió nada. */
  cambio: boolean
  error: ErrorComandoDatos | null
}
